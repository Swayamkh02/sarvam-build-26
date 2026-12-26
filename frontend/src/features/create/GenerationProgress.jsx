import { Box, CircularProgress, Paper, Typography } from "@mui/material";
import { Check } from "lucide-react";
import { fonts, palette } from "../../theme";
import { PixelMascot } from "../mascot/PixelMascot";

function Step({ state, title, detail }) {
  return (
    <Box sx={{ display: "flex", gap: 1.75, alignItems: "flex-start" }}>
      <Box
        sx={{
          width: 28,
          height: 28,
          flex: "none",
          borderRadius: "50%",
          display: "grid",
          placeItems: "center",
          bgcolor: state === "done" ? palette.lime : "transparent",
          border: state === "done" ? "none" : `2px solid ${state === "active" ? palette.purple : palette.border}`,
          color: palette.ink,
        }}
      >
        {state === "done" && <Check size={16} />}
        {state === "active" && <CircularProgress size={14} thickness={6} />}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600, color: state === "pending" ? "text.secondary" : "text.primary" }}>{title}</Typography>
        {detail && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            {detail}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// Shown in place of the options while a drop is being made. `ingest` is the real
// response from /api/ingest once it arrives, so the summary below is not invented.
export function GenerationProgress({ step, ingest }) {
  const stats = ingest?.stats;
  const latest = ingest?.facts.filter((f) => f.kind === "commit").slice(0, 3) ?? [];

  return (
    <Paper
      aria-live="polite"
      sx={{ p: { xs: 2.5, md: 4 }, display: "flex", gap: 4, alignItems: "center", flexDirection: { xs: "column", sm: "row" } }}
    >
      <Box sx={{ flex: "none", display: "grid", placeItems: "center", width: 160, height: 160, borderRadius: 3, bgcolor: palette.surfaceHigh }}>
        <PixelMascot mascot="patch" animation="thinking" size={120} />
      </Box>

      <Box sx={{ flex: 1, minWidth: 0, display: "grid", gap: 2.25, width: "100%" }}>
        <Step
          state={step === "ingest" ? "active" : "done"}
          title={step === "ingest" ? "Reading your repo…" : "Read your repo"}
          detail={
            stats &&
            `${plural(stats.commits, "commit")} · ${plural(stats.prs, "merged PR")} · ${plural(stats.active_days, "active day")}`
          }
        />
        {latest.length > 0 && (
          <Box sx={{ ml: "44px", display: "grid", gap: 0.5, fontFamily: fonts.mono, fontSize: 12, color: palette.textMuted }}>
            {latest.map((f) => (
              <Box key={f.id} sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                <Box component="span" sx={{ color: palette.lime }}>
                  {f.ref}
                </Box>{" "}
                {f.text}
              </Box>
            ))}
          </Box>
        )}
        <Step
          state={step === "generate" ? "active" : "pending"}
          title="Writing your post and checking every claim"
          detail={step === "generate" ? "Sarvam writes it, then each claim is checked against your commits." : undefined}
        />
      </Box>
    </Paper>
  );
}
