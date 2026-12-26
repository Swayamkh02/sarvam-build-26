import { useState } from "react";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  InputBase,
  MenuItem,
  Paper,
  Select,
  Typography,
} from "@mui/material";
import { ArrowRight, Github, Trash2 } from "lucide-react";
import { api } from "../../api/client";
import { ErrorAlert } from "../../components/ErrorAlert";
import { deleteSaved, loadRecentRepos, loadSaved, rememberRepo } from "../../storage";
import { fonts, palette } from "../../theme";
import { MASCOT_EVENTS } from "../mascot/engine/constants";
import { useMascotEvents } from "../mascot/useMascotEvents";
import { GenerationProgress } from "./GenerationProgress";
import { HeroMascot } from "./HeroMascot";
import { ShapeDialog, ShapeSummary } from "./ShapeDialog";

const DAY_OPTIONS = [1, 7, 14, 30];
const REPO_PATTERN = /^(?:https?:\/\/github\.com\/)?[\w.-]+\/[\w.-]+(?:\.git)?\/?$/;

export function CreateDrop({ config, form, setForm, onDrop, sampleRepo }) {
  const { emit, triggerEvent } = useMascotEvents();
  const [shapeOpen, setShapeOpen] = useState(false);
  const [step, setStep] = useState(null); // null | "ingest" | "generate"
  const [ingestResult, setIngestResult] = useState(null);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(loadSaved);
  const [recent] = useState(loadRecentRepos);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const busy = step !== null;

  const repo = form.repo.trim();
  const repoValid = REPO_PATTERN.test(repo);
  const showRepoHint = repo.length > 0 && !repoValid;
  const canSubmit = repoValid && !busy;
  const suggestions = [...(config.mock_mode ? [sampleRepo] : []), ...recent].filter((r, i, all) => all.indexOf(r) === i && r !== repo);

  async function createDrop() {
    setError(null);
    setIngestResult(null);
    try {
      setStep("ingest");
      triggerEvent(MASCOT_EVENTS.PR_ANALYSIS_STARTED, "Patch is analyzing your commits and PR diffs…");
      const ingest = await api.ingest(repo, form.days);
      setIngestResult(ingest);
      rememberRepo(ingest.repo.name);

      setStep("generate");
      emit("thinking", "Drafting your post and checking claims against git logs…");
      const generated = await api.generate({
        facts: ingest.facts,
        stats: ingest.stats,
        story: form.story,
        platform: form.platform,
        user_context: form.voiceText.trim() || undefined,
        repo_name: ingest.repo.name,
      });

      const contradicted = generated.claims.filter((c) => c.status === "contradicted").length;
      if (contradicted > 0) {
        triggerEvent(
          MASCOT_EVENTS.SECURITY_WARNING,
          `Shield flagged ${contradicted} unverified claim${contradicted > 1 ? "s" : ""}. Review in editor.`,
        );
      } else {
        triggerEvent(MASCOT_EVENTS.POST_GENERATED, "Drop ready! All claims verified against your commits.");
      }

      onDrop({
        repo: ingest.repo,
        stats: ingest.stats,
        facts: generated.facts,
        post: generated.post,
        claims: generated.claims,
        card: generated.card,
        verifiedText: generated.post,
        platform: form.platform,
        story: form.story,
        languages: form.languages,
      });
    } catch (e) {
      setError(e);
      triggerEvent(MASCOT_EVENTS.SECURITY_WARNING, "Something went wrong during generation. Try again?");
    } finally {
      setStep(null);
    }
  }

  return (
    <Box sx={{ maxWidth: 1040, mx: "auto", display: "flex", flexDirection: "column", minHeight: { md: "calc(100vh - 240px)" } }}>
      {/* Hero: headline, one-field start, mascot */}
      <Box
        sx={{
          display: "flex",
          gap: { xs: 3, md: 5 },
          alignItems: "center",
          flexDirection: { xs: "column", md: "row" },
          flex: { md: busy || error ? "none" : 1 },
          mb: { xs: 5, md: 4 },
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0, width: "100%" }}>
          <Typography variant="h1" sx={{ fontSize: { xs: 38, md: 60 }, lineHeight: 1.04 }}>
            You build it.
            <br />
            <Box
              component="span"
              sx={{ background: `linear-gradient(90deg, ${palette.purple}, ${palette.pink})`, WebkitBackgroundClip: "text", color: "transparent" }}
            >
              We make it drop.
            </Box>
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 2, mb: 3.5, maxWidth: 520, fontSize: 17 }}>
            Turn what you shipped into a post in your language. Every claim is checked against your commits.
          </Typography>

          <Paper
            component="form"
            onSubmit={(e) => {
              e.preventDefault();
              if (canSubmit) createDrop();
            }}
            sx={{
              p: 0.75,
              display: "flex",
              alignItems: "center",
              flexDirection: { xs: "column", sm: "row" },
              gap: { xs: 0.5, sm: 0 },
              borderRadius: 3,
              borderColor: showRepoHint ? "error.main" : palette.border,
              transition: "border-color .15s, box-shadow .15s",
              "&:focus-within": { borderColor: palette.purple, boxShadow: "0 0 0 4px rgba(152,117,255,0.2)" },
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", flex: 1, width: "100%", minWidth: 0, pl: 1.75 }}>
              <Github size={20} color={palette.textMuted} />
              <InputBase
                value={form.repo}
                onChange={(e) => set({ repo: e.target.value })}
                placeholder="owner/name or a GitHub URL"
                disabled={busy}
                fullWidth
                autoFocus
                inputProps={{
                  "aria-label": "Public GitHub repo",
                  spellCheck: false,
                  autoCapitalize: "none",
                  autoComplete: "off",
                  "data-1p-ignore": true,
                  "data-lpignore": true,
                }}
                sx={{ ml: 1.25, py: 1, fontSize: 16 }}
              />
            </Box>
            <Divider orientation="vertical" flexItem sx={{ my: 1, display: { xs: "none", sm: "block" } }} />
            <Select
              variant="standard"
              disableUnderline
              value={form.days}
              onChange={(e) => set({ days: Number(e.target.value) })}
              disabled={busy}
              inputProps={{ "aria-label": "Look back" }}
              sx={{ minWidth: 140, px: 1.5, width: { xs: "100%", sm: "auto" }, fontSize: 14.5, color: palette.textMuted }}
            >
              {DAY_OPTIONS.map((d) => (
                <MenuItem key={d} value={d}>
                  {d === 1 ? "Last 24 hours" : `Last ${d} days`}
                </MenuItem>
              ))}
            </Select>
            <Button
              type="submit"
              size="large"
              variant="contained"
              disabled={!canSubmit}
              endIcon={busy ? <CircularProgress size={16} color="inherit" /> : <ArrowRight size={18} />}
              sx={{
                px: 3,
                py: 1.4,
                borderRadius: 2.5,
                width: { xs: "100%", sm: "auto" },
                whiteSpace: "nowrap",
                background: canSubmit ? `linear-gradient(90deg, ${palette.purple}, ${palette.pink})` : undefined,
                color: "#fff",
              }}
            >
              {busy ? "Working…" : "Create Drop"}
            </Button>
          </Paper>

          <Box sx={{ mt: 1.5, minHeight: 32, display: "flex", flexWrap: "wrap", gap: 1, alignItems: "center" }}>
            {showRepoHint ? (
              <Typography variant="caption" color="error.main">
                Use the owner/name format, like vercel/next.js, or paste the repo's GitHub URL.
              </Typography>
            ) : (
              suggestions.length > 0 && (
                <>
                  <Typography variant="caption" color="text.secondary">
                    {config.mock_mode ? "Try" : "Recent"}:
                  </Typography>
                  {suggestions.map((r) => (
                    <Chip key={r} size="small" label={r} clickable disabled={busy} onClick={() => set({ repo: r })} sx={{ fontFamily: fonts.mono }} />
                  ))}
                </>
              )
            )}
          </Box>
          <ShapeSummary config={config} form={form} onOpen={() => setShapeOpen(true)} disabled={busy} />
        </Box>

        <Box sx={{ display: { xs: "none", md: "block" } }}>
          <HeroMascot />
        </Box>
      </Box>

      <ErrorAlert error={error} onRetry={createDrop} sx={{ mb: 3 }} />

      {busy && <GenerationProgress step={step} ingest={ingestResult} />}

      <ShapeDialog
        open={shapeOpen}
        onClose={() => setShapeOpen(false)}
        config={config}
        form={form}
        set={set}
        onCreate={createDrop}
        canSubmit={canSubmit}
      />

      {!busy && saved.length > 0 && (
        <Box sx={{ mt: 2, pb: 1 }}>
          <Typography sx={{ fontFamily: fonts.pixel, fontSize: 10, color: palette.purple, mb: 1.5 }}>PICK UP WHERE YOU LEFT OFF</Typography>
          <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "repeat(auto-fill, minmax(260px, 1fr))" } }}>
            {saved.map((d) => (
              <Paper
                key={d.id}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 0.5,
                  borderRadius: 8,
                  pl: 2.5,
                  pr: 1,
                  py: 1,
                  transition: "border-color .15s, transform .15s",
                  "&:hover": { borderColor: palette.purple, transform: "translateY(-1px)" },
                }}
              >
                <Box
                  component="button"
                  type="button"
                  onClick={() => onDrop(d)}
                  sx={{
                    all: "unset",
                    cursor: "pointer",
                    flex: 1,
                    minWidth: 0,
                    py: 0.75,
                    "&:focus-visible": { outline: `2px solid ${palette.purple}`, borderRadius: 2 },
                  }}
                >
                  <Typography noWrap sx={{ fontWeight: 600, fontSize: 15 }}>
                    {d.repo.name}
                  </Typography>
                  <Typography noWrap variant="body2" color="text.secondary">
                    {d.platform === "x" ? "X" : "LinkedIn"} · {new Date(d.savedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })} · {d.post}
                  </Typography>
                </Box>
                <IconButton
                  aria-label={`Delete saved drop for ${d.repo.name}`}
                  size="small"
                  onClick={() => {
                    deleteSaved(d.id);
                    setSaved(loadSaved());
                  }}
                >
                  <Trash2 size={16} />
                </IconButton>
              </Paper>
            ))}
          </Box>
        </Box>
      )}
    </Box>
  );
}
