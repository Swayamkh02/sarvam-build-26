import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";
import { CheckCircle2, RotateCcw } from "lucide-react";
import { StatusBadge } from "../../components/StatusBadge";
import { palette } from "../../theme";

// Shown when the user clicks Post but claims don't match, or the post changed since the last check.
export function ShareGate({ open, stale, issues, verifying, platformLabel, onVerify, onEdit, onProceed }) {
  const clean = !stale && issues.length === 0;
  return (
    <Dialog open={open} onClose={onEdit} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: 4 } }}>
      <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        {clean && <CheckCircle2 size={22} color={palette.lime} />}
        {clean
          ? "All claims check out"
          : stale
            ? "You edited the post"
            : `${issues.length} claim${issues.length > 1 ? "s" : ""} to look at before you post`}
      </DialogTitle>

      <DialogContent dividers sx={{ display: "grid", gap: 2 }}>
        {clean ? (
          <Typography color="text.secondary">Every claim matches your commits and pull requests. Good to go.</Typography>
        ) : (
          <>
            {stale && (
              <Alert severity="warning" variant="outlined">
                You changed the post since the last claim check, so the results below may be out of date.
              </Alert>
            )}
            {!stale && (
              <Typography color="text.secondary">
                These don't fully match your repo. A reader who checks could call them out.
              </Typography>
            )}
            {issues.length > 0 && (
              <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1.25, opacity: stale ? 0.6 : 1 }}>
                {issues.map((c) => (
                  <Box
                    component="li"
                    key={c.id}
                    sx={{ p: 1.5, borderRadius: 2, border: `1px solid ${palette.border}`, bgcolor: "rgba(255,255,255,0.02)" }}
                  >
                    <Typography sx={{ fontSize: 14.5, fontWeight: 500, mb: 0.75 }}>{c.text}</Typography>
                    <StatusBadge status={c.status} />
                    {c.detail && (
                      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.75 }}>
                        {c.detail}
                      </Typography>
                    )}
                  </Box>
                ))}
              </Box>
            )}
          </>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, flexWrap: "wrap", gap: 1 }}>
        {!clean && (
          <Button color="inherit" onClick={onProceed} sx={{ mr: "auto", color: palette.textMuted }}>
            Post anyway
          </Button>
        )}
        <Button onClick={onEdit}>Go back and edit</Button>
        {clean ? (
          <Button variant="contained" onClick={onProceed}>
            {platformLabel}
          </Button>
        ) : (
          <Button
            variant="contained"
            onClick={onVerify}
            disabled={verifying}
            startIcon={verifying ? <CircularProgress size={14} color="inherit" /> : <RotateCcw size={16} />}
          >
            {verifying ? "Checking…" : "Re-verify claims"}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
