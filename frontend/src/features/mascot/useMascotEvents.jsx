import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { EVENT_BEHAVIORS, MASCOT_EVENTS } from "./engine/constants";

/**
 * Event-driven mascot orchestration context.
 */
const MascotContext = createContext({
  mascot: "byte",
  animation: "idle",
  mood: "idle",
  message: "",
  eventName: null,
  emit: () => {},
  triggerEvent: () => {},
  reset: () => {},
});

const DEFAULT_STATE = {
  mascot: "byte",
  animation: "idle",
  mood: "idle",
  message: "",
  eventName: null,
};

export function MascotProvider({ children }) {
  const [state, setState] = useState(DEFAULT_STATE);
  const timer = useRef(null);

  // Trigger semantic app events
  const triggerEvent = useCallback((eventName, customMessage) => {
    clearTimeout(timer.current);
    const behavior = EVENT_BEHAVIORS[eventName];

    if (behavior) {
      const message = customMessage !== undefined ? customMessage : behavior.message;
      setState({
        mascot: behavior.mascot,
        animation: behavior.animation,
        mood: behavior.animation,
        message,
        eventName,
      });

      if (behavior.settleMs) {
        timer.current = setTimeout(() => {
          setState((prev) => ({
            ...prev,
            mascot: "byte",
            animation: "idle",
            mood: "idle",
            message: "",
            eventName: null,
          }));
        }, behavior.settleMs);
      }
    }
  }, []);

  // Backwards-compatible emit function
  const emit = useCallback((moodOrAnimation, message = "", customMascot) => {
    clearTimeout(timer.current);

    let mascot = customMascot || "byte";
    let animation = moodOrAnimation;

    if (moodOrAnimation === "thinking") {
      mascot = customMascot || "patch";
      animation = "thinking";
    } else if (moodOrAnimation === "concerned") {
      mascot = customMascot || "shield";
      animation = "warning";
    } else if (moodOrAnimation === "happy") {
      mascot = customMascot || "byte";
      animation = "celebrate";
    } else if (moodOrAnimation === "backflip") {
      mascot = customMascot || "byte";
      animation = "backflip";
    } else if (moodOrAnimation === "wave") {
      mascot = customMascot || "byte";
      animation = "wave";
    } else if (moodOrAnimation === "dance") {
      mascot = customMascot || "byte";
      animation = "dance";
    }

    setState({
      mascot,
      animation,
      mood: moodOrAnimation,
      message,
      eventName: null,
    });

    if (animation !== "idle") {
      timer.current = setTimeout(() => {
        setState((prev) => ({
          ...prev,
          mascot: "byte",
          animation: "idle",
          mood: "idle",
          message: "",
          eventName: null,
        }));
      }, 4500);
    }
  }, []);

  const reset = useCallback(() => {
    clearTimeout(timer.current);
    setState(DEFAULT_STATE);
  }, []);

  // Trigger user_arrived greeting on initial mount
  useEffect(() => {
    const hasArrived = sessionStorage.getItem("devdrop_user_arrived");
    if (!hasArrived) {
      sessionStorage.setItem("devdrop_user_arrived", "true");
      triggerEvent(MASCOT_EVENTS.USER_ARRIVED);
    }
    return () => clearTimeout(timer.current);
  }, [triggerEvent]);

  const value = useMemo(
    () => ({
      ...state,
      emit,
      triggerEvent,
      reset,
    }),
    [state, emit, triggerEvent, reset]
  );

  return <MascotContext.Provider value={value}>{children}</MascotContext.Provider>;
}

export function useMascotEvents() {
  return useContext(MascotContext);
}
