"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type SlideDirection = 1 | -1;

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

export function useCountUp(target: number, duration = 700) {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (reduced) {
      setValue(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, reduced]);
  return reduced ? target : value;
}

export function useStoryEngine(count: number, initialIndex = 0) {
  const [index, setIndex] = useState(() => Math.max(0, Math.min(count - 1, initialIndex)));
  const [dir, setDir] = useState<SlideDirection>(1);
  const [cycle, setCycle] = useState(0);
  const [paused, setPaused] = useState(false);
  const reasons = useRef(new Set<string>());

  const sync = useCallback(() => setPaused(reasons.current.size > 0), []);

  const setPause = useCallback((reason: string, on: boolean) => {
    if (on) reasons.current.add(reason);
    else reasons.current.delete(reason);
    sync();
  }, [sync]);

  const togglePause = useCallback(() => {
    if (reasons.current.size > 0) reasons.current.clear();
    else reasons.current.add("user");
    sync();
  }, [sync]);

  const go = useCallback((next: number) => {
    const clamped = Math.max(0, Math.min(count - 1, next));
    if (clamped === index) return;
    setDir(clamped < index ? -1 : 1);
    setIndex(clamped);
    setCycle((current) => current + 1);
    reasons.current.delete("roast");
    sync();
  }, [count, index, sync]);

  useEffect(() => {
    const onVisibility = () => setPause("hidden", document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    onVisibility();
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [setPause]);

  return { index, dir, cycle, paused, go, setPause, togglePause };
}
