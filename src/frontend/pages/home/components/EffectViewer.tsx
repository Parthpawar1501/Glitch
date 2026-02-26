import { useState, useEffect, useCallback, useRef } from "react";
import {
  applyEffectToUrl,
  EFFECTS,
  EFFECT_MAP,
  type EffectId,
} from "../../../lib/effects";

export interface ViewerPhoto {
  id: string;
  requestId: string;
  originalUrl: string;
  glitchedUrl: string | null;
  currentEffect: EffectId;
  timestamp: string;
  isProcessing: boolean;
}

interface EffectViewerProps {
  photo: ViewerPhoto;
  onClose: () => void;
  onLog?: (message: string) => void;
}

const EFFECT_IDS: EffectId[] = EFFECTS.map((e) => e.id);

export function EffectViewer({ photo, onClose, onLog }: EffectViewerProps) {
  const [currentEffect, setCurrentEffect] = useState<EffectId>(
    photo.currentEffect,
  );
  const [displayUrl, setDisplayUrl] = useState<string>(
    photo.glitchedUrl || photo.originalUrl,
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const cacheRef = useRef<Map<string, string>>(new Map());

  // Seed cache
  useEffect(() => {
    if (photo.glitchedUrl && photo.currentEffect !== "original") {
      cacheRef.current.set(photo.currentEffect, photo.glitchedUrl);
    }
    cacheRef.current.set("original", photo.originalUrl);
  }, [photo]);

  // Apply effect
  useEffect(() => {
    if (currentEffect === "original") {
      setDisplayUrl(photo.originalUrl);
      setIsProcessing(false);
      return;
    }

    const cached = cacheRef.current.get(currentEffect);
    if (cached) {
      setDisplayUrl(cached);
      setIsProcessing(false);
      return;
    }

    setIsProcessing(true);
    let cancelled = false;

    applyEffectToUrl(photo.originalUrl, currentEffect)
      .then((url) => {
        if (cancelled) return;
        cacheRef.current.set(currentEffect, url);
        setDisplayUrl(url);
        setIsProcessing(false);
      })
      .catch(() => {
        if (cancelled) return;
        setDisplayUrl(photo.originalUrl);
        setIsProcessing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentEffect, photo.originalUrl]);

  const cycleEffect = useCallback(
    (dir: 1 | -1) => {
      const idx = EFFECT_IDS.indexOf(currentEffect);
      const next =
        EFFECT_IDS[(idx + dir + EFFECT_IDS.length) % EFFECT_IDS.length];
      setCurrentEffect(next);
      setShowOriginal(false);
      onLog?.(`Viewer → ${EFFECT_MAP[next]?.name || next}`);
    },
    [currentEffect, onLog],
  );

  // Keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        cycleEffect(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        cycleEffect(-1);
      } else if (e.key === " ") {
        e.preventDefault();
        setShowOriginal((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, cycleEffect]);

  // Click outside
  const onOverlayClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === overlayRef.current) onClose();
    },
    [onClose],
  );

  // Download
  const handleDownload = useCallback(() => {
    const url = showOriginal ? photo.originalUrl : displayUrl;
    const label = showOriginal ? "original" : currentEffect;
    const filename = `glitch_${label}_${photo.requestId.slice(0, 8)}.jpg`;
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onLog?.(`Downloaded ${filename}`);
  }, [showOriginal, displayUrl, currentEffect, photo, onLog]);

  const meta = EFFECT_MAP[currentEffect];
  const effectIdx = EFFECT_IDS.indexOf(currentEffect);
  const shownUrl = showOriginal ? photo.originalUrl : displayUrl;

  return (
    <div
      ref={overlayRef}
      onClick={onOverlayClick}
      className="fixed inset-0 z-50 flex flex-col bg-black/95 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
    >
      {/* Top bar */}
      <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-white/5">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-lg" style={{ color: meta?.color }}>
            {meta?.icon || "◉"}
          </span>
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span
                className="text-sm font-semibold"
                style={{ color: showOriginal ? undefined : meta?.color }}
              >
                {showOriginal ? "Original" : meta?.name || "Original"}
              </span>
              <span className="text-xs text-white/30 tabular-nums">
                {effectIdx + 1} / {EFFECT_IDS.length}
              </span>
            </div>
            <p className="text-xs text-white/40 truncate">
              {showOriginal
                ? "Viewing raw capture"
                : meta?.description || "No processing"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Toggle original */}
          <button
            onClick={() => setShowOriginal((p) => !p)}
            className={[
              "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border",
              showOriginal
                ? "bg-white/10 border-white/15 text-white"
                : "border-white/8 text-white/50 hover:text-white/80 hover:bg-white/5",
            ].join(" ")}
          >
            {showOriginal ? "Showing Raw" : "Show Raw"}
          </button>

          {/* Download */}
          <button
            onClick={handleDownload}
            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-white/8 text-white/50 hover:text-white/80 hover:bg-white/5 transition-colors"
          >
            Download
          </button>

          {/* Close */}
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-white/8 text-white/50 hover:text-white hover:bg-white/5 transition-colors"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      {/* Image area */}
      <div className="flex-1 relative flex items-center justify-center overflow-hidden">
        {/* Prev / Next arrows */}
        <button
          onClick={() => cycleEffect(-1)}
          className="absolute left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-black/60 border border-white/8 flex items-center justify-center text-white/60 hover:text-white hover:bg-black/80 transition-colors"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        <button
          onClick={() => cycleEffect(1)}
          className="absolute right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-black/60 border border-white/8 flex items-center justify-center text-white/60 hover:text-white hover:bg-black/80 transition-colors"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>

        {/* Processing spinner */}
        {isProcessing && (
          <div className="absolute inset-0 flex items-center justify-center z-10 bg-black/40">
            <div className="flex flex-col items-center gap-3">
              <div className="w-9 h-9 rounded-full border-2 border-primary/20 border-t-primary animate-spinner" />
              <span className="text-xs font-medium text-primary">
                Processing {meta?.name || "effect"}...
              </span>
            </div>
          </div>
        )}

        {/* Image */}
        <img
          src={shownUrl}
          alt={`Photo with ${currentEffect} effect`}
          className={[
            "max-w-full max-h-full object-contain select-none transition-opacity duration-200",
            isProcessing ? "opacity-30" : "opacity-100",
          ].join(" ")}
          draggable={false}
        />

        {/* Original label */}
        {showOriginal && !isProcessing && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2">
            <div className="px-4 py-1.5 rounded-full bg-black/70 border border-white/10 backdrop-blur-sm">
              <span className="text-xs font-medium text-white/70">
                Original capture
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom effect strip */}
      <div className="flex-shrink-0 border-t border-white/5">
        <div className="flex items-center gap-1.5 px-4 py-3 overflow-x-auto scrollbar-hide">
          {EFFECTS.map((effect) => {
            const isActive = effect.id === currentEffect;
            return (
              <button
                key={effect.id}
                onClick={() => {
                  setCurrentEffect(effect.id);
                  setShowOriginal(false);
                  onLog?.(`Viewer → ${effect.name}`);
                }}
                className={[
                  "flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border",
                  isActive
                    ? "border-opacity-30"
                    : "border-transparent text-white/30 hover:text-white/60 hover:bg-white/5",
                ].join(" ")}
                style={
                  isActive
                    ? {
                        color: effect.color,
                        borderColor: `color-mix(in srgb, ${effect.color} 30%, transparent)`,
                        backgroundColor: `color-mix(in srgb, ${effect.color} 8%, transparent)`,
                      }
                    : undefined
                }
              >
                <span className="text-sm leading-none">{effect.icon}</span>
                <span className="hidden sm:inline">{effect.name}</span>
              </button>
            );
          })}
        </div>

        {/* Keyboard hints */}
        <div className="flex items-center justify-center gap-6 px-4 pb-3 text-[11px] text-white/20">
          <span>← → effects</span>
          <span>Space toggle raw</span>
          <span>Esc close</span>
        </div>
      </div>
    </div>
  );
}
