import { forwardRef, useEffect, useMemo, useRef } from "react";
import { MASCOT_PALETTES } from "./constants";
import { MASCOT_SPRITES } from "./pixelArtData";

/**
 * Maps a pixel character in the matrix to an RGB hex color.
 */
export function getPixelColor(char, palette) {
  switch (char) {
    case "P": return palette.primary;
    case "D": return palette.primaryDark;
    case "L": return palette.primaryLight;
    case "A": return palette.accent;
    case "H": return palette.highlight;
    case "V": return palette.visor;
    case "E": return palette.eye;
    case "G": return palette.eyeGlow;
    case "M": return palette.metal;
    case "S": return palette.shadow;
    case "B": return palette.blush;
    case "K": return palette.spark;
    case "F": return palette.particle || palette.highlight;
    default: return null;
  }
}

/**
 * Generates a crisp horizontal transparent PNG sprite sheet Data URL for any mascot animation.
 */
export function generateSpriteSheetDataUrl(mascotId = "byte", animationName = "idle", pixelSize = 4) {
  const spriteDef = MASCOT_SPRITES[mascotId] || MASCOT_SPRITES.byte;
  const frames = spriteDef.animations[animationName] || spriteDef.animations[Object.keys(spriteDef.animations)[0]];
  const palette = MASCOT_PALETTES[mascotId] || MASCOT_PALETTES.byte;

  const width = spriteDef.width * pixelSize;
  const height = spriteDef.height * pixelSize;
  const totalWidth = width * frames.length;

  const canvas = document.createElement("canvas");
  canvas.width = totalWidth;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  frames.forEach((frame, frameIdx) => {
    const offsetX = frameIdx * width;
    frame.forEach((row, y) => {
      [...row].forEach((char, x) => {
        const color = getPixelColor(char, palette);
        if (color) {
          ctx.fillStyle = color;
          ctx.fillRect(offsetX + x * pixelSize, y * pixelSize, pixelSize, pixelSize);
        }
      });
    });
  });

  return {
    dataUrl: canvas.toDataURL("image/png"),
    frameWidth: width,
    frameHeight: height,
    frameCount: frames.length,
    totalWidth,
  };
}

/**
 * Generates an array of individual transparent PNG frame Data URLs.
 */
export function generateFrameSequenceDataUrls(mascotId = "byte", animationName = "idle", pixelSize = 4) {
  const spriteDef = MASCOT_SPRITES[mascotId] || MASCOT_SPRITES.byte;
  const frames = spriteDef.animations[animationName] || spriteDef.animations[Object.keys(spriteDef.animations)[0]];
  const palette = MASCOT_PALETTES[mascotId] || MASCOT_PALETTES.byte;

  const width = spriteDef.width * pixelSize;
  const height = spriteDef.height * pixelSize;

  return frames.map((frame) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    frame.forEach((row, y) => {
      [...row].forEach((char, x) => {
        const color = getPixelColor(char, palette);
        if (color) {
          ctx.fillStyle = color;
          ctx.fillRect(x * pixelSize, y * pixelSize, pixelSize, pixelSize);
        }
      });
    });

    return canvas.toDataURL("image/png");
  });
}

/**
 * PixelCanvasRenderer:
 * Crisp pixel art renderer supporting Canvas 2D and SVG vector grid modes.
 */
export const PixelCanvasRenderer = forwardRef(function PixelCanvasRenderer(
  {
    mascot = "byte",
    animation = "idle",
    frameIndex = 0,
    size = 80,
    renderMode = "svg", // "svg" | "canvas" | "spritesheet"
    spriteSheetUrl = null,
    style = {},
    className = "",
    ariaLabel = null,
  },
  ref
) {
  const canvasRef = useRef(null);
  const spriteDef = MASCOT_SPRITES[mascot] || MASCOT_SPRITES.byte;
  const frames = spriteDef.animations[animation] || spriteDef.animations[Object.keys(spriteDef.animations)[0]];
  const safeFrameIndex = Math.max(0, Math.min(frameIndex, frames.length - 1));
  const currentFrame = frames[safeFrameIndex] || frames[0];
  const palette = MASCOT_PALETTES[mascot] || MASCOT_PALETTES.byte;

  // Memoized SVG pixel cells for performance
  const pixelElements = useMemo(() => {
    if (renderMode !== "svg") return null;
    const elements = [];
    currentFrame.forEach((row, y) => {
      [...row].forEach((char, x) => {
        const color = getPixelColor(char, palette);
        if (color) {
          elements.push(
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width={1}
              height={1}
              fill={color}
            />
          );
        }
      });
    });
    return elements;
  }, [currentFrame, palette, renderMode]);

  // Canvas drawing effect when in canvas render mode
  useEffect(() => {
    if (renderMode === "canvas" && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const cellW = canvas.width / spriteDef.width;
      const cellH = canvas.height / spriteDef.height;

      currentFrame.forEach((row, y) => {
        [...row].forEach((char, x) => {
          const color = getPixelColor(char, palette);
          if (color) {
            ctx.fillStyle = color;
            ctx.fillRect(Math.floor(x * cellW), Math.floor(y * cellH), Math.ceil(cellW), Math.ceil(cellH));
          }
        });
      });
    }
  }, [currentFrame, palette, renderMode, size, spriteDef.width, spriteDef.height]);

  // If using spriteSheetUrl directly (external PNG sprite sheet)
  if (renderMode === "spritesheet" && spriteSheetUrl) {
    const frameWidth = size;
    const bgPos = `-${safeFrameIndex * frameWidth}px 0px`;
    return (
      <div
        ref={ref}
        role="img"
        aria-label={ariaLabel || `${mascot} mascot frame ${safeFrameIndex}`}
        className={className}
        style={{
          width: size,
          height: size,
          backgroundImage: `url(${spriteSheetUrl})`,
          backgroundPosition: bgPos,
          backgroundSize: `${frames.length * size}px ${size}px`,
          backgroundRepeat: "no-repeat",
          imageRendering: "pixelated",
          display: "inline-block",
          ...style,
        }}
      />
    );
  }

  if (renderMode === "canvas") {
    return (
      <canvas
        ref={(el) => {
          canvasRef.current = el;
          if (typeof ref === "function") ref(el);
          else if (ref) ref.current = el;
        }}
        role="img"
        aria-label={ariaLabel || `${mascot} mascot frame ${safeFrameIndex}`}
        width={size}
        height={size}
        className={className}
        style={{
          width: size,
          height: size,
          imageRendering: "pixelated",
          display: "inline-block",
          ...style,
        }}
      />
    );
  }

  // Default: SVG crispEdges
  return (
    <svg
      ref={ref}
      role="img"
      aria-label={ariaLabel || `${mascot} mascot ${animation}`}
      viewBox={`0 0 ${spriteDef.width} ${spriteDef.height}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={className}
      style={{
        imageRendering: "pixelated",
        display: "inline-block",
        overflow: "visible",
        ...style,
      }}
    >
      {pixelElements}
    </svg>
  );
});
