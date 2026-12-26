import { useState } from "react";
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { ArrowRight, Mic, SlidersHorizontal, X } from "lucide-react";
import { palette } from "../../theme";
import { MASCOT_EVENTS } from "../mascot/engine/constants";
import { useMascotEvents } from "../mascot/useMascotEvents";
import { LanguagePicker, MAX_LANGUAGES, NATIVE_NAMES, PLATFORM_META, PlatformPicker, Section, StoryPicker } from "./Pickers";
import { VoiceRecorder } from "./VoiceRecorder";

function summaryLabels(config, form) {
  const story = config.stories.find((s) => s.id === form.story)?.label;
  const platform = PLATFORM_META[form.platform]?.name ?? form.platform;
  const languages = form.languages.map((c) => NATIVE_NAMES[c] ?? c).join(" + ");
  return [story, platform, languages ? `English + ${languages}` : "English", form.voiceText.trim() && "Your voice note"].filter(Boolean);
}

// One line under the command bar that shows what will be created, so the options are never out of sight.
export function ShapeSummary({ config, form, onOpen, disabled }) {
  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1, mt: 1 }}>
      <Button
        size="small"
        variant="outlined"
        startIcon={<SlidersHorizontal size={15} />}
        onClick={onOpen}
        disabled={disabled}
        sx={{ borderRadius: 5 }}
      >
        Shape your drop
      </Button>
      {summaryLabels(config, form).map((label) => (
        <Chip key={label} size="small" label={label} onClick={onOpen} disabled={disabled} />
      ))}
    </Box>
  );
}

export function ShapeDialog({ open, onClose, config, form, set, onCreate, canSubmit }) {
  const { triggerEvent } = useMascotEvents();
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));
  const [voiceOpen, setVoiceOpen] = useState(false);
  const showVoice = voiceOpen || !!form.voiceText.trim();

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      fullWidth
      maxWidth="md"
      scroll="paper"
      sx={{ "& .MuiBackdrop-root": { backdropFilter: "blur(6px)", backgroundColor: "rgba(10,8,20,0.6)" } }}
      PaperProps={{ sx: { borderRadius: fullScreen ? 0 : 4 } }}
    >
      <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <Box sx={{ flex: 1 }}>
          Shape your drop
          <Typography variant="body2" color="text.secondary">
            All optional. The defaults already work.
          </Typography>
        </Box>
        <IconButton aria-label="Close" onClick={onClose}>
          <X size={20} />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ display: "grid", gap: 4, py: 3 }}>
        <Section label="STORY" title="What's the story?">
          <StoryPicker
            stories={config.stories}
            value={form.story}
            onChange={(s) => {
              set({ story: s.id });
              triggerEvent(MASCOT_EVENTS.STORY_CREATED, `Story chosen: ${s.label}`);
            }}
          />
        </Section>

        <Box sx={{ display: "grid", gap: 4, gridTemplateColumns: { xs: "1fr", md: "minmax(0, 5fr) minmax(0, 7fr)" } }}>
          <Section label="PLATFORM" title="Where will it go?">
            <PlatformPicker platforms={config.platforms} value={form.platform} onChange={(p) => set({ platform: p })} />
          </Section>
          <Section
            label="LANGUAGES"
            title="Which languages?"
            hint={`${form.languages.length}/${MAX_LANGUAGES} picked. English first, translated in the editor.`}
          >
            <LanguagePicker languages={config.languages} value={form.languages} onChange={(l) => set({ languages: l })} />
          </Section>
        </Box>

        <Section label="YOUR VOICE" title="Add what the commits can't say" hint="Optional">
          {showVoice ? (
            <Paper sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
              <VoiceRecorder onTranscript={(t) => set({ voiceText: t })} />
              <TextField
                fullWidth
                multiline
                minRows={2}
                value={form.voiceText}
                onChange={(e) => set({ voiceText: e.target.value })}
                placeholder="Why you built it, what was hard, what you learned…"
                sx={{ mt: 2 }}
                inputProps={{ maxLength: 1000, "aria-label": "Your own words" }}
              />
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: "flex", alignItems: "center", gap: 0.75 }}>
                <Mic size={13} /> Claims that come only from here are marked “Your word”, so readers know what's checked and what isn't.
              </Typography>
            </Paper>
          ) : (
            <Button
              variant="outlined"
              startIcon={<Mic size={16} />}
              onClick={() => setVoiceOpen(true)}
              sx={{ borderStyle: "dashed", borderRadius: 3, py: 1.25, px: 2.5 }}
            >
              Add a voice note or a few words
            </Button>
          )}
        </Section>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Typography variant="body2" color="text.secondary" noWrap sx={{ flex: 1, display: { xs: "none", sm: "block" } }}>
          {summaryLabels(config, form).join(" · ")}
        </Typography>
        <Button onClick={onClose}>Done</Button>
        <Button
          variant="contained"
          disabled={!canSubmit}
          endIcon={<ArrowRight size={16} />}
          onClick={() => {
            onClose();
            onCreate();
          }}
          sx={{ background: canSubmit ? `linear-gradient(90deg, ${palette.purple}, ${palette.pink})` : undefined, color: "#fff" }}
        >
          Create Drop
        </Button>
      </DialogActions>
    </Dialog>
  );
}
