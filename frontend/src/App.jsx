import { useEffect, useState } from "react";
import { Alert, Box, Button, CircularProgress, Container, Tab, Tabs, Typography } from "@mui/material";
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
  const [step, setStep] = useState("post"); // post | card, the tabs inside the Create page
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
    setStep("post");
    setView("create");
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
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap", borderBottom: `1px solid ${palette.border}`, mb: 3 }}>
              <Tabs value={step} onChange={(_, v) => setStep(v)} aria-label="Drop steps">
                <Tab value="post" label="1 · Write the post" />
                <Tab value="card" label="2 · Make the card" />
              </Tabs>
              <Box sx={{ flex: 1 }} />
              <Typography sx={{ fontFamily: fonts.pixel, fontSize: 10, color: palette.textMuted }}>
                {drop.repo.name} · {SHARE[drop.platform]?.name ?? drop.platform}
              </Typography>
              <Button size="small" variant="outlined" startIcon={<Plus size={14} />} onClick={() => setDrop(null)} sx={{ mb: 0.5 }}>
                New drop
              </Button>
            </Box>
            {step === "post" && <Editor config={config} drop={drop} setDrop={setDrop} onMakeCard={() => setStep("card")} />}
            {step === "card" && <CardStudio config={config} drop={drop} setDrop={setDrop} onBack={() => setStep("post")} />}
          </Box>
        )}
        {view === "mascot" && <MascotStudio onBack={() => setView(drop ? "create" : "home")} />}
      </Container>
      {/* Floating companion widget that can open the Mascot Studio anytime */}
      <MascotCompanion onOpenStudio={() => setView("mascot")} />
    </>
  );
}
