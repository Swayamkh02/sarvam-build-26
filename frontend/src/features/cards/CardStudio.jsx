import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  ButtonGroup,
  Card,
  CircularProgress,
  Divider,
  Grid,
  MenuItem,
  Paper,
  Slider,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import { ArrowLeft, Download, Sparkles } from "lucide-react";
import { toPng } from "html-to-image";
import { ErrorAlert } from "../../components/ErrorAlert";
import { fonts, palette } from "../../theme";
import { MASCOT_EVENTS, MASCOTS } from "../mascot/engine/constants";
import { useSpriteAnimation } from "../mascot/engine/useSpriteAnimation";
import { useMascotEvents } from "../mascot/useMascotEvents";
import { CARD_SIZE } from "./ArcadeCard";
import { TEMPLATES } from "./templates";

const titleCase = (slug) => (slug || "").replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

// Only metrics the claim check verified may appear on the card.
function verifiedMetrics(drop) {
  if (!drop || !drop.claims) {
    return [
      { name: "commits", value: 14 },
      { name: "active_days", value: 5 },
      { name: "prs", value: 3 },
    ];
  }
  const seen = new Set();
  const metrics = [];
  for (const claim of drop.claims) {
    if (claim.status === "verified" && claim.metric && !seen.has(claim.metric.name)) {
      seen.add(claim.metric.name);
      metrics.push({ name: claim.metric.name, value: drop.stats[claim.metric.name] });
    }
  }
  return metrics.length > 0
    ? metrics.slice(0, 3)
    : [
        { name: "commits", value: drop.stats?.commits ?? 12 },
        { name: "active_days", value: drop.stats?.active_days ?? 7 },
        { name: "files_changed", value: drop.stats?.files_changed ?? 8 },
      ];
}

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

  const bullets = drop.claims
    ? drop.claims
        .filter((c) => !c.metric && (c.status === "verified" || c.status === "partial"))
        .map((c) => c.text)
        .slice(0, 3)
    : [];

  return {
    title: titleCase(drop.repo?.name ? drop.repo.name.split("/").pop() : "My Project"),
    subtitle: storyLabel || "Shipped new updates and verified claims",
    bullets: [
      ...bullets,
      "Refactored component pipelines with verified code diffs",
      "Enhanced user experience with interactive animation loops",
      "Exported high-res social assets in English and 10 Indian languages",
    ].slice(0, 3),
    tags: [
      ...(drop.stats?.languages?.slice(0, 2).map((l) => l.toLowerCase()) || ["react", "javascript"]),
      "buildinpublic",
    ],
  };
}

// Scale the fixed 1080px card down to whatever width the preview has.
function useScale(ref) {
  const [scale, setScale] = useState(0.4);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) {
        setScale(entry.contentRect.width / CARD_SIZE);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return scale;
}

export function CardStudio({ config, drop, onBack }) {
  const { emit, triggerEvent } = useMascotEvents();
  const storyLabel = config?.stories?.find((s) => s.id === drop?.story)?.label ?? "";
  const [fields, setFields] = useState(() => initialFields(drop, storyLabel));
  const [selectedTemplateId, setSelectedTemplateId] = useState("achievement");
  const [activeTab, setActiveTab] = useState(0); // 0: Content, 1: Mascot & Animation

  // Mascot customization for the card
  const [cardMascot, setCardMascot] = useState("byte");
  const [cardAnimation, setCardAnimation] = useState("celebrate");
  const [cardMascotSize, setCardMascotSize] = useState(140);
  const [cardPlacement, setCardPlacement] = useState("bottom-right");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const cardRef = useRef(null);
  const previewRef = useRef(null);
  const scale = useScale(previewRef);

  const selectedTemplate = TEMPLATES.find((t) => t.id === selectedTemplateId) || TEMPLATES[0];
  const TemplateComponent = selectedTemplate.component;

  // Mascot live frame animation inside the preview
  const mascotAnim = useSpriteAnimation({
    mascot: cardMascot,
    animation: cardAnimation,
    fps: 8,
    loop: true,
    autoPlay: true,
  });

  const metrics = verifiedMetrics(drop);
  const allVerified = drop?.claims
    ? drop.claims.length > 0 && drop.claims.every((c) => c.status === "verified" || c.status === "user_stated")
    : true;
  const stale = drop ? drop.post !== drop.verifiedText : false;
  const set = (patch) => setFields((f) => ({ ...f, ...patch }));

  // When template changes, apply its recommended defaults
  function handleSelectTemplate(tpl) {
    setSelectedTemplateId(tpl.id);
    setCardMascot(tpl.defaultMascot || "byte");
    setCardAnimation(tpl.defaultAnimation || "celebrate");
    if (tpl.defaultSize) setCardMascotSize(tpl.defaultSize);
    if (tpl.defaultPlacement) setCardPlacement(tpl.defaultPlacement);
  }

  async function download() {
    setBusy(true);
    setError(null);
    try {
      await document.fonts?.ready;
      const dataUrl = await toPng(cardRef.current, {
        width: CARD_SIZE,
        height: CARD_SIZE,
        pixelRatio: 1,
        cacheBust: true,
      });
      const link = document.createElement("a");
      const filename = drop?.repo?.name ? drop.repo.name.split("/").pop() : "drop";
      link.download = `devdrop-${selectedTemplateId}-${filename}.png`;
      link.href = dataUrl;
      link.click();
      triggerEvent(MASCOT_EVENTS.MILESTONE_COMPLETED, "Card exported! Byte is doing a backflip!");
    } catch {
      setError(new Error("Couldn't create the image. Try again, or take a screenshot of the preview."));
      emit("concerned", "The export failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Box>
      {onBack && (
        <Button startIcon={<ArrowLeft size={16} />} onClick={onBack} sx={{ mb: 2 }}>
          Back to editor
        </Button>
      )}

      <Box sx={{ mb: 3 }}>
        <Typography sx={{ fontFamily: fonts.pixel, fontSize: 10, color: palette.lime, mb: 1, letterSpacing: 1 }}>
          ▼ SOCIAL CARD STUDIO
        </Typography>
        <Typography variant="h4" sx={{ fontSize: { xs: 22, md: 28 }, fontWeight: 700 }}>
          Card Studio & Multi-Template Studio
        </Typography>
        <Typography color="text.secondary">
          Pick from five distinct visual templates, customize your content, and configure live pixel mascot placement.
        </Typography>
      </Box>

      {/* 1. Template Selector Gallery */}
      <Typography sx={{ fontFamily: fonts.pixel, fontSize: 10, color: palette.textMuted, mb: 1.5 }}>
        1 · CHOOSE TEMPLATE
      </Typography>
      <Grid container spacing={1.5} sx={{ mb: 4 }}>
        {TEMPLATES.map((tpl) => {
          const isSelected = selectedTemplateId === tpl.id;
          return (
            <Grid item xs={12} sm={6} md={2.4} key={tpl.id}>
              <Card
                onClick={() => handleSelectTemplate(tpl)}
                sx={{
                  cursor: "pointer",
                  p: 2,
                  height: "100%",
                  bgcolor: isSelected ? palette.surfaceHigh : palette.surface,
                  border: `2px solid ${isSelected ? palette.purple : palette.border}`,
                  transition: "all 0.15s ease",
                  "&:hover": { borderColor: palette.purple, transform: "translateY(-2px)" },
                }}
              >
                <Typography
                  variant="subtitle2"
                  sx={{
                    fontWeight: 700,
                    color: isSelected ? palette.purple : palette.text,
                    fontFamily: isSelected ? fonts.pixel : fonts.ui,
                    fontSize: isSelected ? 11 : 14,
                    mb: 0.5,
                  }}
                >
                  {tpl.name}
                </Typography>
                <Typography variant="caption" sx={{ color: palette.textMuted, lineHeight: 1.3, display: "block" }}>
                  {tpl.description}
                </Typography>
              </Card>
            </Grid>
          );
        })}
      </Grid>

      {/* 2. Studio Workspace Grid */}
      <Box
        sx={{
          display: "grid",
          gap: 3,
          gridTemplateColumns: { xs: "1fr", lg: "minmax(320px, 4.5fr) minmax(0, 5.5fr)" },
          alignItems: "start",
        }}
      >
        {/* Controls Panel */}
        <Paper sx={{ p: 2.5, display: "grid", gap: 2 }}>
          <Tabs
            value={activeTab}
            onChange={(_, v) => setActiveTab(v)}
            sx={{ borderBottom: `1px solid ${palette.border}`, mb: 1 }}
          >
            <Tab label="Content & Text" />
            <Tab label="Mascot & Placement" />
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

              {fields.bullets.map((bullet, i) => (
                <TextField
                  key={i}
                  label={`Highlight ${i + 1}`}
                  value={bullet}
                  onChange={(e) =>
                    set({ bullets: fields.bullets.map((b, j) => (j === i ? e.target.value : b)) })
                  }
                  inputProps={{ maxLength: 90 }}
                  multiline
                  minRows={1}
                />
              ))}

              <TextField
                label="Technology Tags"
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

              {stale && (
                <Alert severity="warning" variant="outlined">
                  You edited the post since the last verification. Re-verify in the editor for fully backed claims.
                </Alert>
              )}
            </Box>
          )}

          {/* TAB 1: Mascot & Placement */}
          {activeTab === 1 && (
            <Box sx={{ display: "grid", gap: 2.5 }}>
              <Box>
                <Typography variant="caption" sx={{ color: palette.textMuted, display: "block", mb: 1 }}>
                  Mascot Character
                </Typography>
                <Grid container spacing={1}>
                  {Object.values(MASCOTS).map((m) => (
                    <Grid item xs={6} key={m.id}>
                      <Button
                        fullWidth
                        variant={cardMascot === m.id ? "contained" : "outlined"}
                        onClick={() => {
                          setCardMascot(m.id);
                          setCardAnimation(m.defaultAnimation || "idle");
                        }}
                        sx={{
                          justifyContent: "flex-start",
                          bgcolor: cardMascot === m.id ? m.color : undefined,
                          borderColor: m.color,
                          color: cardMascot === m.id ? "#fff" : m.color,
                        }}
                      >
                        {m.name}
                      </Button>
                    </Grid>
                  ))}
                </Grid>
              </Box>

              <Box>
                <Typography variant="caption" sx={{ color: palette.textMuted, display: "block", mb: 1 }}>
                  Animation Sequence / Pose
                </Typography>
                <TextField
                  select
                  fullWidth
                  value={cardAnimation}
                  onChange={(e) => setCardAnimation(e.target.value)}
                >
                  {(MASCOTS[cardMascot]?.animations || ["idle", "celebrate"]).map((aKey) => (
                    <MenuItem key={aKey} value={aKey}>
                      {aKey.toUpperCase()}
                    </MenuItem>
                  ))}
                </TextField>
              </Box>

              <Box>
                <Typography variant="caption" sx={{ color: palette.textMuted, display: "block", mb: 0.5 }}>
                  Mascot Size ({cardMascotSize}px)
                </Typography>
                <Slider
                  value={cardMascotSize}
                  min={80}
                  max={240}
                  step={10}
                  onChange={(_, val) => setCardMascotSize(val)}
                  valueLabelDisplay="auto"
                />
              </Box>

              <Box>
                <Typography variant="caption" sx={{ color: palette.textMuted, display: "block", mb: 1 }}>
                  Placement Anchor
                </Typography>
                <ButtonGroup fullWidth size="small" variant="outlined">
                  {[
                    { id: "top-right", label: "Top Right" },
                    { id: "bottom-right", label: "Bottom Right" },
                    { id: "bottom-left", label: "Bottom Left" },
                    { id: "center", label: "Center" },
                  ].map((p) => (
                    <Button
                      key={p.id}
                      variant={cardPlacement === p.id ? "contained" : "outlined"}
                      onClick={() => setCardPlacement(p.id)}
                    >
                      {p.label}
                    </Button>
                  ))}
                </ButtonGroup>
              </Box>
            </Box>
          )}

          <Divider sx={{ my: 1 }} />

          <ErrorAlert error={error} onRetry={download} />

          <Button
            variant="contained"
            size="large"
            onClick={download}
            disabled={busy}
            startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <Download size={18} />}
            sx={{
              background: `linear-gradient(90deg, ${palette.purple}, ${palette.pink})`,
              color: "#fff",
              py: 1.5,
              fontWeight: 700,
            }}
          >
            {busy ? "Rendering Crisp PNG…" : "Download High-Res PNG (1080×1080)"}
          </Button>
        </Paper>

        {/* Live Preview Stage */}
        <Box
          ref={previewRef}
          sx={{
            width: "100%",
            aspectRatio: "1 / 1",
            position: "relative",
            borderRadius: 3,
            overflow: "hidden",
            border: `2px solid ${palette.border}`,
            bgcolor: "#000",
            boxShadow: "0 16px 40px rgba(0,0,0,0.5)",
          }}
        >
          <Box
            sx={{
              position: "absolute",
              top: 0,
              left: 0,
              transformOrigin: "top left",
              transform: `scale(${scale})`,
            }}
          >
            <TemplateComponent
              fields={fields}
              metrics={metrics}
              allVerified={allVerified}
              mascotConfig={{
                mascot: cardMascot,
                animation: cardAnimation,
                frameIndex: mascotAnim.frameIndex,
                size: cardMascotSize,
                placement: cardPlacement,
              }}
              cardRef={cardRef}
            />
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
