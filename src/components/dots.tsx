"use client";

import { useEffect, useRef } from "react";

/* A fine dotted dither: small dots on a regular grid, switched on by an ordered (Bayer 8 × 8) threshold against a
   smooth field, so density reads as a soft gradient. In the hero the field drifts slowly, which makes the dither
   flow; it stands still when the reader prefers reduced motion, and pauses off screen. Decorative only. */

const BAYER = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21,
];
const threshold = (i: number, j: number) => (BAYER[(j & 7) * 8 + (i & 7)] + 0.5) / 64;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

export type DotKind = "hero" | "strip";

/** Density and share of gold at a point (u, v in 0..1) and time t (seconds), both in 0..1. */
function field(kind: DotKind, u: number, v: number, t: number): [number, number] {
  if (kind === "strip") return [0.75 * Math.pow(clamp(1 - v), 1.6), clamp((u - 0.55) / 0.45) * 0.7];
  const right = clamp((u - 0.05) / 0.95);
  const cx = 0.6 + 0.08 * Math.sin(t * 0.21);
  const cy = 0.5 + 0.1 * Math.cos(t * 0.17);
  const blob = clamp(1 - Math.hypot((u - cx) / 0.42, (v - cy) / 0.62));
  const wave = 0.5 + 0.5 * Math.sin(u * 7 + v * 4 - t * 0.9) * Math.cos(v * 5 - u * 2 + t * 0.6);
  const glow = clamp(1 - Math.hypot((u - 0.95) / 0.32, (v - 0.08) / 0.45)) * (0.85 + 0.15 * Math.sin(t * 0.7));
  const p = 0.3 * right + 0.7 * Math.pow(blob, 0.8) + 0.4 * glow + 0.28 * (wave - 0.5) * right;
  return [clamp(p), clamp(glow * 1.3)];
}

export function Dots({ kind, gap = 6, size = 1.3, className = "" }: { kind: DotKind; gap?: number; size?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const still = kind !== "hero" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0;
    let H = 0;
    let colors: [string, string] = ["#2fbf94", "#f2c94c"];
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const css = getComputedStyle(canvas);
      colors = [css.getPropertyValue("--dot-a").trim() || colors[0], css.getPropertyValue("--dot-b").trim() || colors[1]];
    };
    const draw = (t: number) => {
      ctx.clearRect(0, 0, W, H);
      const cols = Math.ceil(W / gap);
      const rows = Math.ceil(H / gap);
      const r = size / 2;
      const paths = [new Path2D(), new Path2D()];
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const [p, g] = field(kind, (i + 0.5) / cols, (j + 0.5) / rows, t);
          if (p <= threshold(i, j)) continue;
          const path = paths[g > threshold(i + 4, j + 2) ? 1 : 0];
          const x = i * gap + gap / 2;
          const y = j * gap + gap / 2;
          path.moveTo(x + r, y);
          path.arc(x, y, r, 0, Math.PI * 2);
        }
      }
      ctx.fillStyle = colors[0];
      ctx.fill(paths[0]);
      ctx.fillStyle = colors[1];
      ctx.fill(paths[1]);
    };

    let raf = 0;
    let last = 0;
    let visible = true;
    const t0 = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden || now - last < 1000 / 24) return;
      last = now;
      draw((now - t0) / 1000);
    };
    const redraw = () => {
      resize();
      draw((performance.now() - t0) / 1000);
    };
    redraw();
    if (!still) raf = requestAnimationFrame(loop);
    const ro = new ResizeObserver(redraw);
    ro.observe(canvas);
    const mo = new MutationObserver(redraw);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    io.observe(canvas);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      io.disconnect();
    };
  }, [kind, gap, size]);
  return <canvas ref={ref} aria-hidden className={`pointer-events-none block ${className}`} />;
}
