import { useEffect, useRef, useState } from "react";
import { Box, Button, CircularProgress, Typography } from "@mui/material";
import { Mic, Square } from "lucide-react";
import { api } from "../../api/client";
import { ErrorAlert } from "../../components/ErrorAlert";
import { palette } from "../../theme";

const MAX_SECONDS = 30; // Saaras REST limit per request

function pickMimeType() {
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find(
    (t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t),
  );
}

export function VoiceRecorder({ onTranscript, disabled }) {
  const [phase, setPhase] = useState("idle"); // idle | recording | processing
  const [secondsLeft, setSecondsLeft] = useState(MAX_SECONDS);
  const [error, setError] = useState(null);
  const recorder = useRef(null);
  const stream = useRef(null);
  const chunks = useRef([]);

  // Count down while recording; auto-stop at zero.
  useEffect(() => {
    if (phase !== "recording") return undefined;
    if (secondsLeft <= 0) {
      recorder.current?.stop();
      return undefined;
    }
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [phase, secondsLeft]);

  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);

  async function start() {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError(new Error("This browser can't record audio. Type your note instead."));
      return;
    }
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError(new Error("Microphone access was blocked. Allow it in your browser, or type your note instead."));
      return;
    }
    const mimeType = pickMimeType();
    const rec = new MediaRecorder(stream.current, mimeType ? { mimeType } : undefined);
    chunks.current = [];
    rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
    rec.onstop = async () => {
      stream.current?.getTracks().forEach((t) => t.stop());
      setPhase("processing");
      try {
        const result = await api.transcribe(new Blob(chunks.current, { type: rec.mimeType }));
        onTranscript(result.transcript);
      } catch (e) {
        setError(e);
      } finally {
        setPhase("idle");
      }
    };
    recorder.current = rec;
    setSecondsLeft(MAX_SECONDS);
    rec.start();
    setPhase("recording");
  }

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
        {phase === "recording" ? (
          <Button variant="contained" color="error" startIcon={<Square size={14} />} onClick={() => recorder.current?.stop()}>
            Stop · {secondsLeft}s
          </Button>
        ) : (
          <Button
            variant="outlined"
            startIcon={phase === "processing" ? <CircularProgress size={14} /> : <Mic size={16} />}
            onClick={start}
            disabled={disabled || phase === "processing"}
          >
            {phase === "processing" ? "Transcribing…" : "Record a voice note"}
          </Button>
        )}
        <Typography variant="caption" color="text.secondary">
          Up to {MAX_SECONDS} seconds. Tell us what you want the post to say.
        </Typography>
      </Box>
      {phase === "recording" && (
        <Box
          aria-hidden
          sx={{ mt: 1.5, height: 4, borderRadius: 2, bgcolor: palette.surfaceHigh, overflow: "hidden" }}
        >
          <Box sx={{ height: "100%", width: `${(secondsLeft / MAX_SECONDS) * 100}%`, bgcolor: palette.pink, transition: "width 1s linear" }} />
        </Box>
      )}
      <ErrorAlert error={error} sx={{ mt: 1.5 }} />
    </Box>
  );
}
