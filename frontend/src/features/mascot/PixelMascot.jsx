import { forwardRef, useEffect, useRef } from "react";
import { Box, Typography } from "@mui/material";
import { fonts, palette } from "../../theme";
import { MASCOTS } from "./engine/constants";
import { playMascotGsapEffect } from "./engine/gsapTimelines";
import { PixelCanvasRenderer } from "./engine/PixelCanvasRenderer";
import { useSpriteAnimation } from "./engine/useSpriteAnimation";
import { useMascotEvents } from "./useMascotEvents";

/**
 * Maps legacy mood strings to mascot + animation pairs for backwards compatibility.
 */
function resolveMascotAndAnimation({ mascot = "byte", animation, mood }) {
  if (animation) {
    return { mascotId: mascot, animationName: animation };
  }
  if (mood) {
    switch (mood) {
      case "thinking":
        return { mascotId: "patch", animationName: "thinking" };
      case "happy":
        return { mascotId: "byte", animationName: "celebrate" };
      case "concerned":
        return { mascotId: "shield", animationName: "warning" };
      case "backflip":
        return { mascotId: "byte", animationName: "backflip" };
      case "wave":
        return { mascotId: "byte", animationName: "wave" };
      case "dance":
        return { mascotId: "byte", animationName: "dance" };
      case "idle":
      default:
        return { mascotId: mascot || "byte", animationName: "idle" };
    }
  }
  return { mascotId: mascot || "byte", animationName: "idle" };
}

/**
 * PixelMascot:
 * Universal pixel mascot component with crisp rendering, frame sequence playback, and GSAP timeline effects.
 */
export const PixelMascot = forwardRef(function PixelMascot(
  {
    mascot = "byte",
    animation = "idle",
    mood, // legacy prop
    size = 72,
    fps,
    loop = true,
    autoPlay = true,
    enableGsap = true,
    renderMode = "svg", // "svg" | "canvas"
    onFrame,
    onComplete,
    sx = {},
    ...rest
  },
  forwardedRef
) {
  const containerRef = useRef(null);
  const { mascotId, animationName } = resolveMascotAndAnimation({ mascot, animation, mood });

  const anim = useSpriteAnimation({
    mascot: mascotId,
    animation: animationName,
    fps,
    loop,
    autoPlay,
    onFrame,
    onComplete,
  });

  // Apply composable GSAP movement effects when triggered
  useEffect(() => {
    if (!enableGsap || !containerRef.current) return;
    const tl = playMascotGsapEffect(containerRef.current, animationName);
    return () => {
      if (tl) tl.kill();
    };
  }, [animationName, enableGsap]);

  return (
    <Box
      ref={(el) => {
        containerRef.current = el;
        if (typeof forwardedRef === "function") forwardedRef(el);
        else if (forwardedRef) forwardedRef.current = el;
      }}
      sx={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        lineHeight: 0,
        userSelect: "none",
        transformOrigin: "center bottom",
        ...sx,
      }}
      {...rest}
    >
      <PixelCanvasRenderer
        mascot={mascotId}
        animation={animationName}
        frameIndex={anim.frameIndex}
        size={size}
        renderMode={renderMode}
        ariaLabel={`${MASCOTS[mascotId]?.name || "Byte"} mascot ${animationName}`}
      />
    </Box>
  );
});

/**
 * Floating companion widget: Displays Byte (or whichever mascot is active)
 * with a speech bubble when events occur.
 */
export function MascotCompanion({ onOpenStudio }) {
  const { mascot, animation, message, eventName } = useMascotEvents();
  const mascotInfo = MASCOTS[mascot] || MASCOTS.byte;

  return (
    <Box
      sx={{
        position: "fixed",
        right: { xs: 12, md: 24 },
        bottom: { xs: 12, md: 20 },
        display: "flex",
        alignItems: "flex-end",
        gap: 1.5,
        zIndex: 1200,
        pointerEvents: "auto",
      }}
    >
      {message && (
        <Box
          role="status"
          sx={{
            maxWidth: 240,
            px: 1.75,
            py: 1.25,
            mb: 1.5,
            borderRadius: 2,
            bgcolor: palette.surfaceHigh,
            border: `1px solid ${mascotInfo.color || palette.purple}`,
            boxShadow: `0 8px 24px rgba(0,0,0,0.45)`,
            color: palette.text,
            animation: "bubble-pop 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
            "@keyframes bubble-pop": {
              "0%": { opacity: 0, transform: "scale(0.85) translateY(10px)" },
              "100%": { opacity: 1, transform: "scale(1) translateY(0)" },
            },
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mb: 0.5 }}>
            <Box
              sx={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                bgcolor: mascotInfo.color || palette.purple,
              }}
            />
            <Typography
              sx={{
                fontFamily: fonts.pixel,
                fontSize: 8,
                color: mascotInfo.color || palette.purple,
                textTransform: "uppercase",
              }}
            >
              {mascotInfo.name}
            </Typography>
            {eventName && (
              <Typography
                sx={{
                  fontFamily: fonts.mono,
                  fontSize: 8,
                  color: palette.textMuted,
                  ml: "auto",
                }}
              >
                {eventName}
              </Typography>
            )}
          </Box>
          <Typography sx={{ fontFamily: fonts.ui, fontSize: 13, fontWeight: 500, lineHeight: 1.35 }}>
            {message}
          </Typography>
        </Box>
      )}

      <Box
        onClick={onOpenStudio}
        role={onOpenStudio ? "button" : undefined}
        title={onOpenStudio ? "Open Mascot & Animation Studio" : undefined}
        sx={{
          cursor: onOpenStudio ? "pointer" : "default",
          transition: "transform 0.15s ease",
          "&:hover": onOpenStudio ? { transform: "scale(1.08)" } : {},
        }}
      >
        <PixelMascot mascot={mascot} animation={animation} size={76} />
      </Box>
    </Box>
  );
}
