import { useRef, useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RotateCcw, Check, Pen, Download } from "lucide-react";

interface Props {
  onSave: (dataUrl: string) => void;
  onClear?: () => void;
  savedUrl?: string | null;
}

export default function SignaturePad({ onSave, onClear, savedUrl }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drawing, setDrawing] = useState(false);
  const [hasMark, setHasMark] = useState(false);
  const [saved, setSaved] = useState(false);
  const lastPos = useRef<{ x: number; y: number } | null>(null);

  const getCtx = () => {
    const c = canvasRef.current;
    if (!c) return null;
    const ctx = c.getContext("2d");
    if (!ctx) return null;
    return { c, ctx };
  };

  // Init canvas
  useEffect(() => {
    const r = getCtx();
    if (!r) return;
    const { c, ctx } = r;
    // Set display size
    const rect = c.getBoundingClientRect();
    c.width = rect.width * window.devicePixelRatio;
    c.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    ctx.strokeStyle = "#1a1a2e";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, []);

  const getXY = (e: React.MouseEvent | React.TouchEvent, c: HTMLCanvasElement) => {
    const rect = c.getBoundingClientRect();
    if ("touches" in e) {
      const t = e.touches[0];
      return { x: t.clientX - rect.left, y: t.clientY - rect.top };
    }
    return { x: (e as React.MouseEvent).clientX - rect.left, y: (e as React.MouseEvent).clientY - rect.top };
  };

  const startDraw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const r = getCtx();
    if (!r) return;
    const { c, ctx } = r;
    const pos = getXY(e, c);
    setDrawing(true);
    setSaved(false);
    lastPos.current = pos;
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  }, []);

  const draw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    if (!drawing) return;
    const r = getCtx();
    if (!r) return;
    const { c, ctx } = r;
    const pos = getXY(e, c);
    if (lastPos.current) {
      ctx.beginPath();
      ctx.moveTo(lastPos.current.x, lastPos.current.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    }
    lastPos.current = pos;
    setHasMark(true);
  }, [drawing]);

  const endDraw = useCallback(() => {
    setDrawing(false);
    lastPos.current = null;
  }, []);

  const clear = () => {
    const r = getCtx();
    if (!r) return;
    const { c, ctx } = r;
    ctx.clearRect(0, 0, c.width / window.devicePixelRatio, c.height / window.devicePixelRatio);
    setHasMark(false);
    setSaved(false);
    onClear?.();
  };

  const save = () => {
    const c = canvasRef.current;
    if (!c || !hasMark) return;
    // Export as PNG with white bg
    const offscreen = document.createElement("canvas");
    offscreen.width = c.width;
    offscreen.height = c.height;
    const ctx2 = offscreen.getContext("2d")!;
    ctx2.fillStyle = "#ffffff";
    ctx2.fillRect(0, 0, offscreen.width, offscreen.height);
    ctx2.drawImage(c, 0, 0);
    const dataUrl = offscreen.toDataURL("image/png");
    onSave(dataUrl);
    setSaved(true);
  };

  return (
    <div className="space-y-3">
      {/* Saved preview */}
      <AnimatePresence>
        {savedUrl && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="rounded-2xl overflow-hidden flex items-center justify-center"
            style={{
              background: "#ffffff",
              border: "2px solid rgba(34,197,94,0.5)",
              boxShadow: "0 0 0 4px rgba(34,197,94,0.08)",
              minHeight: "70px",
              padding: "8px 16px",
            }}
          >
            <img
              src={savedUrl}
              alt="Signature"
              style={{
                maxHeight: "60px",
                maxWidth: "100%",
                objectFit: "contain",
                display: "block",
                imageRendering: "crisp-edges",
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Canvas pad */}
      <div
        className="relative rounded-2xl overflow-hidden select-none"
        style={{
          background: "#f8f9ff",
          border: "2px solid rgba(59,130,246,0.35)",
          boxShadow: "inset 0 2px 8px rgba(0,0,0,0.06), 0 0 0 4px rgba(59,130,246,0.06)",
        }}
      >
        {/* Guide line */}
        <div
          className="absolute inset-x-6 pointer-events-none"
          style={{
            top: "65%",
            borderTop: "1px dashed rgba(59,130,246,0.3)",
          }}
        />
        {/* Pen hint */}
        {!hasMark && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none gap-1"
            style={{ color: "rgba(100,120,180,0.4)" }}
          >
            <Pen className="w-6 h-6" />
            <span className="text-[11px] font-semibold">இங்கே கையொப்பம் இடுங்க</span>
            <span className="text-[9px]">Sign here</span>
          </div>
        )}
        <canvas
          ref={canvasRef}
          style={{
            width: "100%",
            height: "120px",
            display: "block",
            touchAction: "none",
            cursor: "crosshair",
          }}
          onMouseDown={startDraw}
          onMouseMove={draw}
          onMouseUp={endDraw}
          onMouseLeave={endDraw}
          onTouchStart={startDraw}
          onTouchMove={draw}
          onTouchEnd={endDraw}
        />
      </div>

      {/* Controls */}
      <div className="flex gap-2">
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={clear}
          className="flex-1 h-11 rounded-xl flex items-center justify-center gap-2 font-semibold text-sm"
          style={{
            background: "rgba(239,68,68,0.1)",
            border: "1px solid rgba(239,68,68,0.3)",
            color: "#f87171",
          }}
        >
          <RotateCcw className="w-4 h-4" />
          Clear / அழி
        </motion.button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={save}
          disabled={!hasMark}
          className="flex-[2] h-11 rounded-xl flex items-center justify-center gap-2 font-bold text-sm text-white"
          style={{
            background: hasMark
              ? saved
                ? "linear-gradient(135deg,#059669,#22c55e)"
                : "linear-gradient(135deg,#1d4ed8,#3b82f6)"
              : "rgba(59,130,246,0.2)",
            boxShadow: hasMark ? "0 6px 20px rgba(59,130,246,0.3)" : "none",
            opacity: hasMark ? 1 : 0.5,
          }}
        >
          {saved ? (
            <><Check className="w-4 h-4" /> Saved ✓</>
          ) : (
            <><Download className="w-4 h-4" /> Save Signature</>
          )}
        </motion.button>
      </div>
    </div>
  );
}
