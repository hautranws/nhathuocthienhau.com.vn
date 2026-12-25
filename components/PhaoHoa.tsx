"use client";
import React, { useEffect, useRef } from "react";

// Pháo hoa nhẹ phía sau banner lễ hội. Tự dừng khi cuộn qua, khi chuyển tab,
// và không chạy nếu máy bật "giảm chuyển động".
const MAU = ["#ffd54a", "#7fd3ff", "#ff8fa3", "#ffffff", "#c7a6ff"];

export default function PhaoHoa() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    type Hat = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      t: number;
      m: string;
    };
    let hat: Hat[] = [];
    let khung = 0;
    let truoc = 0;
    let cho = 0;
    let thay = true;
    let w = 0;
    let h = 0;

    const doiCo = () => {
      const r = cv.getBoundingClientRect();
      const d = Math.min(window.devicePixelRatio || 1, 1.5);
      w = r.width;
      h = r.height;
      cv.width = w * d;
      cv.height = h * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };

    const no = () => {
      // Nổ ở hai bên, chừa phần giữa cho chữ và sản phẩm
      const ben = Math.random() < 0.5 ? 0.02 : 0.8;
      const x = w * (ben + Math.random() * 0.18);
      const y = h * (0.12 + Math.random() * 0.4);
      const m = MAU[Math.floor(Math.random() * MAU.length)];
      const n = w < 700 ? 26 : 44;
      for (let i = 0; i < n; i++) {
        const g = (i / n) * Math.PI * 2;
        const v = 60 + Math.random() * 70;
        hat.push({ x, y, vx: Math.cos(g) * v, vy: Math.sin(g) * v, t: 0, m });
      }
    };

    const ve = (luc: number) => {
      khung = 0;
      const dt = Math.min((luc - truoc) / 1000, 0.05);
      truoc = luc;
      cho -= dt;
      if (cho <= 0) {
        no();
        cho = 0.9 + Math.random() * 0.9;
      }
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = "round";
      ctx.lineWidth = 2;
      hat = hat.filter((p) => p.t < 1.5);
      for (const p of hat) {
        p.t += dt;
        p.vx *= 0.975;
        p.vy = p.vy * 0.975 + 26 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.globalAlpha = Math.max(0, 1 - p.t / 1.5) * 0.9;
        ctx.strokeStyle = p.m;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.1, p.y - p.vy * 0.1);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      chay();
    };
    const chay = () => {
      if (!khung && thay && !document.hidden) khung = requestAnimationFrame(ve);
    };

    doiCo();
    const xem = new IntersectionObserver(([e]) => {
      thay = e.isIntersecting;
      truoc = performance.now();
      chay();
    });
    xem.observe(cv);
    const tab = () => {
      truoc = performance.now();
      chay();
    };
    window.addEventListener("resize", doiCo);
    document.addEventListener("visibilitychange", tab);
    return () => {
      cancelAnimationFrame(khung);
      xem.disconnect();
      window.removeEventListener("resize", doiCo);
      document.removeEventListener("visibilitychange", tab);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
