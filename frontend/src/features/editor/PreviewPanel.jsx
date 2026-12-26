import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Menu,
  MenuItem,
  Paper,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { Copy, Eye, Plus, RotateCcw } from "lucide-react";
import { api } from "../../api/client";
import { ErrorAlert } from "../../components/ErrorAlert";
import { palette } from "../../theme";
import { useMascotEvents } from "../mascot/useMascotEvents";
import { VoiceNote } from "./VoiceNote";
import { PostPreview } from "./PostPreview";

// Flat, platform-coloured buttons so it's obvious where the post is going.
const SHARE = {
  x: {
    label: "Post on X",
    url: (t) => `https://x.com/intent/post?text=${encodeURIComponent(t)}`,
    style: { bgcolor: "#fff", color: "#000" },
    hover: { bgcolor: "#E7E9EA" },
  },
  linkedin: {
    label: "Post on LinkedIn",
    url: (t) => `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(t)}`,
    style: { bgcolor: "#0A66C2", color: "#fff" },
    hover: { bgcolor: "#004182" },
  },
};

// The post as readers will see it, in English or any translated language, with listen and share.
export function PreviewPanel({ config, drop, beforeShare, onToast }) {
  const { emit } = useMascotEvents();
  const options = config.languages.filter((l) => l.code !== "en-IN");
  const picks = (drop.languages ?? (drop.language ? [drop.language] : [])).filter((c) => options.some((l) => l.code === c));
  const [extra, setExtra] = useState([]);
  const [lang, setLang] = useState("en-IN");
  const [mode, setMode] = useState("modern-colloquial");
  const [results, setResults] = useState({}); // `${code}:${mode}` -> {text, numbers_preserved, source}
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [moreAnchor, setMoreAnchor] = useState(null);

  const tabs = [...picks, ...extra.filter((c) => !picks.includes(c))];
  const nameOf = (code) => (code === "en-IN" ? "English" : options.find((l) => l.code === code)?.name ?? code);
  const translated = lang !== "en-IN";
  const result = results[`${lang}:${mode}`];
  const outdated = translated && result && result.source !== drop.post;
  const shown = translated ? result?.text ?? "" : drop.post;
  const author = drop.repo.name.split("/")[0];

  async function translate(code, style) {
    setBusy(true);
    setError(null);
    emit("thinking", "Translating…");
    try {
      const res = await api.translate(drop.post, code, style);
      setResults((r) => ({ ...r, [`${code}:${style}`]: { ...res, source: drop.post } }));
      emit("happy", "Translated!");
    } catch (e) {
      setError(e);
      emit("concerned", "Translation failed.");
    } finally {
      setBusy(false);
    }
  }

  function pick(code) {
    setLang(code);
    setError(null);
    if (code !== "en-IN" && !results[`${code}:${mode}`]) translate(code, mode);
  }

  function changeMode(style) {
    setMode(style);
    if (translated && !results[`${lang}:${style}`]) translate(lang, style);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(shown);
      onToast("Copied to clipboard");
    } catch {
      onToast("Couldn't copy. Select the text and copy it manually.");
    }
  }

  async function share(platform) {
    // LinkedIn's prefill is unreliable, so the text is always copied as well.
    try {
      await navigator.clipboard.writeText(shown);
    } catch {
      /* the composer link still opens */
    }
    window.open(SHARE[platform].url(shown), "_blank", "noopener,noreferrer");
    onToast(`Opening ${platform === "x" ? "X" : "LinkedIn"}. The text is copied too, paste it if the box is empty.`);
  }

  const canShare = !!shown.trim() && !busy;

  return (
    <Paper sx={{ p: 2.5, height: "100%", display: "flex", flexDirection: "column" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
        <Eye size={18} color={palette.blue} />
        <Typography variant="h6" sx={{ fontSize: 17 }}>
          Preview
        </Typography>
      </Box>

      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1, mb: 2 }}>
        {["en-IN", ...tabs].map((code) => (
          <Chip
            key={code}
            clickable
            disabled={busy}
            onClick={() => pick(code)}
            color={code === lang ? "primary" : "default"}
            variant={code === lang ? "filled" : "outlined"}
            label={`${nameOf(code)}${results[`${code}:${mode}`] ? " ✓" : ""}`}
          />
        ))}
        <Chip
          clickable
          disabled={busy}
          variant="outlined"
          icon={<Plus size={14} />}
          label="Language"
          onClick={(e) => setMoreAnchor(e.currentTarget)}
        />
        <Menu anchorEl={moreAnchor} open={!!moreAnchor} onClose={() => setMoreAnchor(null)}>
          {options
            .filter((l) => !tabs.includes(l.code))
            .map((l) => (
              <MenuItem
                key={l.code}
                onClick={() => {
                  setMoreAnchor(null);
                  setExtra((e) => [...e, l.code]);
                  pick(l.code);
                }}
              >
                {l.name}
              </MenuItem>
            ))}
        </Menu>
        {translated && (
          <ToggleButtonGroup
            size="small"
            exclusive
            value={mode}
            onChange={(_, v) => v && changeMode(v)}
            disabled={busy}
            aria-label="Translation style"
            sx={{ ml: "auto" }}
          >
            <ToggleButton value="modern-colloquial">Natural</ToggleButton>
            <ToggleButton value="code-mixed">Code-mixed</ToggleButton>
          </ToggleButtonGroup>
        )}
      </Box>

      <ErrorAlert error={error} onRetry={() => translate(lang, mode)} sx={{ mb: 2 }} />

      {outdated && (
        <Alert
          severity="warning"
          variant="outlined"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" startIcon={<RotateCcw size={14} />} onClick={() => translate(lang, mode)} disabled={busy}>
              Re-translate
            </Button>
          }
        >
          You edited the post after this translation.
        </Alert>
      )}
      {translated && result && !result.numbers_preserved && (
        <Alert severity="warning" variant="outlined" sx={{ mb: 2 }}>
          A number from your post may be missing or changed in this translation. Check it before you publish.
        </Alert>
      )}

      <Box sx={{ flex: 1, width: "100%", maxWidth: 560, mx: "auto", display: "flex", flexDirection: "column", justifyContent: "center", py: 2, opacity: outdated ? 0.6 : 1 }}>
        {translated && !result ? (
          <Box sx={{ minHeight: 160, display: "grid", placeItems: "center", color: palette.textMuted }}>
            {busy ? (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                <CircularProgress size={18} /> Translating to {nameOf(lang)}…
              </Box>
            ) : (
              <Typography variant="body2">Pick a language to see your post in it.</Typography>
            )}
          </Box>
        ) : (
          <PostPreview platform={drop.platform} text={shown} author={author} />
        )}
      </Box>

      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1.5, mt: 2.5 }}>
        <Button
          variant="contained"
          disabled={!canShare}
          onClick={() => beforeShare(() => share(drop.platform))}
          sx={{
            ...SHARE[drop.platform]?.style,
            boxShadow: "none",
            fontWeight: 700,
            px: 2.5,
            "&:hover": { ...SHARE[drop.platform]?.hover, boxShadow: "none" },
          }}
        >
          {SHARE[drop.platform]?.label ?? "Share"}
        </Button>
        <Button variant="outlined" startIcon={<Copy size={16} />} onClick={copy} disabled={!canShare}>
          Copy text
        </Button>
      </Box>
      {canShare && (
        <Box sx={{ mt: 2, pt: 2, borderTop: `1px solid ${palette.border}` }}>
          <VoiceNote
            key={`${lang}:${mode}:${shown}`}
            text={shown}
            languageCode={lang}
            languageName={nameOf(lang)}
            fileStem={`devdrop-${drop.repo.name.replace("/", "-")}`}
          />
        </Box>
      )}
    </Paper>
  );
}
