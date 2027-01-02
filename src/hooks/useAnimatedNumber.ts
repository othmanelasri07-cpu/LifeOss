import { useEffect, useRef, useState } from 'react';

const DURATION = 480;
const EASE = (t: number) => 1 - Math.pow(1 - t, 3);

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Interpolates towards `target` whenever the target changes. A new target
 * retargets the running animation from the current displayed value instead of
 * waiting for it to finish, so motion never locks input.
 */
export function useAnimatedNumber(target: number, duration = DURATION) {
  const [value, setValue] = useState(target);
  const fromRef = useRef(target);
  const startRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const currentRef = useRef(target);

  useEffect(() => {
    if (!Number.isFinite(target)) return;
    if (prefersReducedMotion()) {
      currentRef.current = target;
      setValue(target);
      return;
    }
    if (Math.abs(target - currentRef.current) < 0.5) {
      currentRef.current = target;
      setValue(target);
      return;
    }

    fromRef.current = currentRef.current;
    startRef.current = performance.now();

    const tick = (now: number) => {
      const p = Math.min(1, (now - startRef.current) / duration);
      const next = fromRef.current + (target - fromRef.current) * EASE(p);
      currentRef.current = next;
      setValue(next);
      if (p < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        rafRef.current = null;
      }
    };

    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [target, duration]);

  return value;
}
