import { useState } from "react";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { Bot, Github, Plus, Sparkles, Trash2, X } from "lucide-react";
import { api } from "../../api/client";
import { ErrorAlert } from "../../components/ErrorAlert";
import { SHARE } from "../editor/share";
import { deleteSaved, loadSaved } from "../../storage";
import { fonts, palette } from "../../theme";
import { MASCOT_EVENTS } from "../mascot/engine/constants";
import { PixelMascot } from "../mascot/PixelMascot";
import { useMascotEvents } from "../mascot/useMascotEvents";
import { VoiceRecorder } from "./VoiceRecorder";

const DAY_OPTIONS = [7, 14, 30];
const EXAMPLE_REPOS = ["Swayamkh02/devdrop-test-notes", "Swayamkh02/devdrop-test-weather", "Swayamkh02/sarvam-build-26"];

function Label({ children }) {
  return (
    <Typography sx={{ fontFamily: fonts.pixel, fontSize: 10, color: palette.textMuted, mb: 1.25, letterSpacing: 0.5 }}>
      {children}
    </Typography>
  );
}

export function CreateDrop({ config, form, setForm, onDrop, onOpenMascotStudio, sampleRepo }) {
  const { emit, triggerEvent } = useMascotEvents();
  const [step, setStep] = useState(null); // null | "ingest" | "generate"
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(loadSaved);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const busy = step !== null;

  async function createDrop() {
    setError(null);
    try {
      setStep("ingest");
      triggerEvent(MASCOT_EVENTS.PR_ANALYSIS_STARTED, "Patch is analyzing your commits and PR diffs…");
      const ingest = await api.ingest(form.repo.trim(), form.days);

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
          `Shield flagged ${contradicted} unverified claim${contradicted > 1 ? "s" : ""}. Review in editor.`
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
        verifiedText: generated.post,
        platform: form.platform,
        story: form.story,
        languages: form.languages ?? [],
        card: generated.card ?? null,
      });
    } catch (e) {
      setError(e);
      triggerEvent(MASCOT_EVENTS.SECURITY_WARNING, "Something went wrong during generation. Try again?");
    } finally {
      setStep(null);
    }
  }

  const canSubmit = form.repo.trim().length >= 3 && !busy;
  const stepLabel = step === "ingest" ? "Reading your repo…" : "Writing and verifying…";

  return (
    <Box sx={{ maxWidth: 880, mx: "auto" }}>
      <Box sx={{ textAlign: "center", mb: { xs: 4, md: 6 } }}>
        <Box sx={{ display: "inline-flex", alignItems: "center", gap: 1.5, mb: 2 }}>
          <PixelMascot mascot="byte" animation="wave" size={56} />
          <Typography sx={{ fontFamily: fonts.pixel, fontSize: 11, color: palette.lime, letterSpacing: 1.5 }}>
            DEVDROP // AUTOMATED DEV STORYTELLER
          </Typography>
        </Box>
        <Typography variant="h2" sx={{ fontSize: { xs: 34, md: 52 }, lineHeight: 1.1 }}>
          You build it.
          <br />
          <Box
            component="span"
            sx={{
              background: `linear-gradient(90deg, ${palette.purple}, ${palette.pink})`,
              WebkitBackgroundClip: "text",
              color: "transparent",
            }}
          >
            We make it drop.
          </Box>
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 2, maxWidth: 560, mx: "auto" }}>
          Turn what you shipped into social drops and high-res cards in English and 10 Indian languages. Every claim checked against git.
        </Typography>
      </Box>

      <Paper sx={{ p: { xs: 2.5, md: 4 } }}>
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            if (canSubmit) createDrop();
          }}
        >
          <Label>1 · YOUR REPO</Label>
          <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap" }}>
            <TextField
              value={form.repo}
              onChange={(e) => set({ repo: e.target.value })}
              placeholder="owner/name or a GitHub URL"
              label="Public GitHub repo"
              disabled={busy}
              sx={{ flex: "1 1 320px" }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Github size={18} />
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              select
              label="Look back"
              value={form.days}
              onChange={(e) => set({ days: Number(e.target.value) })}
              disabled={busy}
              sx={{ width: 140 }}
            >
              {DAY_OPTIONS.map((d) => (
                <MenuItem key={d} value={d}>
                  {d} days
                </MenuItem>
              ))}
            </TextField>
          </Box>
          {!config.mock_mode && !form.repo && (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", mt: 1.25 }}>
              <Typography variant="caption" color="text.secondary">
                No repo handy? Try
              </Typography>
              {EXAMPLE_REPOS.map((r) => (
                <Chip key={r} size="small" clickable variant="outlined" label={r} onClick={() => set({ repo: r })} />
              ))}
            </Box>
          )}
          {config.mock_mode && form.repo !== sampleRepo && (
            <Button size="small" sx={{ mt: 1 }} onClick={() => set({ repo: sampleRepo })}>
              Use the sample repo
            </Button>
          )}

          <Box sx={{ mt: 4 }}>
            <Label>2 · WHAT'S THE STORY?</Label>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
              {config.stories.map((s) => (
                <Chip
                  key={s.id}
                  label={s.label}
                  clickable
                  disabled={busy}
                  onClick={() => {
                    set({ story: s.id });
                    triggerEvent(MASCOT_EVENTS.STORY_CREATED, `Story chosen: ${s.label}`);
                  }}
                  color={form.story === s.id ? "primary" : "default"}
                  variant={form.story === s.id ? "filled" : "outlined"}
                />
              ))}
            </Box>
          </Box>

          <Box sx={{ mt: 4, display: "flex", gap: 4, flexWrap: "wrap" }}>
            <Box>
              <Label>3 · WHERE WILL IT GO?</Label>
              <ToggleButtonGroup
                exclusive
                value={form.platform}
                onChange={(_, v) => v && set({ platform: v })}
                disabled={busy}
                aria-label="Platform"
              >
                {config.platforms.map((p) => (
                  <ToggleButton key={p} value={p} sx={{ px: 3 }}>
                    {SHARE[p]?.name ?? p}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            </Box>
          </Box>

          <Box sx={{ mt: 4 }}>
            <Label>4 · WHAT DO YOU WANT TO SAY? (OPTIONAL, BUT IT HELPS MOST)</Label>
            <VoiceRecorder disabled={busy} onTranscript={(t) => set({ voiceText: t })} />
            <TextField
              fullWidth
              multiline
              minRows={2}
              value={form.voiceText}
              onChange={(e) => set({ voiceText: e.target.value })}
              placeholder="The main point of your post, in your own words. The post is built around this."
              disabled={busy}
              sx={{ mt: 1.5 }}
              inputProps={{ maxLength: 1000, "aria-label": "Your own words" }}
              helperText="The post is written around this. Claims that come only from here are marked “Your word”."
            />
          </Box>

          <ErrorAlert error={error} onRetry={createDrop} sx={{ mt: 3 }} />

          <Button
            type="submit"
            size="large"
            variant="contained"
            disabled={!canSubmit}
            startIcon={busy ? <CircularProgress size={18} color="inherit" /> : <Sparkles size={18} />}
            sx={{
              mt: 4,
              py: 1.5,
              px: 4,
              width: { xs: "100%", sm: "auto" },
              background: canSubmit ? `linear-gradient(90deg, ${palette.purple}, ${palette.pink})` : undefined,
              color: "#fff",
            }}
          >
            {busy ? stepLabel : "Create Drop"}
          </Button>
        </Box>
      </Paper>

      {saved.length > 0 && (
        <Box sx={{ mt: 5 }}>
          <Label>CONTINUE A SAVED DROP</Label>
          <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
            {saved.map((d) => (
              <Paper key={d.id} sx={{ p: 2, display: "flex", alignItems: "center", gap: 1 }}>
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
                    {SHARE[d.platform]?.name ?? d.platform} · {new Date(d.savedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })} · {d.post}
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

      {/* Subtle Mascot Playground Link */}
      {onOpenMascotStudio && (
        <Box sx={{ mt: 6, textAlign: "center" }}>
          <Button
            size="small"
            variant="text"
            onClick={onOpenMascotStudio}
            startIcon={<Bot size={15} color={palette.purple} />}
            sx={{ color: palette.textMuted, fontSize: 12, textTransform: "none" }}
          >
            Looking for the Pixel Mascot Animation Studio? Open Mascot Lab →
          </Button>
        </Box>
      )}
    </Box>
  );
}
