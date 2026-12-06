import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";

/**
 * Ambient Magnetic Spotlight cursor (GPU transform-only, zero clunky circle/dot).
 * Softly illuminates the architectural chalk canvas and intensifies on interactive targets.
 */
export function TargetCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState(false);

  const rawX = useMotionValue(-300);
  const rawY = useMotionValue(-300);
  const x = useSpring(rawX, { stiffness: 180, damping: 28, mass: 0.6 });
  const y = useSpring(rawY, { stiffness: 180, damping: 28, mass: 0.6 });

  useEffect(() => {
    const coarse = window.matchMedia?.("(pointer: coarse)").matches;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (coarse || reduced) return;
    setEnabled(true);

    const onMove = (e: MouseEvent) => {
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      setVisible(true);
      const target = e.target as HTMLElement | null;
      setActive(Boolean(target?.closest("a, button, input, .tilt-3d, .deck-stage")));
    };
    const onLeave = () => setVisible(false);

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [rawX, rawY]);

  if (!enabled) return null;

  return (
    <motion.div
      className={`spotlight-aura${active ? " active" : ""}`}
      aria-hidden="true"
      style={{
        x,
        y,
        opacity: visible ? 1 : 0,
      }}
    />
  );
}
