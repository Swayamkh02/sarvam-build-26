import { AppBar, Box, Button, Chip, Tab, Tabs, Toolbar, Typography } from "@mui/material";
import { Sparkles } from "lucide-react";
import { fonts, palette } from "../theme";

export function TopBar({ view, hasDrop, onNavigate, mockMode }) {
  return (
    <>
      {mockMode && (
        <Box sx={{ bgcolor: palette.blue, color: palette.ink, textAlign: "center", py: 0.5, px: 2 }}>
          <Typography variant="caption" sx={{ fontWeight: 600 }}>
            Demo mode: sample repo and recorded AI responses. No live calls are made.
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
              onNavigate("create");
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
            <Tab value="create" label="Create" />
            <Tab value="editor" label="Editor" disabled={!hasDrop} />
            <Tab value="card" label="Card Studio" />
            <Tab value="mascot" label="Mascot Studio" />
          </Tabs>

          <Box sx={{ flexGrow: 1 }} />
          {mockMode && (
            <Chip
              size="small"
              label="DEMO"
              sx={{ fontFamily: fonts.pixel, fontSize: 9, bgcolor: palette.surfaceHigh }}
            />
          )}
          <Button
            variant="contained"
            startIcon={<Sparkles size={16} />}
            onClick={() => onNavigate("create")}
            sx={{
              background: `linear-gradient(90deg, ${palette.purple}, ${palette.pink})`,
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
