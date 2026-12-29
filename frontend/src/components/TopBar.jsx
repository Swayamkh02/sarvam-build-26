import { AppBar, Box, Button, Chip, Tab, Tabs, Toolbar, Typography } from "@mui/material";
import { Sparkles } from "lucide-react";
import { fonts, palette } from "../theme";

const SERVICE_LABEL = {
  ingest: "GitHub data",
  chat: "post writing",
  prism: "claim checks",
  translate: "translation",
  stt: "voice notes",
  tts: "narration",
};

export function TopBar({ view, onNavigate, mockMode, liveServices = [] }) {
  const partlyLive = mockMode && liveServices.length > 0;
  return (
    <>
      {mockMode && (
        <Box sx={{ bgcolor: palette.blue, color: palette.ink, textAlign: "center", py: 0.5, px: 2 }}>
          <Typography variant="caption" sx={{ fontWeight: 600 }}>
            {partlyLive
              ? `Partly live: ${liveServices.map((s) => SERVICE_LABEL[s]).join(", ")} run for real. The rest is sample data.`
              : "Demo mode: sample repo and recorded AI responses. No live calls are made."}
          </Typography>
        </Box>
      )}
      <AppBar
        position="sticky"
        color="transparent"
        elevation={0}
        sx={{
          backdropFilter: "blur(12px)",
          bgcolor: "rgba(23,19,38,0.85)",
          borderBottom: `1px solid ${palette.border}`,
        }}
      >
        <Toolbar sx={{ gap: 2, minHeight: { xs: 56, md: 64 } }}>
          <Typography
            component="a"
            href="#"
            onClick={(e) => {
              e.preventDefault();
              onNavigate("home");
            }}
            sx={{
              fontFamily: fonts.pixel,
              fontSize: 14,
              color: palette.text,
              textDecoration: "none",
              display: "flex",
              alignItems: "center",
              gap: 1,
            }}
          >
            <Box component="span" sx={{ color: palette.lime }}>
              ▼
            </Box>{" "}
            DevDrop
          </Typography>

          <Tabs
            value={view}
            onChange={(_, v) => onNavigate(v)}
            sx={{
              ml: 1,
              display: { xs: "none", sm: "flex" },
              minHeight: 40,
              "& .MuiTab-root": { minHeight: 40, fontWeight: 600 },
            }}
            aria-label="Navigation Tabs"
          >
            <Tab value="home" label="Home" />
            <Tab value="create" label="Create" />
            <Tab value="mascot" label="Mascot Lab" />
          </Tabs>

          <Box sx={{ flexGrow: 1 }} />
          {mockMode && (
            <Chip
              size="small"
              label={partlyLive ? "PARTLY LIVE" : "DEMO"}
              sx={{ fontFamily: fonts.pixel, fontSize: 9, bgcolor: palette.surfaceHigh }}
            />
          )}
          <Button
            variant="contained"
            startIcon={<Sparkles size={16} />}
            onClick={() => onNavigate("create")}
            sx={{
              bgcolor: palette.purple,
              boxShadow: "none",
              "&:hover": { bgcolor: palette.purple, filter: "brightness(1.12)", boxShadow: "none" },
              color: "#fff",
              px: 2.5,
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            Create Drop
          </Button>
        </Toolbar>
      </AppBar>
    </>
  );
}
