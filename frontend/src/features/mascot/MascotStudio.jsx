import { useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  ButtonGroup,
  Card,
  CardContent,
  Chip,
  Divider,
  FormControlLabel,
  Grid,
  IconButton,
  Paper,
  Slider,
  Switch,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  Download,
  FastForward,
  Layers,
  Pause,
  Play,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  Zap,
} from "lucide-react";
import { fonts, palette } from "../../theme";
import { ANIMATION_METADATA, MASCOT_EVENTS, MASCOTS } from "./engine/constants";
import { playMascotGsapEffect } from "./engine/gsapTimelines";
import {
  generateFrameSequenceDataUrls,
  generateSpriteSheetDataUrl,
  PixelCanvasRenderer,
} from "./engine/PixelCanvasRenderer";
import { useSpriteAnimation } from "./engine/useSpriteAnimation";
import { useMascotEvents } from "./useMascotEvents";

export function MascotStudio({ onBack }) {
  const { triggerEvent } = useMascotEvents();
  const [selectedMascot, setSelectedMascot] = useState("byte");
  const [selectedAnimation, setSelectedAnimation] = useState("idle");
  const [fps, setFps] = useState(10);
  const [scale, setScale] = useState(128);
  const [loop, setLoop] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [renderMode, setRenderMode] = useState("svg"); // "svg" | "canvas"
  const [activeTab, setActiveTab] = useState(0); // 0: Player & GSAP, 1: Events, 2: Sprite Sheets

  const mascotDef = MASCOTS[selectedMascot] || MASCOTS.byte;
  const availableAnimations = mascotDef.animations;

  // Ensure selected animation exists on the selected mascot
  useEffect(() => {
    if (!availableAnimations.includes(selectedAnimation)) {
      setSelectedAnimation(mascotDef.defaultAnimation || availableAnimations[0]);
    }
  }, [selectedMascot, availableAnimations, selectedAnimation, mascotDef]);

  const anim = useSpriteAnimation({
    mascot: selectedMascot,
    animation: selectedAnimation,
    fps,
    loop,
    playbackRate,
    autoPlay: true,
  });

  const previewBoxRef = useRef(null);

  function triggerGsap(actionName) {
    if (previewBoxRef.current) {
      playMascotGsapEffect(previewBoxRef.current, actionName);
    }
  }

  function downloadSpriteSheet() {
    const { dataUrl } = generateSpriteSheetDataUrl(selectedMascot, selectedAnimation, 8);
    const a = document.createElement("a");
    a.download = `${selectedMascot}-${selectedAnimation}-spritesheet.png`;
    a.href = dataUrl;
    a.click();
  }

  return (
    <Box>
      {onBack && (
        <Button onClick={onBack} sx={{ mb: 2 }}>
          ← Back
        </Button>
      )}

      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography sx={{ fontFamily: fonts.pixel, fontSize: 10, color: palette.lime, mb: 1, letterSpacing: 1 }}>
          ▼ MASCOT ANIMATION ENGINE & STUDIO
        </Typography>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
          Pixel Mascot Controller & GSAP Timelines
        </Typography>
        <Typography color="text.secondary">
          Composable pixel art character sequences, crisp nearest-neighbor raster/vector rendering, and event-driven reactions.
        </Typography>
      </Box>

      {/* Mascot Selection Cards */}
      <Typography sx={{ fontFamily: fonts.pixel, fontSize: 10, color: palette.textMuted, mb: 1.5 }}>
        1 · SELECT MASCOT
      </Typography>
      <Grid container spacing={2} sx={{ mb: 4 }}>
        {Object.values(MASCOTS).map((m) => {
          const isSelected = selectedMascot === m.id;
          return (
            <Grid item xs={12} sm={6} md={3} key={m.id}>
              <Card
                onClick={() => setSelectedMascot(m.id)}
                sx={{
                  cursor: "pointer",
                  p: 2,
                  height: "100%",
                  bgcolor: isSelected ? palette.surfaceHigh : palette.surface,
                  border: `2px solid ${isSelected ? m.color : palette.border}`,
                  transition: "all 0.15s ease",
                  "&:hover": { borderColor: m.color, transform: "translateY(-2px)" },
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 1.5 }}>
                  <Box sx={{ width: 48, height: 48, display: "grid", placeItems: "center" }}>
                    <PixelCanvasRenderer mascot={m.id} animation="idle" size={48} renderMode="svg" />
                  </Box>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: m.color, lineHeight: 1.2 }}>
                      {m.name}
                    </Typography>
                    <Typography variant="caption" sx={{ color: palette.textMuted, display: "block" }}>
                      {m.role}
                    </Typography>
                  </Box>
                </Box>
                <Typography variant="body2" sx={{ fontSize: 12, color: palette.textMuted }}>
                  {m.description}
                </Typography>
              </Card>
            </Grid>
          );
        })}
      </Grid>

      {/* Studio Workspace Layout */}
      <Grid container spacing={3}>
        {/* Left: Viewport & Playback Stage */}
        <Grid item xs={12} lg={6}>
          <Paper
            sx={{
              p: 3,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              bgcolor: palette.surface,
              position: "relative",
              overflow: "hidden",
            }}
          >
            {/* Viewport Canvas Stage */}
            <Box
              sx={{
                width: "100%",
                height: 320,
                bgcolor: palette.bg,
                borderRadius: 2,
                border: `1px solid ${palette.border}`,
                display: "grid",
                placeItems: "center",
                position: "relative",
                backgroundImage: `radial-gradient(circle at 50% 50%, rgba(152,117,255,0.15), transparent 70%), linear-gradient(${palette.border} 1px, transparent 1px), linear-gradient(90deg, ${palette.border} 1px, transparent 1px)`,
                backgroundSize: "100% 100%, 20px 20px, 20px 20px",
              }}
            >
              {/* Mascot container with GSAP tween target */}
              <Box ref={previewBoxRef} sx={{ display: "inline-flex", transformOrigin: "center bottom" }}>
                <PixelCanvasRenderer
                  mascot={selectedMascot}
                  animation={selectedAnimation}
                  frameIndex={anim.frameIndex}
                  size={scale}
                  renderMode={renderMode}
                />
              </Box>

              {/* Viewport Info Overlay */}
              <Box
                sx={{
                  position: "absolute",
                  bottom: 12,
                  left: 12,
                  display: "flex",
                  gap: 1,
                  alignItems: "center",
                }}
              >
                <Chip
                  size="small"
                  label={`Frame: ${anim.frameIndex + 1} / ${anim.totalFrames}`}
                  sx={{ fontFamily: fonts.mono, fontSize: 10, bgcolor: palette.surfaceHigh }}
                />
                <Chip
                  size="small"
                  label={`${fps * playbackRate} FPS`}
                  sx={{ fontFamily: fonts.mono, fontSize: 10, bgcolor: palette.surfaceHigh }}
                />
                <Chip
                  size="small"
                  label={renderMode.toUpperCase()}
                  sx={{ fontFamily: fonts.mono, fontSize: 10, bgcolor: palette.surfaceHigh }}
                />
              </Box>
            </Box>

            {/* Playback Scrubber & Timeline */}
            <Box sx={{ width: "100%", mt: 2.5 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 1 }}>
                <Slider
                  value={anim.frameIndex}
                  min={0}
                  max={Math.max(0, anim.totalFrames - 1)}
                  step={1}
                  onChange={(_, val) => anim.seek(val)}
                  sx={{ color: mascotDef.color }}
                />
              </Box>

              {/* Transport Controls */}
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1, flexWrap: "wrap" }}>
                <IconButton onClick={() => anim.seek(0)} size="small" title="Reset to Start">
                  <RotateCcw size={16} />
                </IconButton>
                <IconButton onClick={() => anim.step(-1)} size="small" title="Step Back">
                  <SkipBack size={18} />
                </IconButton>
                <Button
                  variant="contained"
                  onClick={anim.toggle}
                  startIcon={anim.isPlaying ? <Pause size={16} /> : <Play size={16} />}
                  sx={{
                    bgcolor: mascotDef.color,
                    color: "#fff",
                    px: 3,
                    "&:hover": { bgcolor: mascotDef.color, filter: "brightness(1.1)" },
                  }}
                >
                  {anim.isPlaying ? "Pause" : "Play"}
                </Button>
                <IconButton onClick={() => anim.step(1)} size="small" title="Step Forward">
                  <SkipForward size={18} />
                </IconButton>
                <ButtonGroup size="small" variant="outlined" sx={{ ml: 2 }}>
                  {[0.5, 1, 2].map((rate) => (
                    <Button
                      key={rate}
                      variant={playbackRate === rate ? "contained" : "outlined"}
                      onClick={() => setPlaybackRate(rate)}
                      sx={{ fontSize: 11, px: 1.5 }}
                    >
                      {rate}x
                    </Button>
                  ))}
                </ButtonGroup>
              </Box>
            </Box>

            {/* Adjustments: FPS, Scale, Render Mode */}
            <Divider sx={{ width: "100%", my: 2.5 }} />
            <Grid container spacing={2} sx={{ width: "100%" }}>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" sx={{ color: palette.textMuted, display: "block", mb: 0.5 }}>
                  Frame Rate ({fps} FPS)
                </Typography>
                <Slider
                  value={fps}
                  min={1}
                  max={24}
                  step={1}
                  onChange={(_, v) => setFps(v)}
                  valueLabelDisplay="auto"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" sx={{ color: palette.textMuted, display: "block", mb: 0.5 }}>
                  Size Scale ({scale}px)
                </Typography>
                <Slider
                  value={scale}
                  min={48}
                  max={240}
                  step={8}
                  onChange={(_, v) => setScale(v)}
                  valueLabelDisplay="auto"
                />
              </Grid>
              <Grid item xs={12} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <FormControlLabel
                  control={<Switch checked={loop} onChange={(e) => setLoop(e.target.checked)} />}
                  label={<Typography variant="body2">Loop Animation</Typography>}
                />
                <ButtonGroup size="small" variant="outlined">
                  <Button
                    variant={renderMode === "svg" ? "contained" : "outlined"}
                    onClick={() => setRenderMode("svg")}
                  >
                    SVG Vector
                  </Button>
                  <Button
                    variant={renderMode === "canvas" ? "contained" : "outlined"}
                    onClick={() => setRenderMode("canvas")}
                  >
                    Canvas 2D
                  </Button>
                </ButtonGroup>
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        {/* Right: Sequences, GSAP Physics, Events, Sprite Sheets */}
        <Grid item xs={12} lg={6}>
          <Paper sx={{ p: 3, bgcolor: palette.surface }}>
            <Tabs
              value={activeTab}
              onChange={(_, v) => setActiveTab(v)}
              sx={{ mb: 2.5, borderBottom: `1px solid ${palette.border}` }}
            >
              <Tab label="Sequences & GSAP" />
              <Tab label="App Events" />
              <Tab label="Sprite Sheet & Frames" />
            </Tabs>

            {/* TAB 0: Sequences & GSAP Timelines */}
            {activeTab === 0 && (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
                <Box>
                  <Typography sx={{ fontFamily: fonts.pixel, fontSize: 10, color: palette.textMuted, mb: 1.5 }}>
                    ANIMATION SEQUENCES
                  </Typography>
                  <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                    {availableAnimations.map((animKey) => {
                      const isCur = selectedAnimation === animKey;
                      const meta = ANIMATION_METADATA[animKey];
                      return (
                        <Chip
                          key={animKey}
                          label={meta?.label || animKey}
                          clickable
                          onClick={() => setSelectedAnimation(animKey)}
                          color={isCur ? "primary" : "default"}
                          variant={isCur ? "filled" : "outlined"}
                          sx={{
                            fontFamily: isCur ? fonts.pixel : fonts.ui,
                            fontSize: isCur ? 10 : 13,
                            py: 1,
                          }}
                        />
                      );
                    })}
                  </Box>
                  <Typography variant="body2" sx={{ color: palette.textMuted, mt: 1, fontSize: 13 }}>
                    {ANIMATION_METADATA[selectedAnimation]?.description}
                  </Typography>
                </Box>

                <Divider />

                <Box>
                  <Typography sx={{ fontFamily: fonts.pixel, fontSize: 10, color: palette.pink, mb: 1.5 }}>
                    ★ GSAP PHYSICS & MOTION TIMELINES
                  </Typography>
                  <Typography variant="body2" sx={{ color: palette.textMuted, mb: 2, fontSize: 13 }}>
                    Trigger composable GSAP animation timelines with squash/stretch, rotational flips, and particle bursts.
                  </Typography>
                  <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.5 }}>
                    <Button
                      variant="outlined"
                      startIcon={<Zap size={16} />}
                      onClick={() => {
                        setSelectedAnimation("jump");
                        triggerGsap("jump");
                      }}
                    >
                      Jump Spring
                    </Button>
                    <Button
                      variant="outlined"
                      startIcon={<RotateCcw size={16} />}
                      onClick={() => {
                        setSelectedAnimation("backflip");
                        triggerGsap("backflip");
                      }}
                    >
                      Backflip (360°)
                    </Button>
                    <Button
                      variant="outlined"
                      startIcon={<Sparkles size={16} />}
                      onClick={() => {
                        setSelectedAnimation("celebrate");
                        triggerGsap("celebrate");
                      }}
                    >
                      Celebrate Burst
                    </Button>
                    <Button
                      variant="outlined"
                      startIcon={<FastForward size={16} />}
                      onClick={() => {
                        setSelectedAnimation("dance");
                        triggerGsap("dance");
                      }}
                    >
                      Dance Groove
                    </Button>
                    <Button
                      variant="outlined"
                      startIcon={<PlayCircle size={16} />}
                      onClick={() => {
                        setSelectedAnimation("wave");
                        triggerGsap("wave");
                      }}
                    >
                      Wave Hello
                    </Button>
                    <Button
                      variant="outlined"
                      startIcon={<Volume2 size={16} />}
                      onClick={() => {
                        setSelectedAnimation("warning");
                        triggerGsap("warning");
                      }}
                    >
                      Alarm React
                    </Button>
                  </Box>
                </Box>
              </Box>
            )}

            {/* TAB 1: Event Bus Simulator */}
            {activeTab === 1 && (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <Typography sx={{ fontFamily: fonts.pixel, fontSize: 10, color: palette.blue, mb: 0.5 }}>
                  EVENT-DRIVEN MASCOT ORCHESTRATOR
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Test live semantic application events. Clicking any event triggers the assigned mascot, sequence, and companion speech bubble.
                </Typography>

                <Box sx={{ display: "grid", gap: 1.5, mt: 1 }}>
                  <Paper
                    sx={{
                      p: 1.5,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      border: `1px solid ${palette.purple}`,
                    }}
                  >
                    <Box>
                      <Typography sx={{ fontFamily: fonts.mono, fontSize: 13, fontWeight: 600 }}>
                        post_generated
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Byte celebrates when a post and claim check is generated
                      </Typography>
                    </Box>
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => triggerEvent(MASCOT_EVENTS.POST_GENERATED)}
                      sx={{ bgcolor: palette.purple }}
                    >
                      Fire
                    </Button>
                  </Paper>

                  <Paper
                    sx={{
                      p: 1.5,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      border: `1px solid ${palette.pink}`,
                    }}
                  >
                    <Box>
                      <Typography sx={{ fontFamily: fonts.mono, fontSize: 13, fontWeight: 600 }}>
                        milestone_completed
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Byte performs 360° backflip on card export or milestone
                      </Typography>
                    </Box>
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => triggerEvent(MASCOT_EVENTS.MILESTONE_COMPLETED)}
                      sx={{ bgcolor: palette.pink }}
                    >
                      Fire
                    </Button>
                  </Paper>

                  <Paper
                    sx={{
                      p: 1.5,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      border: `1px solid ${palette.blue}`,
                    }}
                  >
                    <Box>
                      <Typography sx={{ fontFamily: fonts.mono, fontSize: 13, fontWeight: 600 }}>
                        user_arrived
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Byte waves and greets the user on entry
                      </Typography>
                    </Box>
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => triggerEvent(MASCOT_EVENTS.USER_ARRIVED)}
                      sx={{ bgcolor: palette.blue }}
                    >
                      Fire
                    </Button>
                  </Paper>

                  <Paper
                    sx={{
                      p: 1.5,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      border: `1px solid #FF9A3C`,
                    }}
                  >
                    <Box>
                      <Typography sx={{ fontFamily: fonts.mono, fontSize: 13, fontWeight: 600 }}>
                        pr_analysis_started
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Patch thinks & scans git commits and PR diffs
                      </Typography>
                    </Box>
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => triggerEvent(MASCOT_EVENTS.PR_ANALYSIS_STARTED)}
                      sx={{ bgcolor: "#FF9A3C" }}
                    >
                      Fire
                    </Button>
                  </Paper>

                  <Paper
                    sx={{
                      p: 1.5,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      border: `1px solid ${palette.amber}`,
                    }}
                  >
                    <Box>
                      <Typography sx={{ fontFamily: fonts.mono, fontSize: 13, fontWeight: 600 }}>
                        security_warning
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Shield reacts to contradicted or unverified claims
                      </Typography>
                    </Box>
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => triggerEvent(MASCOT_EVENTS.SECURITY_WARNING)}
                      sx={{ bgcolor: palette.amber, color: palette.ink }}
                    >
                      Fire
                    </Button>
                  </Paper>

                  <Paper
                    sx={{
                      p: 1.5,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      border: `1px solid ${palette.lime}`,
                    }}
                  >
                    <Box>
                      <Typography sx={{ fontFamily: fonts.mono, fontSize: 13, fontWeight: 600 }}>
                        story_created
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Stack celebrates as story modules are assembled
                      </Typography>
                    </Box>
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => triggerEvent(MASCOT_EVENTS.STORY_CREATED)}
                      sx={{ bgcolor: palette.lime, color: palette.ink }}
                    >
                      Fire
                    </Button>
                  </Paper>
                </Box>
              </Box>
            )}

            {/* TAB 2: Sprite Sheet & Individual Frames Inspector */}
            {activeTab === 2 && (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <Typography sx={{ fontFamily: fonts.pixel, fontSize: 10, color: palette.lime }}>
                    SPRITE SHEET EXPORTER
                  </Typography>
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={<Download size={14} />}
                    onClick={downloadSpriteSheet}
                    sx={{ bgcolor: mascotDef.color }}
                  >
                    Download PNG Sheet
                  </Button>
                </Box>

                {/* Frame-by-Frame Gallery */}
                <Typography variant="body2" sx={{ color: palette.textMuted }}>
                  Individual Frame Sequence ({anim.totalFrames} frames):
                </Typography>
                <Box
                  sx={{
                    display: "flex",
                    gap: 1.5,
                    overflowX: "auto",
                    pb: 1.5,
                    pt: 0.5,
                  }}
                >
                  {Array.from({ length: anim.totalFrames }).map((_, fIdx) => (
                    <Box
                      key={fIdx}
                      onClick={() => anim.seek(fIdx)}
                      sx={{
                        p: 1,
                        cursor: "pointer",
                        borderRadius: 1.5,
                        bgcolor: anim.frameIndex === fIdx ? palette.surfaceHigh : palette.bg,
                        border: `2px solid ${anim.frameIndex === fIdx ? mascotDef.color : palette.border}`,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 0.5,
                        flex: "none",
                        "&:hover": { borderColor: mascotDef.color },
                      }}
                    >
                      <PixelCanvasRenderer
                        mascot={selectedMascot}
                        animation={selectedAnimation}
                        frameIndex={fIdx}
                        size={56}
                        renderMode="svg"
                      />
                      <Typography sx={{ fontFamily: fonts.mono, fontSize: 10, color: palette.textMuted }}>
                        #{fIdx + 1}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
