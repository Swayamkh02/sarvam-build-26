import { useEffect, useState } from "react";
import { Alert, Box, Button, CircularProgress, Container } from "@mui/material";
import { api } from "./api/client";
import { TopBar } from "./components/TopBar";
import { CardStudio } from "./features/cards/CardStudio";
import { CreateDrop } from "./features/create/CreateDrop";
import { Editor } from "./features/editor/Editor";
import { MascotStudio } from "./features/mascot/MascotStudio";
import { MascotCompanion } from "./features/mascot/PixelMascot";

const SAMPLE_REPO = "demo/pixel-notes";

export default function App() {
  const [config, setConfig] = useState(null);
  const [configError, setConfigError] = useState(null);
  const [view, setView] = useState("create"); // create | editor | card | mascot
  const [drop, setDrop] = useState(null);
  const [form, setForm] = useState({
    repo: "",
    days: 7,
    story: "todays_progress",
    platform: "linkedin",
    languages: [],
    voiceText: "",
  });

  function loadConfig() {
    setConfigError(null);
    api
      .getConfig()
      .then((c) => {
        setConfig(c);
        if (c.mock_mode) setForm((f) => (f.repo ? f : { ...f, repo: SAMPLE_REPO }));
      })
      .catch(setConfigError);
  }
  useEffect(loadConfig, []);

  function openDrop(next, nextView = "editor") {
    setDrop(next);
    setView(nextView);
  }

  if (!config) {
    return (
      <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center", p: 3 }}>
        {configError ? (
          <Alert
            severity="error"
            variant="outlined"
            action={
              <Button color="inherit" size="small" onClick={loadConfig}>
                Retry
              </Button>
            }
          >
            {configError.message}
          </Alert>
        ) : (
          <CircularProgress aria-label="Loading" />
        )}
      </Box>
    );
  }

  return (
    <>
      <TopBar view={view} hasDrop={!!drop} onNavigate={setView} mockMode={config.mock_mode} />
      <Container maxWidth="xl" sx={{ py: { xs: 3, md: 5 }, pb: 14 }}>
        {view === "create" && (
          <CreateDrop
            config={config}
            form={form}
            setForm={setForm}
            onDrop={openDrop}
            sampleRepo={SAMPLE_REPO}
          />
        )}
        {view === "editor" && drop && (
          <Editor
            config={config}
            drop={drop}
            setDrop={setDrop}
            onMakeCard={() => setView("card")}
          />
        )}
        {view === "card" && (
          <CardStudio
            config={config}
            drop={drop}
            setDrop={setDrop}
            onBack={() => setView(drop ? "editor" : "create")}
          />
        )}
        {view === "mascot" && (
          <MascotStudio onBack={() => setView(drop ? "editor" : "create")} />
        )}
      </Container>
      {/* The Create screen has its own hero mascot, so the floating one steps aside there. */}
      {view !== "create" && <MascotCompanion onOpenStudio={() => setView("mascot")} />}
    </>
  );
}
