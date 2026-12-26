import { useState } from "react";
import { Box, Button, CircularProgress, Tooltip, Typography } from "@mui/material";
import { Download, Mic } from "lucide-react";
import { api } from "../../api/client";
import { ErrorAlert } from "../../components/ErrorAlert";
import { palette } from "../../theme";

const MAX_CHARS = 2500; // Bulbul limit per request
const EXTENSION = { "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/wav": "wav", "audio/x-wav": "wav" };

// Narrates the post on demand (costs credits). The audio can be played here or downloaded to share on its own.
export function VoiceNote({ text, languageCode, languageName, fileStem }) {
  const [state, setState] = useState({ phase: "idle", src: null, mime: null, error: null });
  const tooLong = text.length > MAX_CHARS;

  async function create() {
    setState({ phase: "loading", src: null, mime: null, error: null });
    try {
      const { audio_base64, mime } = await api.narrate(text, languageCode);
      setState({ phase: "ready", src: `data:${mime};base64,${audio_base64}`, mime, error: null });
    } catch (error) {
      setState({ phase: "idle", src: null, mime: null, error });
    }
  }

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1.5 }}>
        <Box sx={{ flex: 1, minWidth: 200 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 14.5 }}>Voice note</Typography>
          <Typography variant="body2" color="text.secondary">
            Your post, spoken in {languageName}. Play it or download it to share on its own.
          </Typography>
        </Box>
        <Tooltip title={tooLong ? `Voice notes support up to ${MAX_CHARS} characters.` : ""}>
          <span>
            <Button
              variant="outlined"
              onClick={create}
              disabled={tooLong || state.phase === "loading"}
              startIcon={state.phase === "loading" ? <CircularProgress size={14} /> : <Mic size={16} />}
            >
              {state.phase === "loading" ? "Creating…" : state.src ? "Create again" : "Create voice note"}
            </Button>
          </span>
        </Tooltip>
      </Box>

      {state.src && (
        <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1.5, mt: 2 }}>
          <audio controls autoPlay src={state.src} style={{ flex: 1, minWidth: 220, maxWidth: 420 }} />
          <Button
            component="a"
            href={state.src}
            download={`${fileStem}-${languageCode}.${EXTENSION[state.mime] ?? "mp3"}`}
            variant="contained"
            startIcon={<Download size={16} />}
            sx={{ bgcolor: palette.purple, color: "#fff", boxShadow: "none" }}
          >
            Download
          </Button>
        </Box>
      )}
      <ErrorAlert error={state.error} onRetry={create} sx={{ mt: 2 }} />
    </Box>
  );
}
