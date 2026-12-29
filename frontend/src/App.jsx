import { useEffect, useState } from "react";
import { Alert, Box, Button, CircularProgress, Container, Typography } from "@mui/material";
import { Plus } from "lucide-react";
import { api } from "./api/client";
import { TopBar } from "./components/TopBar";
import { CardStudio } from "./features/cards/CardStudio";
import { CreateDrop } from "./features/create/CreateDrop";
import { Editor } from "./features/editor/Editor";
import { SHARE } from "./features/editor/share";
import { Home } from "./features/home/Home";
import { MascotStudio } from "./features/mascot/MascotStudio";
import { MascotCompanion } from "./features/mascot/PixelMascot";
import { fonts, palette } from "./theme";

const SAMPLE_REPO = "demo/pixel-notes";

export default function App() {
  const [config, setConfig] = useState(null);
  const [configError, setConfigError] = useState(null);
  const [view, setView] = useState("home"); // home | create | mascot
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
        if (c.mock_mode && !c.live_services.includes("ingest")) setForm((f) => (f.repo ? f : { ...f, repo: SAMPLE_REPO }));
      })
      .catch(setConfigError);
  }
  useEffect(loadConfig, []);

  function openDrop(next) {
    setDrop(next);
    setView("create");
  }

  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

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
      <TopBar view={view} onNavigate={setView} mockMode={config.mock_mode} liveServices={config.live_services} />
      <Container maxWidth="xl" sx={{ py: { xs: 3, md: 5 }, pb: 14 }}>
        {view === "home" && <Home onStart={() => setView("create")} />}
        {view === "create" && !drop && (
          <CreateDrop
            config={config}
            form={form}
            setForm={setForm}
            onDrop={openDrop}
            onOpenMascotStudio={() => setView("mascot")}
            sampleRepo={SAMPLE_REPO}
          />
        )}
        {view === "create" && drop && (
          <Box>
            {/* One page: the post first, the card below it. */}
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap", mb: 4 }}>
              <Typography sx={{ fontFamily: fonts.pixel, fontSize: 10, color: palette.textMuted }}>
                {drop.repo.name} · {SHARE[drop.platform]?.name ?? drop.platform}
              </Typography>
              <Box sx={{ flex: 1 }} />
              <Button size="small" onClick={() => scrollTo("step-card")}>
                Jump to card
              </Button>
              <Button size="small" variant="outlined" startIcon={<Plus size={14} />} onClick={() => setDrop(null)}>
                New drop
              </Button>
            </Box>
            <Box id="step-post" sx={{ scrollMarginTop: 90 }}>
              <Editor config={config} drop={drop} setDrop={setDrop} onMakeCard={() => scrollTo("step-card")} />
            </Box>
            <Box id="step-card" sx={{ scrollMarginTop: 90, mt: 10 }}>
              <CardStudio config={config} drop={drop} setDrop={setDrop} onBack={() => scrollTo("step-post")} />
            </Box>
          </Box>
        )}
        {view === "mascot" && <MascotStudio onBack={() => setView(drop ? "create" : "home")} />}
      </Container>
      {/* Floating companion widget that can open the Mascot Studio anytime */}
      <MascotCompanion onOpenStudio={() => setView("mascot")} />
    </>
  );
}
