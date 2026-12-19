import { useCallback, useEffect, useRef, useState } from "react";
import type { Point, Stroke } from "../../types";

export const BRUSH_COLORS = ["#241C17", "#E4485F", "#F97316", "#2F9E6E", "#2563EB", "#7C3AED", "#B45309"];
export const BRUSH_SIZES = [3, 6, 12];

const clamp = (n: number) => Math.max(0, Math.min(1, n));

function drawStroke(ctx: CanvasRenderingContext2D, stroke: Stroke, width: number, height: number) {
  if (stroke.points.length === 0) return;
  ctx.save();
  ctx.globalCompositeOperation = stroke.eraser ? "destination-out" : "source-over";
  ctx.strokeStyle = stroke.color;
  ctx.lineWidth = stroke.size;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  const first = stroke.points[0];
  ctx.moveTo(first.x * width, first.y * height);
  if (stroke.points.length === 1) {
    ctx.lineTo(first.x * width + 0.1, first.y * height + 0.1);
  } else {
    for (let i = 1; i < stroke.points.length; i++) {
      const p = stroke.points[i];
      ctx.lineTo(p.x * width, p.y * height);
    }
  }
  ctx.stroke();
  ctx.restore();
}

export function DrawingCanvas({
  strokes,
  canDraw,
  color,
  size,
  eraser,
  onStroke,
}: {
  strokes: Stroke[];
  canDraw: boolean;
  color: string;
  size: number;
  eraser: boolean;
  onStroke: (stroke: Stroke) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const currentRef = useRef<Stroke | null>(null);
  const lastSentRef = useRef(0);
  const [dims, setDims] = useState({ w: 320, h: 240 });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      setDims({ w: Math.max(1, Math.round(rect.width)), h: Math.max(1, Math.round(rect.height)) });
    };
    update();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
    const targetW = Math.round(dims.w * dpr);
    const targetH = Math.round(dims.h * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, dims.w, dims.h);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, dims.w, dims.h);
    for (const stroke of strokes) drawStroke(ctx, stroke, dims.w, dims.h);
    if (currentRef.current) drawStroke(ctx, currentRef.current, dims.w, dims.h);
  }, [strokes, dims]);

  useEffect(() => {
    paint();
  }, [paint]);

  const pointFrom = (event: React.PointerEvent<HTMLCanvasElement>): Point => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: clamp((event.clientX - rect.left) / Math.max(1, rect.width)),
      y: clamp((event.clientY - rect.top) / Math.max(1, rect.height)),
    };
  };

  const start = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canDraw) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const point = pointFrom(event);
    currentRef.current = {
      id: `s_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      color,
      size: eraser ? size * 2.4 : size,
      eraser,
      points: [point],
    };
    lastSentRef.current = 0;
    paint();
  };

  const move = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canDraw || !currentRef.current) return;
    event.preventDefault();
    currentRef.current.points.push(pointFrom(event));
    paint();
    const now = Date.now();
    if (now - lastSentRef.current > 110 && currentRef.current) {
      lastSentRef.current = now;
      onStroke({ ...currentRef.current, points: [...currentRef.current.points] });
    }
  };

  const end = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canDraw || !currentRef.current) return;
    event.preventDefault();
    const finished = currentRef.current;
    currentRef.current = null;
    if (finished.points.length) onStroke({ ...finished, points: [...finished.points] });
  };

  return (
    <div
      ref={wrapRef}
      className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-line bg-white shadow-card"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full"
        style={{ touchAction: "none", cursor: canDraw ? "crosshair" : "default" }}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onPointerLeave={(e) => {
          if (currentRef.current && e.buttons === 0) end(e);
        }}
        aria-label="Drawing canvas"
        role="img"
      />
      {!strokes.length && !canDraw && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="rounded-full bg-cream-100 px-3 py-1.5 text-[10px] font-bold text-ink-400">
            Waiting for the first stroke…
          </span>
        </div>
      )}
    </div>
  );
}
