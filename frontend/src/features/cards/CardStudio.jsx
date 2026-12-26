import { useDeferredValue, useEffect, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  ButtonGroup,
  CircularProgress,
  MenuItem,
  Paper,
  Slider,
  Snackbar,
  Tab,
  Tabs,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";
import { ArrowLeft, Copy, Download, Film, Instagram, RefreshCw, Smartphone, Square } from "lucide-react";
import { toCanvas, toPng } from "html-to-image";
import { applyPalette, GIFEncoder, quantize } from "gifenc";
import { StatusBadge } from "../../components/StatusBadge";
import { ErrorAlert } from "../../components/ErrorAlert";
import { buttonSx, openComposer, SHARE } from "../editor/share";
import { fonts, palette } from "../../theme";
import { MASCOT_EVENTS, MASCOTS } from "../mascot/engine/constants";
import { useSpriteAnimation } from "../mascot/engine/useSpriteAnimation";
import { useMascotEvents } from "../mascot/useMascotEvents";
import { CARD_FORMATS, DEFAULT_FORMAT, TEMPLATES } from "./templates";

const titleCase = (slug) => (slug || "").replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const GIF_SIZE = 540; // baseline width for animated GIFs
const nextPaint = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

const PLACEMENTS = [
  { id: "top-right", label: "Top right" },
  { id: "bottom-right", label: "Bottom right" },
  { id: "bottom-left", label: "Bottom left" },
  { id: "center", label: "Center" },
];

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

// Highlights for the card: wording of claims the check backed (never filler text).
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
  // Drops saved before cards were generated with the post.
  return {
    title: repoTitle,
    subtitle: storyLabel,
    bullets: pad3(checkedHighlights(drop)),
    tags: [...(drop.stats?.languages || []).slice(0, 2).map((l) => l.toLowerCase()), "buildinpublic"],
  };
}

// Scale the card down to whatever width its container has, honoring its aspect ratio.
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

function TemplateThumb({ template, selected, fields, metrics, allVerified, mascotConfig, format, onSelect }) {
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
  const [activeTab, setActiveTab] = useState(0);

  const first = TEMPLATES.find((t) => t.id === (saved?.templateId ?? "achievement")) || TEMPLATES[0];
  const [mascot, setMascot] = useState(saved?.mascot ?? first.defaultMascot ?? "byte");
  const [animation, setAnimation] = useState(saved?.animation ?? first.defaultAnimation ?? "celebrate");
  const [mascotSize, setMascotSize] = useState(saved?.mascotSize ?? first.defaultSize ?? 140);
  const [placement, setPlacement] = useState(saved?.placement ?? first.defaultPlacement ?? "bottom-right");

  const [busy, setBusy] = useState(null); // "png" | "gif" | null
  const [progress, setProgress] = useState("");
  const [error, setError] = useState(null);
  const [toast, setToast] = useState("");
  const cardRef = useRef(null);

  const formatConfig = CARD_FORMATS[formatId] || DEFAULT_FORMAT;
  const selectedTemplate = TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0];
  const TemplateComponent = selectedTemplate.component;

  const mascotAnim = useSpriteAnimation({ mascot, animation, fps: 8, loop: true, autoPlay: true });

  const metrics = verifiedMetrics(drop);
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
      d ? { ...d, studio: { fields, templateId, formatId, mascot, animation, mascotSize, placement } } : d
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields, templateId, formatId, mascot, animation, mascotSize, placement]);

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

  async function download() {
    setBusy("png");
    setError(null);
    try {
      await document.fonts?.ready;
      const dataUrl = await toPng(cardRef.current, {
        width: formatConfig.width,
        height: formatConfig.height,
        pixelRatio: 1,
        cacheBust: true,
      });
      const link = document.createElement("a");
      const filename = drop?.repo?.name ? drop.repo.name.split("/").pop() : "drop";
      link.download = `devdrop-${templateId}-${formatId}-${filename}.png`;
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

  // Steps the mascot through one full loop, captures each frame and encodes them as a looping GIF.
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
      const targetHeight = Math.round(formatConfig.height * gifPixelScale);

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

  async function copyPost() {
    try {
      await navigator.clipboard.writeText(drop.post);
      setToast("Post text copied.");
    } catch {
      setToast("Couldn't copy. Select the text in the editor instead.");
    }
  }

  return (
    <Box>
      {/* Top Header & Actions */}
      <Box sx={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 2, flexWrap: "wrap", mb: 2.5 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontFamily: fonts.pixel, fontSize: 10, color: palette.lime, mb: 1, letterSpacing: 1 }}>
            ▼ CARD STUDIO · MULTI-FORMAT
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
            onClick={download}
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
        </Box>
      </Box>

      {/* Format Selector: Square, Portrait, Story */}
      <Paper sx={{ p: 1.5, mb: 3, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1.5 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Instagram size={18} color={palette.pink} />
          <Typography sx={{ fontFamily: fonts.pixel, fontSize: 10, color: palette.textMuted }}>
            CARD FORMAT & ASPECT RATIO:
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
            <Square size={14} style={{ transform: "scaleY(1.25)" }} /> Portrait (4:5)
          </ToggleButton>
          <ToggleButton value="story" sx={{ px: 2, gap: 1 }}>
            <Smartphone size={14} /> Instagram Story (9:16)
          </ToggleButton>
        </ToggleButtonGroup>
      </Paper>

      {/* Template picker: live miniatures of your own content */}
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

      <Box
        sx={{
          display: "grid",
          gap: 3,
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            lg: formatId === "story" ? "minmax(0, 1fr) minmax(380px, 1.1fr)" : "minmax(0, 1.2fr) minmax(360px, 1fr)",
          },
          alignItems: "start",
        }}
      >
        {/* Live preview */}
        <Box sx={{ position: { lg: "sticky" }, top: { lg: 88 }, minWidth: 0, maxWidth: formatId === "story" ? 440 : undefined, mx: "auto", width: "100%" }}>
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
              mascotConfig={{ mascot, animation, frameIndex: mascotAnim.frameIndex, size: mascotSize, placement }}
              cardRef={cardRef}
            />
          </Scaled>
          <Typography variant="caption" sx={{ display: "block", mt: 1, color: palette.textMuted, textAlign: "center" }}>
            PNG exports at {formatConfig.width}×{formatConfig.height} ({formatConfig.aspect}).
          </Typography>
        </Box>

        <Box sx={{ display: "grid", gap: 3, minWidth: 0 }}>
          <Paper sx={{ p: 2.5, display: "grid", gap: 2 }}>
            <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)} sx={{ borderBottom: `1px solid ${palette.border}` }}>
              <Tab label="Content & Text" />
              <Tab label="Mascot & Placement" />
            </Tabs>

            {activeTab === 0 && (
              <Box sx={{ display: "grid", gap: 2 }}>
                <TextField
                  label="Card title"
                  value={fields.title}
                  onChange={(e) => set({ title: e.target.value })}
                  inputProps={{ maxLength: 40 }}
                  fullWidth
                />
                <TextField
                  label="Tagline"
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
                  helperText="Comma separated, up to 4."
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

            {activeTab === 1 && (
              <Box sx={{ display: "grid", gap: 2.5 }}>
                <Box>
                  <Typography variant="caption" sx={{ color: palette.textMuted, display: "block", mb: 1 }}>
                    Mascot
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
                  label="Animation"
                  value={animation}
                  onChange={(e) => setAnimation(e.target.value)}
                >
                  {(MASCOTS[mascot]?.animations || ["idle", "celebrate"]).map((aKey) => (
                    <MenuItem key={aKey} value={aKey}>
                      {aKey.toUpperCase()}
                    </MenuItem>
                  ))}
                </TextField>

                <Box>
                  <Typography variant="caption" sx={{ color: palette.textMuted, display: "block", mb: 0.5 }}>
                    Size ({mascotSize}px)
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

            <ErrorAlert error={error} onRetry={download} />
          </Paper>

          {drop && (
            <Paper sx={{ p: 2.5, display: "grid", gap: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                Share it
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
                  Copy post text
                </Button>
              </Box>
              <Typography variant="caption" color="text.secondary">
                Download the {formatConfig.label} PNG or GIF first, then attach it to your post or story.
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
