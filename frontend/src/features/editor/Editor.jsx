import { useState } from "react";
import {
  Box,
  Button,
  ButtonGroup,
  CircularProgress,
  Menu,
  MenuItem,
  Paper,
  Snackbar,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Image,
  Maximize2,
  Minimize2,
  RotateCcw,
  Save,
  Undo2,
} from "lucide-react";
import { api } from "../../api/client";
import { ErrorAlert } from "../../components/ErrorAlert";
import { saveDrop } from "../../storage";
import { fonts, palette } from "../../theme";
import { MASCOT_EVENTS } from "../mascot/engine/constants";
import { useMascotEvents } from "../mascot/useMascotEvents";
import { ClaimsPanel } from "./ClaimsPanel";
import { EvidenceDrawer } from "./EvidenceDrawer";
import { charCount, POST_LIMITS } from "./PostPreview";
import { PreviewPanel } from "./PreviewPanel";
import { ShareGate } from "./ShareGate";
import { SHARE } from "./share";

const TONES = ["Casual", "Professional", "Excited", "Humble", "Technical"];

export function Editor({ config, drop, setDrop, onMakeCard }) {
  const { emit, triggerEvent } = useMascotEvents();
  const [busy, setBusy] = useState(null); // "transform" | "verify" | null
  const [error, setError] = useState(null);
  const [retry, setRetry] = useState(null);
  const [selected, setSelected] = useState(null);
  const [toneAnchor, setToneAnchor] = useState(null);
  const [undo, setUndo] = useState(null);
  const [toast, setToast] = useState("");

  const stale = drop.post !== drop.verifiedText;
  const limit = POST_LIMITS[drop.platform] ?? null;
  const length = charCount(drop.post);
  // Claims that aren't backed by the repo. "Your word" claims come from the voice note and are fine.
  const issues = drop.claims.filter((c) => c.status !== "verified" && c.status !== "user_stated");
  const [pending, setPending] = useState(null); // { go } while the share check is open
  const beforeShare = (go) => (stale || issues.length > 0 ? setPending({ go }) : go());
  const update = (patch) => setDrop((d) => ({ ...d, ...patch }));

  async function run(kind, task) {
    setBusy(kind);
    setError(null);
    setRetry(() => () => run(kind, task));
    try {
      await task();
    } catch (e) {
      setError(e);
      triggerEvent(MASCOT_EVENTS.SECURITY_WARNING, "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  // Check `text` against the repo, store the result, and tell the mascot.
  async function checkClaims(text) {
    triggerEvent(MASCOT_EVENTS.PR_ANALYSIS_STARTED, "Checking every claim against git facts…");
    const { claims } = await api.verify(text, drop.facts, drop.stats);
    update({ claims, verifiedText: text });
    const bad = claims.filter((c) => c.status === "contradicted").length;
    if (bad > 0) {
      triggerEvent(MASCOT_EVENTS.SECURITY_WARNING, `${bad} claim${bad > 1 ? "s don't" : " doesn't"} match your repo.`);
    } else {
      triggerEvent(MASCOT_EVENTS.POST_GENERATED, "All claims verified against commits!");
    }
  }

  // Rewrites the post, then re-checks the new wording so the user never has to.
  const transform = (action, tone, platform = drop.platform) =>
    run("transform", async () => {
      emit("thinking", action === "adapt" ? `Rewriting for ${SHARE[platform].name}…` : "Rewriting post with Sarvam 105B…");
      const { text } = await api.transform(drop.post, action, tone, platform);
      setUndo({ post: drop.post, platform: drop.platform, claims: drop.claims, verifiedText: drop.verifiedText });
      update({ post: text, platform });
      await checkClaims(text);
    });

  const verify = () => run("verify", () => checkClaims(drop.post));

  function save() {
    const saved = saveDrop(drop);
    update({ id: saved.id });
    setToast("Saved in this browser");
    triggerEvent(MASCOT_EVENTS.MILESTONE_COMPLETED, "Draft saved! Byte did a backflip.");
  }

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 2, mb: 3 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontFamily: fonts.pixel, fontSize: 10, color: palette.textMuted, mb: 1 }}>
            EDITOR
          </Typography>
          <Typography variant="h4" noWrap sx={{ fontSize: { xs: 22, md: 28 } }}>
            {drop.repo.name}
          </Typography>
        </Box>
        <Box sx={{ flex: 1 }} />
        <ToggleButtonGroup
          size="small"
          exclusive
          value={drop.platform}
          disabled={!!busy}
          onChange={(_, v) => v && v !== drop.platform && transform("adapt", undefined, v)}
          aria-label="Rewrite for platform"
        >
          {config.platforms.map((p) => (
            <ToggleButton key={p} value={p} sx={{ px: 2 }}>
              {SHARE[p]?.name ?? p}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <Button
          variant="contained"
          endIcon={<ArrowRight size={16} />}
          startIcon={<Image size={16} />}
          onClick={onMakeCard}
          sx={{ bgcolor: palette.purple, color: "#fff", boxShadow: "none", "&:hover": { bgcolor: palette.purple, filter: "brightness(1.12)", boxShadow: "none" } }}
        >
          Make the card
        </Button>
      </Box>

      <Box
        sx={{
          display: "grid",
          gap: 3,
          gridTemplateColumns: "minmax(0, 1fr)",
          "@media (min-width:1100px)": { gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)" },
          alignItems: "stretch",
        }}
      >
        <Box sx={{ display: "grid", gap: 3, minWidth: 0, gridTemplateColumns: "minmax(0, 1fr)" }}>
          <Paper sx={{ p: 2.5 }}>
            <TextField
              fullWidth
              multiline
              minRows={9}
              value={drop.post}
              onChange={(e) => update({ post: e.target.value })}
              inputProps={{ "aria-label": "Post text" }}
              disabled={busy === "transform"}
            />
            <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1.5, mt: 1.5 }}>
              <Typography
                variant="caption"
                sx={{
                  fontFamily: fonts.mono,
                  color: limit && length > limit ? "error.main" : "text.secondary",
                  fontWeight: limit && length > limit ? 700 : 400,
                }}
              >
                {length}
                {limit ? ` / ${limit}` : ""} characters
              </Typography>
              <Box sx={{ flex: 1 }} />
              <ButtonGroup size="small" variant="outlined" disabled={!!busy}>
                <Button startIcon={<Minimize2 size={14} />} onClick={() => transform("shorten")}>
                  Shorten
                </Button>
                <Button startIcon={<Maximize2 size={14} />} onClick={() => transform("expand")}>
                  Expand
                </Button>
                <Button endIcon={<ChevronDown size={14} />} onClick={(e) => setToneAnchor(e.currentTarget)}>
                  Tone
                </Button>
              </ButtonGroup>
              {undo !== null && (
                <Button
                  size="small"
                  startIcon={<Undo2 size={14} />}
                  onClick={() => {
                    update(undo);
                    setUndo(null);
                  }}
                >
                  Undo
                </Button>
              )}
              <Menu anchorEl={toneAnchor} open={!!toneAnchor} onClose={() => setToneAnchor(null)}>
                {TONES.map((t) => (
                  <MenuItem
                    key={t}
                    onClick={() => {
                      setToneAnchor(null);
                      transform("tone", t.toLowerCase());
                    }}
                  >
                    {t}
                  </MenuItem>
                ))}
              </Menu>
            </Box>

            <ErrorAlert error={error} onRetry={retry} sx={{ mt: 2 }} />

            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, mt: 2.5 }}>
              <Button
                variant={stale ? "contained" : "outlined"}
                color={stale ? "success" : "primary"}
                onClick={verify}
                disabled={!!busy || !drop.post.trim()}
                startIcon={
                  busy === "verify" ? (
                    <CircularProgress size={14} color="inherit" />
                  ) : stale ? (
                    <RotateCcw size={16} />
                  ) : (
                    <Check size={16} />
                  )
                }
              >
                {busy === "verify" ? "Checking…" : stale ? "Re-verify claims" : "Re-check claims"}
              </Button>
              <Button variant="outlined" startIcon={<Save size={16} />} onClick={save}>
                Save
              </Button>
            </Box>
          </Paper>
          <ClaimsPanel claims={drop.claims} stale={stale} onSelect={setSelected} />
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <PreviewPanel config={config} drop={drop} beforeShare={beforeShare} onToast={setToast} />
        </Box>
      </Box>

      <ShareGate
        open={pending !== null}
        stale={stale}
        issues={issues}
        verifying={busy === "verify"}
        platformLabel={SHARE[drop.platform].label}
        onVerify={verify}
        onEdit={() => setPending(null)}
        onProceed={() => {
          const go = pending?.go;
          setPending(null);
          go?.();
        }}
      />

      <EvidenceDrawer claim={selected} facts={drop.facts} stats={drop.stats} onClose={() => setSelected(null)} />
      <Snackbar
        open={!!toast}
        autoHideDuration={2500}
        onClose={() => setToast("")}
        message={toast}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
      />
    </Box>
  );
}
