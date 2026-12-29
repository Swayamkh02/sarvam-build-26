import { Box, ButtonBase, Chip, Typography } from "@mui/material";
import { AtSign, Bug, CalendarCheck, Check, Cloud, Flag, Hammer, Lightbulb, Linkedin, MessageCircle, Trophy, Twitter } from "lucide-react";
import { fonts, palette } from "../../theme";

export function Section({ label, title, hint, children }) {
  return (
    <Box>
      <Typography sx={{ fontFamily: fonts.pixel, fontSize: 9, color: palette.purple, mb: 1 }}>{label}</Typography>
      <Box sx={{ display: "flex", alignItems: "baseline", gap: 1.5, flexWrap: "wrap", mb: 1.75 }}>
        <Typography variant="h6" sx={{ fontSize: 18 }}>
          {title}
        </Typography>
        {hint && (
          <Typography variant="body2" color="text.secondary">
            {hint}
          </Typography>
        )}
      </Box>
      {children}
    </Box>
  );
}

const STORY_META = {
  todays_progress: { Icon: CalendarCheck, hint: "What moved forward" },
  feature_built: { Icon: Hammer, hint: "Show off something new" },
  problem_solved: { Icon: Bug, hint: "A bug or blocker, beaten" },
  learned: { Icon: Lightbulb, hint: "A lesson worth sharing" },
  hackathon_update: { Icon: Trophy, hint: "Progress against the clock" },
  milestone: { Icon: Flag, hint: "A number worth celebrating" },
};

export const PLATFORM_META = {
  linkedin: { Icon: Linkedin, name: "LinkedIn", hint: "Long-form with a hook" },
  x: { Icon: Twitter, name: "X", hint: "One punchy post, 280 chars" },
  threads: { Icon: AtSign, name: "Threads", hint: "Casual and conversational" },
  bluesky: { Icon: Cloud, name: "Bluesky", hint: "Dry and specific, 300 chars" },
  reddit: { Icon: MessageCircle, name: "Reddit", hint: "Title and honest write-up" },
};

export const NATIVE_NAMES = {
  "hi-IN": "हिन्दी",
  "bn-IN": "বাংলা",
  "ta-IN": "தமிழ்",
  "te-IN": "తెలుగు",
  "gu-IN": "ગુજરાતી",
  "kn-IN": "ಕನ್ನಡ",
  "ml-IN": "മലയാളം",
  "mr-IN": "मराठी",
  "pa-IN": "ਪੰਜਾਬੀ",
  "od-IN": "ଓଡ଼ିଆ",
};

function Tile({ selected, disabled, onClick, Icon, title, hint }) {
  return (
    <ButtonBase
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onClick}
      sx={{
        width: "100%",
        textAlign: "left",
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        p: 1.75,
        borderRadius: 2.5,
        border: `1px solid ${selected ? palette.purple : palette.border}`,
        bgcolor: selected ? "rgba(152,117,255,0.14)" : "rgba(255,255,255,0.025)",
        transition: "border-color .15s, background-color .15s, transform .15s",
        "&:hover": { borderColor: palette.purple, transform: "translateY(-1px)" },
        "&.Mui-focusVisible": { outline: `2px solid ${palette.purple}`, outlineOffset: 2 },
        "&.Mui-disabled": { opacity: 0.5 },
      }}
    >
      <Box
        sx={{
          width: 36,
          height: 36,
          flex: "none",
          borderRadius: 2,
          display: "grid",
          placeItems: "center",
          bgcolor: selected ? palette.purple : palette.surfaceHigh,
          color: selected ? "#fff" : palette.textMuted,
        }}
      >
        <Icon size={18} />
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography sx={{ fontWeight: 600, fontSize: 14.5 }}>{title}</Typography>
        <Typography variant="caption" color="text.secondary">
          {hint}
        </Typography>
      </Box>
      {selected && <Check size={16} color={palette.lime} />}
    </ButtonBase>
  );
}

export function StoryPicker({ stories, value, onChange, disabled }) {
  return (
    <Box
      role="radiogroup"
      aria-label="Story"
      sx={{ display: "grid", gap: 1.25, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "repeat(3, 1fr)" } }}
    >
      {stories.map((s) => {
        const meta = STORY_META[s.id] ?? { Icon: Flag, hint: "" };
        return (
          <Tile
            key={s.id}
            selected={value === s.id}
            disabled={disabled}
            onClick={() => onChange(s)}
            Icon={meta.Icon}
            title={s.label}
            hint={meta.hint}
          />
        );
      })}
    </Box>
  );
}

export function PlatformPicker({ platforms, value, onChange, disabled }) {
  return (
    <Box role="radiogroup" aria-label="Platform" sx={{ display: "grid", gap: 1.25 }}>
      {platforms.map((p) => {
        const meta = PLATFORM_META[p] ?? { Icon: Flag, name: p, hint: "" };
        return (
          <Tile
            key={p}
            selected={value === p}
            disabled={disabled}
            onClick={() => onChange(p)}
            Icon={meta.Icon}
            title={meta.name}
            hint={meta.hint}
          />
        );
      })}
    </Box>
  );
}

export const MAX_LANGUAGES = 2;

// Translation targets: pick up to MAX_LANGUAGES. English is always the source, so it isn't listed.
export function LanguagePicker({ languages, value, onChange, disabled }) {
  const full = value.length >= MAX_LANGUAGES;
  const toggle = (code) => onChange(value.includes(code) ? value.filter((c) => c !== code) : [...value, code]);
  return (
    <Box role="group" aria-label="Languages" sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
      {languages
        .filter((l) => l.code !== "en-IN")
        .map((l) => {
        const selected = value.includes(l.code);
        const native = NATIVE_NAMES[l.code];
        return (
          <Chip
            key={l.code}
            role="checkbox"
            aria-checked={selected}
            clickable
            icon={selected ? <Check size={14} /> : undefined}
            sx={{ fontSize: 14, height: 38, borderRadius: 5, ...(selected && { boxShadow: "0 0 0 3px rgba(152,117,255,0.28)" }) }}
            disabled={disabled || (full && !selected)}
            onClick={() => toggle(l.code)}
            variant={selected ? "filled" : "outlined"}
            color={selected ? "primary" : "default"}
            label={
              native ? (
                <>
                  <b>{native}</b>
                  <Box component="span" sx={{ opacity: 0.7, ml: 0.75, fontSize: 12 }}>
                    {l.name}
                  </Box>
                </>
              ) : (
                <b>{l.name}</b>
              )
            }
          />
        );
      })}
    </Box>
  );
}
