import { useDeferredValue, useEffect, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  ButtonGroup,
  Chip,
  CircularProgress,
  Divider,
  FormControlLabel,
  Grid,
  MenuItem,
  Paper,
  Slider,
  Snackbar,
  Switch,
  Tab,
  Tabs,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  ArrowLeft,
  Copy,
  Download,
  Film,
  Flame,
  Grid as GridIcon,
  HelpCircle,
  Image,
  Instagram,
  Palette,
  RefreshCw,
  Share2,
  Smartphone,
  Sparkles,
  Square,
  User,
  Zap,
} from "lucide-react";
import { toCanvas, toPng } from "html-to-image";
import { applyPalette, GIFEncoder, quantize } from "gifenc";
import { api } from "../../api/client";
import { StatusBadge } from "../../components/StatusBadge";
import { ErrorAlert } from "../../components/ErrorAlert";
import { buttonSx, openComposer, SHARE } from "../editor/share";
import { fonts, palette } from "../../theme";
import { MASCOT_EVENTS, MASCOTS } from "../mascot/engine/constants";
import { useSpriteAnimation } from "../mascot/engine/useSpriteAnimation";
import { useMascotEvents } from "../mascot/useMascotEvents";
import { CARD_FORMATS, CARD_THEMES, DEFAULT_FORMAT, DEFAULT_THEME, TEMPLATES } from "./templates";

const titleCase = (slug) => (slug || "").replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const GIF_SIZE = 540; // baseline width for animated GIFs
const nextPaint = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

const PLACEMENTS = [
  { id: "top-right", label: "Top right" },
  { id: "bottom-right", label: "Bottom right" },
  { id: "bottom-left", label: "Bottom left" },
  { id: "center", label: "Center" },
];

// Quick picks come from the repo's real numbers, never from made-up ones.
function statPresets(drop) {
  const st = drop?.stats;
  if (!st) return [];
  const list = [
    { name: "commits", value: st.commits, label: "Commits" },
    { name: "prs", value: st.prs, label: "Pull requests" },
    { name: "active_days", value: st.active_days, label: "Active days" },
    { name: "additions", value: st.additions, label: "Lines added" },
    { name: "deletions", value: st.deletions, label: "Lines removed" },
    { name: "files_changed", value: st.files_changed, label: "Files changed" },
  ];
  const presets = list.filter((m) => m.value).map((m) => ({ ...m, value: String(m.value) }));
  if (st.languages?.length) presets.push({ name: "custom", value: st.languages[0], label: "Main language" });
  return presets;
}

function badgePresets(storyLabel) {
  return ["BUILT IN PUBLIC", "DEVLOG", "OPEN SOURCE", storyLabel && storyLabel.toUpperCase()].filter(Boolean);
}

// Only metrics the claim check verified may appear on the card by default.
function defaultVerifiedMetrics(drop) {
  if (!drop || !drop.claims) {
    return [
      { name: "commits", value: "14", label: "Commits Logged" },
      { name: "active_days", value: "5", label: "Day Streak" },
      { name: "prs", value: "3", label: "PRs Merged" },
    ];
  }
  const seen = new Set();
  const metrics = [];
  for (const claim of drop.claims) {
    if (claim.status === "verified" && claim.metric && !seen.has(claim.metric.name)) {
      seen.add(claim.metric.name);
      metrics.push({
        name: claim.metric.name,
        value: String(drop.stats[claim.metric.name] || "0"),
        label: claim.metric.name.replace(/_/g, " ").toUpperCase(),
      });
    }
  }
  return metrics.length > 0
    ? metrics.slice(0, 3)
    : [
        { name: "commits", value: String(drop.stats?.commits ?? 12), label: "Commits Logged" },
        { name: "active_days", value: String(drop.stats?.active_days ?? 7), label: "Day Streak" },
        { name: "files_changed", value: String(drop.stats?.files_changed ?? 8), label: "Files Shipped" },
      ];
}

function checkedHighlights(drop) {
  return (drop?.claims || [])
    .filter((c) => !c.metric && (c.status === "verified" || c.status === "user_stated"))
    .map((c) => c.text)
    .slice(0, 3);
}

const pad3 = (list) => [...list, "", "", ""].slice(0, 3);

function initialFields(drop, storyLabel) {
  if (!drop) {
    return {
      title: "DevDrop Studio",
      subtitle: storyLabel || "Shipping pixel-perfect social drops",
      bullets: [
        "Architected reusable pixel-art mascot animation engine with GSAP",
        "Crafted 5 dedicated social card templates with live preview",
        "Integrated semantic event-driven reactions and PNG export",
      ],
      tags: ["buildinpublic", "react", "pixelart", "sarvam"],
    };
  }
  const repoTitle = titleCase(drop.repo?.name ? drop.repo.name.split("/").pop() : "My Project");
  if (drop.card) {
    return {
      title: drop.card.title || repoTitle,
      subtitle: drop.card.tagline || storyLabel,
      bullets: pad3(drop.card.highlights || []),
      tags: (drop.card.tags || []).slice(0, 4),
    };
  }
  return {
    title: repoTitle,
    subtitle: storyLabel,
    bullets: pad3(checkedHighlights(drop)),
    tags: [...(drop.stats?.languages || []).slice(0, 2).map((l) => l.toLowerCase()), "buildinpublic"],
  };
}

// Generates a ready-to-post, high-converting Instagram caption.
function generateInstagramCaption(fields, metrics, repoName) {
  const title = fields.title || "Latest Project Update";
  const subtitle = fields.subtitle || "Shipped new updates and verified features";
  const bullets = fields.bullets.filter(Boolean).map((b) => `• ${b}`).join("\n");
  const stats = metrics.map((m) => `${m.value} ${m.label}`).join(" · ");
  const tags = fields.tags.map((t) => `#${t}`).join(" ");

  return `🚀 Shipped: ${title}

${subtitle}

${bullets ? `✨ What's inside:\n${bullets}\n\n` : ""}${stats ? `📊 Impact: ${stats}\n\n` : ""}Check out the full breakdown and verified commit log at github.com/${repoName || "project"} 🔗

${tags} #buildinpublic #devtools #coding #webdev #github #indiehackers #sarvam`;
}

function useScale(ref, cardWidth = 1080) {
  const [scale, setScale] = useState(0.3);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) {
        setScale(entry.contentRect.width / cardWidth);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, cardWidth]);
  return scale;
}

function Scaled({ children, formatConfig = DEFAULT_FORMAT, sx }) {
  const ref = useRef(null);
  const scale = useScale(ref, formatConfig.width);
  return (
    <Box
      ref={ref}
      sx={{
        width: "100%",
        aspectRatio: formatConfig.aspectRatio,
        position: "relative",
        overflow: "hidden",
        ...sx,
      }}
    >
      <Box
        sx={{
          position: "absolute",
          top: 0,
          left: 0,
          transformOrigin: "top left",
          transform: `scale(${scale})`,
          width: formatConfig.width,
          height: formatConfig.height,
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

function TemplateThumb({ template, selected, fields, metrics, allVerified, mascotConfig, format, theme, options, onSelect }) {
  const Component = template.component;
  const formatConfig = CARD_FORMATS[format] || DEFAULT_FORMAT;

  return (
    <Tooltip title={template.description} placement="top" arrow>
      <Box
        role="radio"
        aria-checked={selected}
        aria-label={template.name}
        tabIndex={0}
        onClick={onSelect}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect();
          }
        }}
        sx={{
          cursor: "pointer",
          minWidth: 0,
          borderRadius: 2,
          p: 0.75,
          bgcolor: selected ? palette.surfaceHigh : "transparent",
          border: `2px solid ${selected ? palette.purple : "transparent"}`,
          "&:hover": { borderColor: selected ? palette.purple : palette.border },
          "&:focus-visible": { outline: `2px solid ${palette.purple}`, outlineOffset: 2 },
        }}
      >
        <Scaled formatConfig={formatConfig} sx={{ borderRadius: 1, pointerEvents: "none", bgcolor: "#000" }}>
          <Component
            fields={fields}
            metrics={metrics}
            allVerified={allVerified}
            mascotConfig={mascotConfig}
            format={format}
            theme={theme}
            options={options}
            cardRef={undefined}
          />
        </Scaled>
        <Typography
          sx={{
            mt: 0.75,
            textAlign: "center",
            fontSize: 12,
            fontWeight: selected ? 700 : 500,
            color: selected ? palette.text : palette.textMuted,
          }}
        >
          {template.name}
        </Typography>
      </Box>
    </Tooltip>
  );
}

export function CardStudio({ config, drop, setDrop, onBack }) {
  const { emit, triggerEvent } = useMascotEvents();
  const storyLabel = config?.stories?.find((s) => s.id === drop?.story)?.label ?? "";
  const saved = drop?.studio;

  const [fields, setFields] = useState(() => saved?.fields ?? initialFields(drop, storyLabel));
  const [templateId, setTemplateId] = useState(saved?.templateId ?? "achievement");
  const [formatId, setFormatId] = useState(saved?.formatId ?? "square");
  const [themeId, setThemeId] = useState(saved?.themeId ?? "cyber_neon");
  const [activeTab, setActiveTab] = useState(0);

  // Custom metrics list
  const [metrics, setMetrics] = useState(() => saved?.metrics ?? defaultVerifiedMetrics(drop));

  // Additional options: author, speech bubble, custom badge text, background pattern
  const [badgeText, setBadgeText] = useState(saved?.badgeText ?? "");
  const [speechBubbleText, setSpeechBubbleText] = useState(saved?.speechBubbleText ?? "");
  const [author, setAuthor] = useState(() => saved?.author ?? {
    enabled: true,
    handle: drop?.repo?.name ? drop.repo.name.split("/")[0] : "dev",
    name: "",
    avatarUrl: "",
  });
  const [backgroundPattern, setBackgroundPattern] = useState(saved?.backgroundPattern ?? "mesh");
  const [verifiedStamp, setVerifiedStamp] = useState(saved?.verifiedStamp ?? true);

  const first = TEMPLATES.find((t) => t.id === (saved?.templateId ?? "achievement")) || TEMPLATES[0];
  const [mascot, setMascot] = useState(saved?.mascot ?? first.defaultMascot ?? "byte");
  const [animation, setAnimation] = useState(saved?.animation ?? first.defaultAnimation ?? "celebrate");
  const [mascotSize, setMascotSize] = useState(saved?.mascotSize ?? first.defaultSize ?? 140);
  const [placement, setPlacement] = useState(saved?.placement ?? first.defaultPlacement ?? "bottom-right");

  const [aiCaption, setAiCaption] = useState(saved?.aiCaption ?? "");
  const [design, setDesign] = useState(null); // { why, undo } after "Design with AI"

  const [busy, setBusy] = useState(null); // "png" | "gif" | "design" | null
  const [progress, setProgress] = useState("");
  const [error, setError] = useState(null);
  const [toast, setToast] = useState("");
  const cardRef = useRef(null);

  const formatConfig = CARD_FORMATS[formatId] || DEFAULT_FORMAT;
  const selectedTemplate = TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0];
  const TemplateComponent = selectedTemplate.component;

  const mascotAnim = useSpriteAnimation({ mascot, animation, fps: 8, loop: true, autoPlay: true });

  const allVerified = drop?.claims
    ? drop.claims.length > 0 && drop.claims.every((c) => c.status === "verified" || c.status === "user_stated")
    : true;
  const stale = drop ? drop.post !== drop.verifiedText : false;
  const needsReview = !!drop && (stale || !allVerified);
  const issues = (drop?.claims || []).filter((c) => c.status !== "verified" && c.status !== "user_stated");
  const set = (patch) => setFields((f) => ({ ...f, ...patch }));
  const deferredFields = useDeferredValue(fields);

  // Keep the studio state on the drop so Editor -> Card -> Editor loses nothing.
  useEffect(() => {
    if (!setDrop || !drop) return;
    setDrop((d) =>
      d
        ? {
            ...d,
            studio: {
              fields,
              templateId,
              formatId,
              themeId,
              metrics,
              badgeText,
              speechBubbleText,
              author,
              backgroundPattern,
              verifiedStamp,
              mascot,
              animation,
              mascotSize,
              placement,
              aiCaption,
            },
          }
        : d
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    fields,
    templateId,
    formatId,
    themeId,
    metrics,
    badgeText,
    speechBubbleText,
    author,
    backgroundPattern,
    verifiedStamp,
    mascot,
    animation,
    mascotSize,
    placement,
    aiCaption,
  ]);

  function selectTemplate(tpl) {
    setTemplateId(tpl.id);
    setMascot(tpl.defaultMascot || "byte");
    setAnimation(tpl.defaultAnimation || "celebrate");
    if (tpl.defaultSize) setMascotSize(tpl.defaultSize);
    if (tpl.defaultPlacement) setPlacement(tpl.defaultPlacement);
  }

  function refreshHighlights() {
    const list = checkedHighlights(drop);
    if (list.length === 0) {
      setToast("No checked claims to pull from yet.");
      return;
    }
    set({ bullets: pad3(list) });
    setToast("Highlights refreshed from checked claims.");
  }

  function updateMetric(index, patch) {
    setMetrics((prev) => prev.map((m, i) => (i === index ? { ...m, ...patch } : m)));
  }

  function applyPresetMetric(preset) {
    setMetrics((prev) => {
      const copy = [...prev];
      if (copy.length >= 3) {
        copy[copy.length - 1] = { name: preset.name, value: preset.value, label: preset.label };
      } else {
        copy.push({ name: preset.name, value: preset.value, label: preset.label });
      }
      return copy;
    });
  }

  async function download(retina = false) {
    setBusy("png");
    setError(null);
    try {
      await document.fonts?.ready;
      const dataUrl = await toPng(cardRef.current, {
        width: formatConfig.width,
        height: formatConfig.height,
        pixelRatio: retina ? 2 : 1,
        cacheBust: true,
      });
      const link = document.createElement("a");
      const filename = drop?.repo?.name ? drop.repo.name.split("/").pop() : "drop";
      link.download = `devdrop-${templateId}-${formatId}-${filename}${retina ? "@2x" : ""}.png`;
      link.href = dataUrl;
      link.click();
      triggerEvent(MASCOT_EVENTS.MILESTONE_COMPLETED, "Card exported! Byte is doing a backflip!");
    } catch {
      setError(new Error("Couldn't create the image. Try again, or take a screenshot of the preview."));
      emit("concerned", "The export failed.");
    } finally {
      setBusy(null);
    }
  }

  async function downloadGif() {
    setBusy("gif");
    setError(null);
    mascotAnim.pause();
    try {
      await document.fonts?.ready;
      const total = mascotAnim.totalFrames;
      const delay = Math.round(1000 / mascotAnim.fps);
      const gif = GIFEncoder();
      const gifPixelScale = GIF_SIZE / formatConfig.width;

      for (let i = 0; i < total; i += 1) {
        setProgress(`Frame ${i + 1}/${total}`);
        mascotAnim.seek(i);
        await nextPaint();
        const canvas = await toCanvas(cardRef.current, {
          width: formatConfig.width,
          height: formatConfig.height,
          pixelRatio: gifPixelScale,
          cacheBust: true,
        });
        const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
        const palette256 = quantize(data, 256);
        gif.writeFrame(applyPalette(data, palette256), canvas.width, canvas.height, { palette: palette256, delay });
      }
      gif.finish();
      const url = URL.createObjectURL(new Blob([gif.bytes()], { type: "image/gif" }));
      const link = document.createElement("a");
      const filename = drop?.repo?.name ? drop.repo.name.split("/").pop() : "drop";
      link.download = `devdrop-${templateId}-${formatId}-${filename}.gif`;
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      triggerEvent(MASCOT_EVENTS.MILESTONE_COMPLETED, "Animated card exported!");
    } catch {
      setError(new Error("Couldn't create the GIF. Try again, or download the PNG instead."));
      emit("concerned", "The export failed.");
    } finally {
      mascotAnim.play();
      setProgress("");
      setBusy(null);
    }
  }

  // One AI call picks the look and writes the card text from the checked post.
  async function designWithAI() {
    setBusy("design");
    setError(null);
    emit("thinking", "Art-directing your card from the checked claims…");
    try {
      const d = await api.designCard({
        post: drop.post,
        platform: drop.platform,
        story: drop.story,
        repo_name: drop.repo?.name,
        claims: drop.claims,
        stats: drop.stats,
      });
      const snapshot = { fields, templateId, formatId, themeId, metrics, badgeText, speechBubbleText, mascot, animation, aiCaption };
      const tpl = TEMPLATES.find((t) => t.id === d.template) || TEMPLATES[0];
      selectTemplate(tpl);
      setFormatId(d.format);
      setThemeId(d.theme);
      setMascot(d.mascot);
      setAnimation(d.animation);
      setFields({ title: d.title, subtitle: d.tagline, bullets: pad3(d.bullets), tags: d.tags });
      if (d.metrics.length > 0) setMetrics(d.metrics);
      setBadgeText(d.badge);
      setSpeechBubbleText(d.speech_bubble);
      setAiCaption(d.caption);
      setDesign({ why: d.why, undo: snapshot });
      emit("happy", "Card designed. Tweak anything you like.");
    } catch (e) {
      setError(e);
    } finally {
      setBusy(null);
    }
  }

  function undoDesign() {
    const u = design.undo;
    setFields(u.fields);
    setTemplateId(u.templateId);
    setFormatId(u.formatId);
    setThemeId(u.themeId);
    setMetrics(u.metrics);
    setBadgeText(u.badgeText);
    setSpeechBubbleText(u.speechBubbleText);
    setMascot(u.mascot);
    setAnimation(u.animation);
    setAiCaption(u.aiCaption);
    setDesign(null);
  }

  async function copyInstagramCaption() {
    const caption = aiCaption || generateInstagramCaption(fields, metrics, drop?.repo?.name);
    try {
      await navigator.clipboard.writeText(caption);
      setToast("Instagram caption copied! Ready to paste.");
    } catch {
      setToast("Couldn't copy caption automatically.");
    }
  }

  async function copyPost() {
    try {
      await navigator.clipboard.writeText(drop.post);
      setToast("Post text copied.");
    } catch {
      setToast("Couldn't copy. Select the text in the editor instead.");
    }
  }

  const cardOptions = {
    badgeText,
    speechBubbleText,
    author,
    backgroundPattern,
    verifiedStamp,
  };

  return (
    <Box>
      {/* Top Header & Export Actions */}
      <Box sx={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 2, flexWrap: "wrap", mb: 2.5 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontFamily: fonts.pixel, fontSize: 10, color: palette.lime, mb: 1, letterSpacing: 1 }}>
            ▼ CARD STUDIO · PRO SOCIAL ENGINE
          </Typography>
          <Typography variant="h4" sx={{ fontSize: { xs: 22, md: 28 }, fontWeight: 700, overflowWrap: "anywhere" }}>
            {drop?.repo?.name || "Your card"}
          </Typography>
        </Box>
        <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap" }}>
          {onBack && (
            <Button startIcon={<ArrowLeft size={16} />} onClick={onBack}>
              Back to editor
            </Button>
          )}
          <Button
            variant="outlined"
            onClick={downloadGif}
            disabled={!!busy || mascotAnim.totalFrames <= 1}
            startIcon={busy === "gif" ? <CircularProgress size={16} color="inherit" /> : <Film size={18} />}
          >
            {busy === "gif" ? progress || "Rendering…" : "Download GIF"}
          </Button>
          <Button
            variant="contained"
            onClick={() => download(false)}
            disabled={!!busy}
            startIcon={busy === "png" ? <CircularProgress size={16} color="inherit" /> : <Download size={18} />}
            sx={{
              bgcolor: palette.purple,
              color: "#fff",
              boxShadow: "none",
              fontWeight: 700,
              "&:hover": { bgcolor: palette.purple, filter: "brightness(1.12)", boxShadow: "none" },
            }}
          >
            {busy === "png" ? "Rendering…" : `Download PNG (${formatConfig.aspect})`}
          </Button>
          <Button
            variant="outlined"
            onClick={() => download(true)}
            disabled={!!busy}
            title="Export at 2x resolution for ultra-sharp Retina displays"
            sx={{ minWidth: 44, px: 1.5, borderColor: palette.purple, color: palette.purple }}
          >
            2x HD
          </Button>
        </Box>
      </Box>

      {drop && (
        <Paper sx={{ p: 2, mb: 3, display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
          <Box sx={{ flex: "1 1 320px", minWidth: 0 }}>
            <Typography sx={{ fontWeight: 700 }}>
              {design ? "Designed by AI" : "Let the AI art-direct this card"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {design
                ? design.why
                : "It reads your checked post, then picks the template, theme, format and mascot, and writes the headline, highlights, badge and caption."}
            </Typography>
          </Box>
          {design && (
            <Button size="small" color="inherit" onClick={undoDesign} disabled={!!busy}>
              Undo
            </Button>
          )}
          <Button
            variant="contained"
            onClick={designWithAI}
            disabled={!!busy || !drop.post.trim()}
            startIcon={busy === "design" ? <CircularProgress size={16} color="inherit" /> : <Sparkles size={16} />}
            sx={{ bgcolor: palette.purple, color: "#fff", boxShadow: "none", fontWeight: 700, "&:hover": { bgcolor: palette.purple, filter: "brightness(1.12)", boxShadow: "none" } }}
          >
            {busy === "design" ? "Designing…" : design ? "Design again" : "Design with AI"}
          </Button>
        </Paper>
      )}

      {/* Format Selector: Square, Portrait, Story, Landscape */}
      <Paper sx={{ p: 1.5, mb: 3, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1.5 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Instagram size={18} color={palette.pink} />
          <Typography sx={{ fontFamily: fonts.pixel, fontSize: 10, color: palette.textMuted }}>
            FORMAT & SOCIAL ASPECT RATIO:
          </Typography>
        </Box>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={formatId}
          onChange={(_, val) => val && setFormatId(val)}
          aria-label="Card Format Layout"
        >
          <ToggleButton value="square" sx={{ px: 2, gap: 1 }}>
            <Square size={14} /> Square (1:1)
          </ToggleButton>
          <ToggleButton value="portrait" sx={{ px: 2, gap: 1 }}>
            <Square size={14} style={{ transform: "scaleY(1.25)" }} /> IG Portrait (4:5)
          </ToggleButton>
          <ToggleButton value="story" sx={{ px: 2, gap: 1 }}>
            <Smartphone size={14} /> IG Story (9:16)
          </ToggleButton>
          <ToggleButton value="landscape" sx={{ px: 2, gap: 1 }}>
            <Square size={14} style={{ transform: "scaleX(1.4)" }} /> Banner / X (16:9)
          </ToggleButton>
        </ToggleButtonGroup>
      </Paper>

      {/* Template picker: live miniatures */}
      <Box
        role="radiogroup"
        aria-label="Card template"
        sx={{
          display: "grid",
          gap: 1.25,
          mb: 3,
          gridTemplateColumns: {
            xs: "repeat(2, minmax(0, 1fr))",
            sm: "repeat(3, minmax(0, 1fr))",
            md: "repeat(5, minmax(0, 1fr))",
          },
        }}
      >
        {TEMPLATES.map((tpl) => {
          const selected = tpl.id === templateId;
          return (
            <TemplateThumb
              key={tpl.id}
              template={tpl}
              selected={selected}
              fields={deferredFields}
              metrics={metrics}
              allVerified={allVerified}
              format={formatId}
              theme={themeId}
              options={cardOptions}
              mascotConfig={
                selected
                  ? { mascot, animation, frameIndex: mascotAnim.frameIndex, size: mascotSize, placement }
                  : {
                      mascot: tpl.defaultMascot,
                      animation: tpl.defaultAnimation,
                      frameIndex: 0,
                      size: tpl.defaultSize,
                      placement: tpl.defaultPlacement,
                    }
              }
              onSelect={() => selectTemplate(tpl)}
            />
          );
        })}
      </Box>

      {/* Workspace: Preview & Controls Grid */}
      <Box
        sx={{
          display: "grid",
          gap: 3,
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            lg: formatId === "story" ? "minmax(0, 1fr) minmax(420px, 1.2fr)" : "minmax(0, 1.2fr) minmax(380px, 1fr)",
          },
          alignItems: "start",
        }}
      >
        {/* Live preview */}
        <Box
          sx={{
            position: { lg: "sticky" },
            top: { lg: 88 },
            minWidth: 0,
            maxWidth: formatId === "story" ? 440 : undefined,
            mx: "auto",
            width: "100%",
          }}
        >
          <Scaled
            formatConfig={formatConfig}
            sx={{
              borderRadius: 3,
              border: `2px solid ${palette.border}`,
              bgcolor: "#000",
              boxShadow: "0 16px 40px rgba(0,0,0,0.5)",
            }}
          >
            <TemplateComponent
              fields={fields}
              metrics={metrics}
              allVerified={allVerified}
              format={formatId}
              theme={themeId}
              options={cardOptions}
              mascotConfig={{ mascot, animation, frameIndex: mascotAnim.frameIndex, size: mascotSize, placement }}
              cardRef={cardRef}
            />
          </Scaled>
          <Typography variant="caption" sx={{ display: "block", mt: 1, color: palette.textMuted, textAlign: "center" }}>
            PNG exports at {formatConfig.width}×{formatConfig.height} ({formatConfig.aspect}).
          </Typography>

          {/* Quick Instagram helper card under preview */}
          <Paper sx={{ mt: 2, p: 2, bgcolor: palette.surfaceHigh, border: `1px solid ${palette.border}` }}>
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Instagram size={16} color={palette.pink} />
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  Instagram Caption Helper
                </Typography>
              </Box>
              <Button
                size="small"
                variant="contained"
                startIcon={<Copy size={14} />}
                onClick={copyInstagramCaption}
                sx={{
                  bgcolor: palette.pink,
                  color: "#fff",
                  fontSize: 12,
                  "&:hover": { bgcolor: palette.pink, filter: "brightness(1.1)" },
                }}
              >
                Copy Caption
              </Button>
            </Box>
            <Typography variant="caption" sx={{ color: palette.textMuted, display: "block" }}>
              Formatted with emojis, highlights, metrics, and hashtags ready to paste into your Instagram post.
            </Typography>
          </Paper>
        </Box>

        {/* Tabbed Customization Panel */}
        <Box sx={{ display: "grid", gap: 3, minWidth: 0 }}>
          <Paper sx={{ p: 2.5, display: "grid", gap: 2 }}>
            <Tabs
              value={activeTab}
              onChange={(_, v) => setActiveTab(v)}
              variant="scrollable"
              scrollButtons="auto"
              sx={{ borderBottom: `1px solid ${palette.border}` }}
            >
              <Tab label="Content & Text" />
              <Tab label="Metrics & Stats" />
              <Tab label="Mascot & Speech" />
              <Tab label="Styling & Themes" />
            </Tabs>

            {/* TAB 0: Content & Text */}
            {activeTab === 0 && (
              <Box sx={{ display: "grid", gap: 2 }}>
                <TextField
                  label="Card Title"
                  value={fields.title}
                  onChange={(e) => set({ title: e.target.value })}
                  inputProps={{ maxLength: 40 }}
                  fullWidth
                />
                <TextField
                  label="Subtitle / Tagline"
                  value={fields.subtitle}
                  onChange={(e) => set({ subtitle: e.target.value })}
                  inputProps={{ maxLength: 70 }}
                  fullWidth
                />

                <Box>
                  <Typography variant="caption" sx={{ color: palette.textMuted, display: "block", mb: 0.5 }}>
                    Badge Headline Text (Optional Custom Banner)
                  </Typography>
                  <TextField
                    placeholder="e.g. ACHIEVEMENT UNLOCKED // PRO SHIPPER"
                    value={badgeText}
                    onChange={(e) => setBadgeText(e.target.value)}
                    fullWidth
                    size="small"
                  />
                  <Box sx={{ display: "flex", gap: 0.75, flexWrap: "wrap", mt: 1 }}>
                    {badgePresets(storyLabel).map((b) => (
                      <Chip
                        key={b}
                        label={b}
                        size="small"
                        clickable
                        onClick={() => setBadgeText(b)}
                        sx={{ fontSize: 10, fontFamily: fonts.mono }}
                      />
                    ))}
                  </Box>
                </Box>

                <Divider sx={{ my: 0.5 }} />

                {fields.bullets.map((bullet, i) => (
                  <TextField
                    key={i}
                    label={`Highlight ${i + 1}`}
                    value={bullet}
                    onChange={(e) => set({ bullets: fields.bullets.map((b, j) => (j === i ? e.target.value : b)) })}
                    inputProps={{ maxLength: 90 }}
                    multiline
                    minRows={1}
                  />
                ))}

                <TextField
                  label="Tags"
                  value={fields.tags.join(", ")}
                  onChange={(e) =>
                    set({
                      tags: e.target.value
                        .split(",")
                        .map((t) => t.trim().replace(/^#/, ""))
                        .filter(Boolean)
                        .slice(0, 4),
                    })
                  }
                  helperText="Comma separated, up to 4 tags."
                  fullWidth
                />

                {drop && (
                  <Button
                    onClick={refreshHighlights}
                    startIcon={<RefreshCw size={16} />}
                    sx={{ justifySelf: "start" }}
                  >
                    Refresh highlights from checked claims
                  </Button>
                )}
              </Box>
            )}

            {/* TAB 1: Metrics & Stats Customizer */}
            {activeTab === 1 && (
              <Box sx={{ display: "grid", gap: 2 }}>
                <Typography variant="body2" sx={{ color: palette.textMuted }}>
                  Customize the stat boxes displayed on the card. Make your milestone numbers pop!
                </Typography>

                {metrics.map((m, idx) => (
                  <Box
                    key={idx}
                    sx={{
                      p: 1.5,
                      borderRadius: 1.5,
                      bgcolor: palette.surfaceHigh,
                      display: "grid",
                      gridTemplateColumns: "1fr 1.5fr",
                      gap: 1.5,
                    }}
                  >
                    <TextField
                      label={`Stat #${idx + 1} Number`}
                      value={m.value}
                      size="small"
                      onChange={(e) => updateMetric(idx, { value: e.target.value })}
                      placeholder="e.g. 14, 1.2k ⭐"
                    />
                    <TextField
                      label="Label"
                      value={m.label || m.name}
                      size="small"
                      onChange={(e) => updateMetric(idx, { label: e.target.value })}
                      placeholder="e.g. Commits Logged"
                    />
                  </Box>
                ))}

                <Box sx={{ mt: 1 }}>
                  <Typography variant="caption" sx={{ color: palette.textMuted, display: "block", mb: 1 }}>
                    Quick picks from your repo's real numbers:
                  </Typography>
                  <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                    {statPresets(drop).map((p) => (
                      <Chip
                        key={p.label}
                        label={`${p.value} ${p.label}`}
                        size="small"
                        clickable
                        onClick={() => applyPresetMetric(p)}
                        sx={{ bgcolor: palette.surfaceHigh }}
                      />
                    ))}
                  </Box>
                </Box>
              </Box>
            )}

            {/* TAB 2: Mascot & Speech Customizer */}
            {activeTab === 2 && (
              <Box sx={{ display: "grid", gap: 2.5 }}>
                <Box>
                  <Typography variant="caption" sx={{ color: palette.textMuted, display: "block", mb: 1 }}>
                    Mascot Character
                  </Typography>
                  <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
                    {Object.values(MASCOTS).map((m) => (
                      <Button
                        key={m.id}
                        variant={mascot === m.id ? "contained" : "outlined"}
                        onClick={() => {
                          setMascot(m.id);
                          setAnimation(m.defaultAnimation || "idle");
                        }}
                        sx={{
                          justifyContent: "flex-start",
                          bgcolor: mascot === m.id ? m.color : undefined,
                          borderColor: m.color,
                          color: mascot === m.id ? "#fff" : m.color,
                        }}
                      >
                        {m.name}
                      </Button>
                    ))}
                  </Box>
                </Box>

                <TextField
                  select
                  fullWidth
                  label="Animation Sequence"
                  value={animation}
                  onChange={(e) => setAnimation(e.target.value)}
                >
                  {(MASCOTS[mascot]?.animations || ["idle", "celebrate"]).map((aKey) => (
                    <MenuItem key={aKey} value={aKey}>
                      {aKey.toUpperCase()}
                    </MenuItem>
                  ))}
                </TextField>

                <TextField
                  label="Mascot Speech Bubble Text"
                  value={speechBubbleText}
                  onChange={(e) => setSpeechBubbleText(e.target.value)}
                  placeholder="e.g. Zero bugs merged, pure vibes! 🚀"
                  helperText="Custom speech text for the mascot on templates like Mascot Drop and Tech Bento."
                  fullWidth
                />

                <Box>
                  <Typography variant="caption" sx={{ color: palette.textMuted, display: "block", mb: 0.5 }}>
                    Mascot Size ({mascotSize}px)
                  </Typography>
                  <Slider
                    value={mascotSize}
                    min={80}
                    max={240}
                    step={10}
                    onChange={(_, val) => setMascotSize(val)}
                    valueLabelDisplay="auto"
                  />
                </Box>

                <Box>
                  <Typography variant="caption" sx={{ color: palette.textMuted, display: "block", mb: 1 }}>
                    Placement
                  </Typography>
                  <ButtonGroup fullWidth size="small" variant="outlined">
                    {PLACEMENTS.map((p) => (
                      <Button
                        key={p.id}
                        variant={placement === p.id ? "contained" : "outlined"}
                        onClick={() => setPlacement(p.id)}
                      >
                        {p.label}
                      </Button>
                    ))}
                  </ButtonGroup>
                </Box>
              </Box>
            )}

            {/* TAB 3: Styling, Themes & Branding */}
            {activeTab === 3 && (
              <Box sx={{ display: "grid", gap: 2.5 }}>
                <Box>
                  <Typography variant="caption" sx={{ color: palette.textMuted, display: "block", mb: 1 }}>
                    Color Palette & Theme Preset
                  </Typography>
                  <Grid container spacing={1.5}>
                    {Object.values(CARD_THEMES).map((th) => {
                      const isCur = themeId === th.id;
                      return (
                        <Grid item xs={6} key={th.id}>
                          <Paper
                            onClick={() => setThemeId(th.id)}
                            sx={{
                              p: 1.5,
                              cursor: "pointer",
                              border: `2px solid ${isCur ? palette.purple : palette.border}`,
                              bgcolor: isCur ? palette.surfaceHigh : palette.bg,
                              display: "flex",
                              alignItems: "center",
                              gap: 1.5,
                              "&:hover": { borderColor: palette.purple },
                            }}
                          >
                            <Box sx={{ width: 20, height: 20, borderRadius: "50%", background: th.swatch, flex: "none" }} />
                            <Box sx={{ minWidth: 0 }}>
                              <Typography variant="subtitle2" sx={{ fontSize: 13, fontWeight: 700 }}>
                                {th.name}
                              </Typography>
                            </Box>
                          </Paper>
                        </Grid>
                      );
                    })}
                  </Grid>
                </Box>

                <Divider />

                <Box>
                  <Typography variant="caption" sx={{ color: palette.textMuted, display: "block", mb: 1 }}>
                    Author / Creator Branding
                  </Typography>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={author.enabled}
                        onChange={(e) => setAuthor((prev) => ({ ...prev, enabled: e.target.checked }))}
                      />
                    }
                    label={<Typography variant="body2">Show Author Handle / Avatar</Typography>}
                  />
                  {author.enabled && (
                    <TextField
                      label="Social Handle (@username)"
                      value={author.handle}
                      onChange={(e) => setAuthor((prev) => ({ ...prev, handle: e.target.value }))}
                      placeholder="@swayam"
                      size="small"
                      fullWidth
                      sx={{ mt: 1 }}
                    />
                  )}
                </Box>

                <Box>
                  <Typography variant="caption" sx={{ color: palette.textMuted, display: "block", mb: 1 }}>
                    Background Pattern
                  </Typography>
                  <ButtonGroup fullWidth size="small" variant="outlined">
                    {[
                      { id: "mesh", label: "Mesh Glow" },
                      { id: "grid", label: "Cyber Grid" },
                      { id: "dots", label: "Dot Matrix" },
                      { id: "none", label: "Solid" },
                    ].map((pat) => (
                      <Button
                        key={pat.id}
                        variant={backgroundPattern === pat.id ? "contained" : "outlined"}
                        onClick={() => setBackgroundPattern(pat.id)}
                      >
                        {pat.label}
                      </Button>
                    ))}
                  </ButtonGroup>
                </Box>

                <FormControlLabel
                  control={
                    <Switch
                      checked={verifiedStamp}
                      onChange={(e) => setVerifiedStamp(e.target.checked)}
                    />
                  }
                  label={<Typography variant="body2">Show "Verified on Git" Stamp</Typography>}
                />
              </Box>
            )}

            <ErrorAlert error={error} onRetry={download} />
          </Paper>

          {/* Social Composer & Post Sync */}
          {drop && (
            <Paper sx={{ p: 2.5, display: "grid", gap: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                Share & Publish
              </Typography>
              {needsReview && (
                <Alert severity="warning" variant="outlined" sx={{ alignItems: "flex-start" }}>
                  <Typography sx={{ fontSize: 14, mb: issues.length ? 1 : 0 }}>
                    {stale
                      ? "You changed the post after the last claim check, so the result may be out of date."
                      : `${issues.length} claim${issues.length > 1 ? "s" : ""} in your post ${
                          issues.length > 1 ? "don't" : "doesn't"
                        } fully match your commits or PRs. A reader who checks could call it out.`}
                  </Typography>
                  {!stale &&
                    issues.map((c) => (
                      <Box key={c.id} sx={{ mt: 0.75 }}>
                        <Typography sx={{ fontSize: 13.5, mb: 0.5 }}>{c.text}</Typography>
                        <StatusBadge status={c.status} />
                      </Box>
                    ))}
                </Alert>
              )}
              <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", alignItems: "center" }}>
                {needsReview ? (
                  <>
                    <Button variant="contained" onClick={onBack}>
                      Review claims in the editor
                    </Button>
                    <Typography variant="body2" sx={{ color: palette.textMuted }}>
                      Post anyway:
                    </Typography>
                    {Object.keys(SHARE).map((p) => (
                      <Button key={p} color="inherit" onClick={() => openComposer(p, drop.post)} sx={{ color: palette.textMuted }}>
                        {SHARE[p].name}
                      </Button>
                    ))}
                  </>
                ) : (
                  Object.keys(SHARE).map((p) => (
                    <Button key={p} variant="contained" onClick={() => openComposer(p, drop.post)} sx={buttonSx(p)}>
                      {SHARE[p].label}
                    </Button>
                  ))
                )}
                <Button startIcon={<Copy size={16} />} onClick={copyPost}>
                  Copy Post Text
                </Button>
              </Box>
              <Typography variant="caption" color="text.secondary">
                Download the {formatConfig.label} PNG or GIF first, then attach it to your post or Instagram story.
              </Typography>
            </Paper>
          )}
        </Box>
      </Box>

      <Snackbar
        open={!!toast}
        autoHideDuration={3000}
        onClose={() => setToast("")}
        message={toast}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      />
    </Box>
  );
}
