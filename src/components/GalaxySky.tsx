import { useEffect, useRef } from "react";

interface Star {
  x: number;
  y: number;
  z: number;
  r: number;
  p: number;
  s: number;
}

interface GalaxyParticle {
  r: number;
  th: number;
  s: number;
  h: number;
  o: number;
}

interface GalaxySkyProps {
  resolvedTheme: "dark" | "light";
}

export function GalaxySky({ resolvedTheme }: GalaxySkyProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<"dark" | "light">(resolvedTheme);

  useEffect(() => {
    themeRef.current = resolvedTheme;
  }, [resolvedTheme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery =
      typeof window !== "undefined" && window.matchMedia
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    let reducedMotion = motionQuery?.matches ?? false;

    let width = 0;
    let height = 0;
    let stars: Star[] = [];
    let galaxy: GalaxyParticle[] = [];
    let rafId = 0;

    const getStarTheme = () => {
      const computed = getComputedStyle(document.documentElement)
        .getPropertyValue("--star")
        .trim();
      const rgb = computed || (themeRef.current === "light" ? "90,70,170" : "255,255,255");
      const isLight = themeRef.current === "light" || rgb !== "255,255,255";
      return { rgb, isLight };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const starCount = Math.max(40, Math.round((width * height) / 7000));
      stars = Array.from({ length: starCount }, () => {
        const z = Math.random();
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          z,
          r: 0.3 + z * 1,
          p: Math.random() * Math.PI * 2,
          s: 0.4 + Math.random() * 0.8,
        };
      });

      galaxy = [];
      for (let i = 0; i < 1300; i++) {
        const isCore = i % 5 === 0;
        const r = isCore ? Math.pow(Math.random(), 2.2) * 0.22 : Math.pow(Math.random(), 0.75);
        const arm = i % 3;
        galaxy.push({
          r,
          th: arm * 2.094 + r * 5.4 + (Math.random() - 0.5) * (0.7 - r * 0.35),
          s: 0.5 + Math.random() * 1.2,
          h: r < 0.14 ? 42 : 218 + r * 115,
          o: Math.random(),
        });
      }
    };

    const drawFrame = (time: number) => {
      const { rgb, isLight } = getStarTheme();
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = isLight ? "source-over" : "lighter";

      for (const s of stars) {
        if (!reducedMotion) {
          s.y -= 0.01 + s.z * 0.025;
          if (s.y < -2) {
            s.y = height + 2;
            s.x = Math.random() * width;
          }
        }
        const alpha = (0.2 + 0.7 * s.z) * (0.65 + 0.35 * Math.sin((time / 1500) * s.s + s.p));
        ctx.fillStyle = `rgba(${rgb},${alpha.toFixed(3)})`;
        ctx.fillRect(s.x, s.y, s.r * 1.6, s.r * 1.6);
      }

      const radius = Math.min(width, height) * 0.62;
      const gx = width * 0.66;
      const gy = height * 0.34;
      const rot = time * 0.000017;
      const tilt = -0.38;
      const cosTilt = Math.cos(tilt);
      const sinTilt = Math.sin(tilt);

      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(tilt);
      ctx.scale(1, 0.42);
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
      grad.addColorStop(0, isLight ? `rgba(${rgb},.16)` : "rgba(255,214,170,.30)");
      grad.addColorStop(0.18, isLight ? `rgba(${rgb},.08)` : "rgba(150,110,255,.14)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
      ctx.restore();

      for (const p of galaxy) {
        const angle = p.th + rot;
        const x = Math.cos(angle) * p.r * radius;
        const y = Math.sin(angle) * p.r * radius * 0.42;
        const X = gx + x * cosTilt - y * sinTilt;
        const Y = gy + x * sinTilt + y * cosTilt;
        const alpha = (0.16 + 0.5 * (1 - p.r)) * (0.55 + 0.45 * p.o);
        ctx.fillStyle = isLight
          ? `rgba(${rgb},${(alpha * 0.7).toFixed(3)})`
          : `hsla(${p.h.toFixed(0)},85%,${p.r < 0.14 ? 82 : 68}%,${alpha.toFixed(3)})`;
        const size = p.s * (1.3 - p.r * 0.5);
        ctx.fillRect(X, Y, size, size);
      }

      ctx.globalCompositeOperation = "source-over";

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const handleResize = () => {
      resize();
      if (reducedMotion) {
        drawFrame(0);
      }
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (reducedMotion) {
        drawFrame(0);
      } else {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    resize();
    if (reducedMotion) {
      drawFrame(0);
    } else {
      rafId = window.requestAnimationFrame(drawFrame);
    }

    window.addEventListener("resize", handleResize);
    motionQuery?.addEventListener("change", handleMotionChange);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      motionQuery?.removeEventListener("change", handleMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-screen w-screen"
    />
  );
}
