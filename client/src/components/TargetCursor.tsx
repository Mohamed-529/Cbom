import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";

/**
 * Precision telemetry reticle cursor (anti-slop: GPU transform-only,
 * automatically disabled on coarse pointers and prefers-reduced-motion).
 */
export function TargetCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);
  const ringX = useSpring(rawX, { stiffness: 420, damping: 32, mass: 0.45 });
  const ringY = useSpring(rawY, { stiffness: 420, damping: 32, mass: 0.45 });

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
      setHovered(Boolean(target?.closest("a, button, input, [role='button'], .tilt-3d")));
    };
    const onLeave = () => setVisible(false);
    const onDown = () => setPressed(true);
    const onUp = () => setPressed(false);

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
    };
  }, [rawX, rawY]);

  if (!enabled) return null;

  return (
    <>
      <motion.div
        className={`cursor-ring${hovered ? " hovered" : ""}${pressed ? " pressed" : ""}`}
        aria-hidden="true"
        style={{
          x: ringX,
          y: ringY,
          opacity: visible ? 1 : 0,
        }}
      />
      <motion.div
        className={`cursor-dot${hovered ? " hovered" : ""}`}
        aria-hidden="true"
        style={{
          x: rawX,
          y: rawY,
          opacity: visible ? 1 : 0,
        }}
      />
    </>
  );
}
