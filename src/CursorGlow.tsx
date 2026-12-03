import { useEffect, useRef } from "react";

export default function CursorGlow() {
  const dot = useRef<HTMLSpanElement>(null);
  const halo = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduced.matches) return;
    let targetX = 0,
      targetY = 0,
      glowX = 0,
      glowY = 0,
      frame = 0,
      visible = false;
    const update = () => {
      glowX += (targetX - glowX) * 0.22;
      glowY += (targetY - glowY) * 0.22;
      if (halo.current)
        halo.current.style.transform = `translate3d(${glowX}px, ${glowY}px, 0) translate(-50%, -50%)`;
      frame = requestAnimationFrame(update);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      targetX = event.clientX;
      targetY = event.clientY;
      if (!visible) {
        visible = true;
        glowX = targetX;
        glowY = targetY;
        document.documentElement.classList.add("custom-cursor-active");
      }
      if (dot.current)
        dot.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%)`;
      const text = (event.target as Element).closest?.(
        'input, textarea, [contenteditable="true"]',
      );
      document.documentElement.classList.toggle("cursor-over-text", !!text);
      document.documentElement.classList.toggle(
        "cursor-over-action",
        !text &&
          !!(event.target as Element).closest?.(
            'button, a, select, [role="button"]',
          ),
      );
    };
    const hide = () => {
      visible = false;
      document.documentElement.classList.remove(
        "custom-cursor-active",
        "cursor-over-action",
        "cursor-over-text",
      );
    };
    const visibility = () => {
      if (document.hidden) hide();
    };
    const out = (event: PointerEvent) => {
      if (!event.relatedTarget) hide();
    };
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerout", out);
    document.addEventListener("visibilitychange", visibility);
    frame = requestAnimationFrame(update);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerout", out);
      document.removeEventListener("visibilitychange", visibility);
      hide();
    };
  }, []);
  return (
    <>
      <span ref={halo} className="cursor-halo" aria-hidden="true" />
      <span ref={dot} className="cursor-dot" aria-hidden="true" />
    </>
  );
}
