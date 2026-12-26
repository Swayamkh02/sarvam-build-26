import { gsap } from "gsap";

/**
 * Creates a composable GSAP timeline for physical mascot motion effects.
 */
export function createJumpTimeline(target, { height = 24, duration = 0.8, onComplete } = {}) {
  const tl = gsap.timeline({ onComplete });
  if (!target) return tl;

  tl.to(target, { scaleX: 1.15, scaleY: 0.85, duration: duration * 0.15, ease: "power1.in" })
    .to(target, { y: -height, scaleX: 0.9, scaleY: 1.1, duration: duration * 0.35, ease: "power2.out" })
    .to(target, { y: 0, scaleX: 1.05, scaleY: 0.95, duration: duration * 0.3, ease: "bounce.out" })
    .to(target, { scaleX: 1, scaleY: 1, y: 0, duration: duration * 0.2, ease: "power1.out" });

  return tl;
}

export function createBackflipTimeline(target, { height = 36, duration = 1.0, onComplete } = {}) {
  const tl = gsap.timeline({ onComplete });
  if (!target) return tl;

  tl.to(target, { scaleX: 1.2, scaleY: 0.8, duration: duration * 0.15, ease: "power1.in" })
    .to(target, {
      y: -height,
      rotation: -360,
      scaleX: 1,
      scaleY: 1,
      duration: duration * 0.65,
      ease: "power1.inOut",
      transformOrigin: "50% 50%",
    })
    .to(target, { y: 0, rotation: -360, duration: duration * 0.1, ease: "power2.in" })
    .set(target, { rotation: 0 })
    .to(target, { scaleX: 1.15, scaleY: 0.85, duration: duration * 0.1, ease: "power1.out" })
    .to(target, { scaleX: 1, scaleY: 1, y: 0, duration: duration * 0.1, ease: "power1.out" });

  return tl;
}

export function createCelebrateTimeline(target, { duration = 0.9, repeat = 1, onComplete } = {}) {
  const tl = gsap.timeline({ repeat, onComplete });
  if (!target) return tl;

  tl.to(target, { y: -16, scale: 1.1, duration: duration * 0.35, ease: "back.out(2)" })
    .to(target, { y: 0, scale: 1, duration: duration * 0.3, ease: "power2.in" })
    .to(target, { y: -10, scale: 1.05, duration: duration * 0.2, ease: "power1.out" })
    .to(target, { y: 0, scale: 1, duration: duration * 0.15, ease: "bounce.out" });

  return tl;
}

export function createDanceTimeline(target, { duration = 1.2, repeat = 1, onComplete } = {}) {
  const tl = gsap.timeline({ repeat, onComplete });
  if (!target) return tl;

  tl.to(target, { x: -8, rotation: -6, duration: duration * 0.25, ease: "sine.inOut" })
    .to(target, { x: 8, rotation: 6, duration: duration * 0.5, ease: "sine.inOut" })
    .to(target, { x: 0, rotation: 0, duration: duration * 0.25, ease: "sine.inOut" });

  return tl;
}

export function createWaveTimeline(target, { duration = 0.8, repeat = 1, onComplete } = {}) {
  const tl = gsap.timeline({ repeat, onComplete });
  if (!target) return tl;

  tl.to(target, { rotation: 8, duration: duration * 0.25, ease: "sine.inOut", transformOrigin: "50% 100%" })
    .to(target, { rotation: -6, duration: duration * 0.25, ease: "sine.inOut" })
    .to(target, { rotation: 8, duration: duration * 0.25, ease: "sine.inOut" })
    .to(target, { rotation: 0, duration: duration * 0.25, ease: "sine.inOut" });

  return tl;
}

export function createWarningTimeline(target, { duration = 0.6, onComplete } = {}) {
  const tl = gsap.timeline({ onComplete });
  if (!target) return tl;

  tl.to(target, { x: -6, scaleX: 1.08, duration: duration * 0.15, ease: "rough" })
    .to(target, { x: 6, duration: duration * 0.15, ease: "rough" })
    .to(target, { x: -4, duration: duration * 0.15, ease: "rough" })
    .to(target, { x: 4, duration: duration * 0.15, ease: "rough" })
    .to(target, { x: 0, scaleX: 1, duration: duration * 0.2, ease: "power1.out" });

  return tl;
}

export function createThinkingTimeline(target, { duration = 1.2, repeat = -1 } = {}) {
  const tl = gsap.timeline({ repeat });
  if (!target) return tl;

  tl.to(target, { y: -5, duration: duration * 0.5, ease: "sine.inOut" })
    .to(target, { y: 0, duration: duration * 0.5, ease: "sine.inOut" });

  return tl;
}

/**
 * Master dispatcher for mascot animation GSAP timelines
 */
export function playMascotGsapEffect(target, animation, options = {}) {
  if (!target) return null;
  gsap.killTweensOf(target);
  gsap.set(target, { clearProps: "transform,rotation,scaleX,scaleY,x,y" });

  switch (animation) {
    case "jump":
      return createJumpTimeline(target, options);
    case "backflip":
      return createBackflipTimeline(target, options);
    case "celebrate":
      return createCelebrateTimeline(target, options);
    case "dance":
      return createDanceTimeline(target, options);
    case "wave":
      return createWaveTimeline(target, options);
    case "warning":
      return createWarningTimeline(target, options);
    case "thinking":
      return createThinkingTimeline(target, options);
    default:
      return null;
  }
}
