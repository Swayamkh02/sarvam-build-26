import { useCallback, useEffect, useRef, useState } from "react";
import { ANIMATION_METADATA } from "./constants";
import { MASCOT_SPRITES } from "./pixelArtData";

/**
 * useSpriteAnimation:
 * A resilient frame-stepping animation controller hook for pixel-art sprite sequences.
 */
export function useSpriteAnimation({
  mascot = "byte",
  animation = "idle",
  fps: customFps,
  loop = true,
  autoPlay = true,
  playbackRate = 1,
  onStart,
  onFrame,
  onLoop,
  onComplete,
} = {}) {
  const spriteDef = MASCOT_SPRITES[mascot] || MASCOT_SPRITES.byte;
  const frames = spriteDef.animations[animation] || spriteDef.animations[Object.keys(spriteDef.animations)[0]] || [];
  const totalFrames = frames.length || 1;

  const defaultFps = ANIMATION_METADATA[animation]?.fps || 8;
  const fps = customFps !== undefined ? customFps : defaultFps;

  const [frameIndex, setFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [loopCount, setLoopCount] = useState(0);

  const loopCountRef = useRef(0);
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const animationRef = useRef(animation);
  animationRef.current = animation;

  const totalFramesRef = useRef(totalFrames);
  totalFramesRef.current = totalFrames;

  const frameIndexRef = useRef(0);
  frameIndexRef.current = frameIndex;

  const callbacksRef = useRef({ onStart, onFrame, onLoop, onComplete });
  callbacksRef.current = { onStart, onFrame, onLoop, onComplete };

  // Reset frame when animation sequence changes
  useEffect(() => {
    setFrameIndex(0);
    loopCountRef.current = 0;
    setLoopCount(0);
    if (autoPlay) {
      setIsPlaying(true);
      callbacksRef.current.onStart?.({ mascot, animation });
    }
  }, [mascot, animation, autoPlay]);

  // Main frame ticking loop using requestAnimationFrame + timestamp delta
  useEffect(() => {
    if (!isPlaying || totalFrames <= 1) return;

    let rafId = null;
    let lastTime = performance.now();
    const effectiveFps = Math.max(1, fps * Math.max(0.1, playbackRate));
    const intervalMs = 1000 / effectiveFps;
    let accumulator = 0;

    const tick = (now) => {
      const delta = now - lastTime;
      lastTime = now;
      accumulator += delta;

      if (accumulator >= intervalMs) {
        accumulator = accumulator % intervalMs;

        const current = frameIndexRef.current;
        const total = totalFramesRef.current;
        const next = current + 1;

        if (next >= total) {
          if (loop === true || (typeof loop === "number" && loopCountRef.current + 1 < loop)) {
            loopCountRef.current += 1;
            setLoopCount(loopCountRef.current);
            setFrameIndex(0);
            callbacksRef.current.onLoop?.(loopCountRef.current);
            callbacksRef.current.onFrame?.(0);
          } else {
            setFrameIndex(total - 1);
            setIsPlaying(false);
            callbacksRef.current.onComplete?.({ mascot: mascot, animation: animationRef.current });
            return;
          }
        } else {
          setFrameIndex(next);
          callbacksRef.current.onFrame?.(next);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isPlaying, fps, playbackRate, loop, totalFrames, mascot]);

  const play = useCallback(() => {
    setIsPlaying(true);
    callbacksRef.current.onStart?.({ mascot, animation: animationRef.current });
  }, [mascot]);

  const pause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const toggle = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  const stop = useCallback(() => {
    setIsPlaying(false);
    setFrameIndex(0);
  }, []);

  const step = useCallback((delta = 1) => {
    setIsPlaying(false);
    setFrameIndex((prev) => {
      const next = prev + delta;
      if (next < 0) return totalFramesRef.current - 1;
      if (next >= totalFramesRef.current) return 0;
      return next;
    });
  }, []);

  const seek = useCallback((index) => {
    const clamped = Math.max(0, Math.min(index, totalFramesRef.current - 1));
    setFrameIndex(clamped);
  }, []);

  const progress = totalFrames > 1 ? frameIndex / (totalFrames - 1) : 1;

  return {
    frameIndex,
    isPlaying,
    isPaused: !isPlaying,
    fps,
    totalFrames,
    loopCount,
    progress,
    play,
    pause,
    toggle,
    stop,
    step,
    seek,
  };
}
