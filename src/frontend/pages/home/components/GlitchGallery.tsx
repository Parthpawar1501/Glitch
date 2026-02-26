import { useState, useEffect, useCallback, useRef, memo } from "react";
import {
  applyEffectToUrl,
  EFFECT_MAP,
  EFFECTS,
  type EffectId,
} from "../../../lib/effects";

// ─── Types ──────────────────────────────────────────────────────────────────

export interface GlitchPhoto {
  id: string;
  requestId: string;
  originalUrl: string;
  activeEffect: EffectId;
  timestamp: string;
  rawTimestamp: number;
}

interface ProcessedPhoto extends GlitchPhoto {
  glitchedUrl: string | null;
  isProcessing: boolean;
  currentEffect: EffectId;
}

interface GlitchGalleryProps {
  photos: GlitchPhoto[];
  onViewPhoto?: (photo: ProcessedPhoto) => void;
  onLog?: (message: string) => void;
}

// ─── Constants ──────────────────────────────────────────────────────────────

const EFFECT_IDS: EffectId[] = EFFECTS.map((e) => e.id);

// ─── Chevron icons ──────────────────────────────────────────────────────────

function ChevronLeft() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

// ─── Photo Card ─────────────────────────────────────────────────────────────

interface PhotoCardProps {
  photo: ProcessedPhoto;
  onCycleEffect: (photoId: string, direction: 1 | -1) => void;
  onViewPhoto?: (photo: ProcessedPhoto) => void;
}

const PhotoCard = memo(function PhotoCard({
  photo,
  onCycleEffect,
  onViewPhoto,
}: PhotoCardProps) {
  const effectMeta = EFFECT_MAP[photo.currentEffect];
  const displayUrl = photo.glitchedUrl || photo.originalUrl;
  const effectIndex = EFFECT_IDS.indexOf(photo.currentEffect);

  return (
    <div className="group rounded-xl overflow-hidden bg-card border border-border animate-photo-in transition-colors hover:border-foreground/10">
      {/* Image */}
      <div
        className="relative aspect-[4/3] cursor-pointer overflow-hidden bg-surface-2"
        onClick={() => onViewPhoto?.(photo)}
      >
        <img
          src={displayUrl}
          alt={`Captured at ${photo.timestamp}`}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          loading="lazy"
        />

        {/* Processing overlay */}
        {photo.isProcessing && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-2.5">
              <div className="w-7 h-7 rounded-full border-2 border-primary/20 border-t-primary animate-spinner" />
              <span className="text-xs font-medium text-primary">
                Processing...
              </span>
            </div>
          </div>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none" />

        {/* Bottom info on hover */}
        <div className="absolute inset-x-0 bottom-0 px-3 pb-2.5 pt-8 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
          <div className="flex items-center justify-between">
            <span className="text-xs text-white/80 font-medium">
              {photo.timestamp}
            </span>
            <span className="text-[11px] text-white/50">Click to expand</span>
          </div>
        </div>

        {/* Original thumbnail on hover */}
        {photo.currentEffect !== "original" && (
          <div className="absolute top-2.5 left-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <div className="w-10 h-10 rounded-lg overflow-hidden border-2 border-white/30 shadow-lg">
              <img
                src={photo.originalUrl}
                alt="Original"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        )}
      </div>

      {/* Effect control bar */}
      <div className="flex items-center gap-1 px-2 py-2 bg-card">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onCycleEffect(photo.id, -1);
          }}
          className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          aria-label="Previous effect"
        >
          <ChevronLeft />
        </button>

        <div className="flex-1 flex items-center justify-center gap-2 min-w-0 px-1">
          <span className="text-sm" style={{ color: effectMeta?.color }}>
            {effectMeta?.icon}
          </span>
          <span
            className="text-xs font-semibold tracking-wide truncate"
            style={{ color: effectMeta?.color }}
          >
            {effectMeta?.name || "ORIGINAL"}
          </span>
          <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
            {effectIndex + 1}/{EFFECT_IDS.length}
          </span>
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onCycleEffect(photo.id, 1);
          }}
          className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          aria-label="Next effect"
        >
          <ChevronRight />
        </button>
      </div>
    </div>
  );
});

// ─── Empty State ────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex flex-col items-center justify-center py-20 px-6">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-5">
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-primary"
          >
            <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
            <circle cx="12" cy="13" r="3" />
          </svg>
        </div>
        <h3 className="text-base font-semibold text-foreground mb-1.5">
          No captures yet
        </h3>
        <p className="text-sm text-muted-foreground text-center max-w-xs leading-relaxed mb-6">
          Tap the right temple on your glasses to take a photo. Each capture
          gets processed through the active visual effect.
        </p>
        <div className="flex items-center gap-6 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <kbd className="px-1.5 py-0.5 rounded bg-surface-2 border border-border text-[11px] font-mono">
              TAP
            </kbd>
            <span>Capture</span>
          </div>
          <div className="flex items-center gap-2">
            <kbd className="px-1.5 py-0.5 rounded bg-surface-2 border border-border text-[11px] font-mono">
              SWIPE
            </kbd>
            <span>Change effect</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Gallery ───────────────────────────────────────────────────────────

export function GlitchGallery({
  photos,
  onViewPhoto,
  onLog,
}: GlitchGalleryProps) {
  const [processedPhotos, setProcessedPhotos] = useState<
    Map<string, ProcessedPhoto>
  >(new Map());
  const processingRef = useRef<Set<string>>(new Set());

  // Process incoming photos
  useEffect(() => {
    for (const photo of photos) {
      const key = `${photo.id}:${photo.activeEffect}`;
      const existing = processedPhotos.get(photo.id);

      if (
        existing &&
        existing.currentEffect === photo.activeEffect &&
        existing.glitchedUrl
      )
        continue;
      if (processingRef.current.has(key)) continue;

      processingRef.current.add(key);

      setProcessedPhotos((prev) => {
        const next = new Map(prev);
        next.set(photo.id, {
          ...photo,
          glitchedUrl:
            existing?.currentEffect === photo.activeEffect
              ? existing.glitchedUrl
              : null,
          isProcessing: photo.activeEffect !== "original",
          currentEffect: photo.activeEffect,
        });
        return next;
      });

      if (photo.activeEffect === "original") {
        setProcessedPhotos((prev) => {
          const next = new Map(prev);
          const cur = next.get(photo.id);
          if (cur) {
            next.set(photo.id, {
              ...cur,
              glitchedUrl: photo.originalUrl,
              isProcessing: false,
            });
          }
          return next;
        });
        processingRef.current.delete(key);
      } else {
        applyEffectToUrl(photo.originalUrl, photo.activeEffect)
          .then((resultUrl) => {
            setProcessedPhotos((prev) => {
              const next = new Map(prev);
              const cur = next.get(photo.id);
              if (cur && cur.currentEffect === photo.activeEffect) {
                next.set(photo.id, {
                  ...cur,
                  glitchedUrl: resultUrl,
                  isProcessing: false,
                });
              }
              return next;
            });
          })
          .catch(() => {
            setProcessedPhotos((prev) => {
              const next = new Map(prev);
              const cur = next.get(photo.id);
              if (cur) {
                next.set(photo.id, {
                  ...cur,
                  glitchedUrl: photo.originalUrl,
                  isProcessing: false,
                });
              }
              return next;
            });
          })
          .finally(() => processingRef.current.delete(key));
      }
    }
  }, [photos]);

  // Cycle effect on a photo
  const handleCycleEffect = useCallback(
    (photoId: string, direction: 1 | -1) => {
      setProcessedPhotos((prev) => {
        const next = new Map(prev);
        const photo = next.get(photoId);
        if (!photo) return prev;

        const currentIndex = EFFECT_IDS.indexOf(photo.currentEffect);
        const newIndex =
          (currentIndex + direction + EFFECT_IDS.length) % EFFECT_IDS.length;
        const newEffect = EFFECT_IDS[newIndex];
        const meta = EFFECT_MAP[newEffect];

        onLog?.(`Effect → ${meta?.name || newEffect}`);

        next.set(photoId, {
          ...photo,
          currentEffect: newEffect,
          isProcessing: newEffect !== "original",
          glitchedUrl: newEffect === "original" ? photo.originalUrl : null,
        });

        if (newEffect !== "original") {
          const key = `${photoId}:${newEffect}`;
          processingRef.current.add(key);

          applyEffectToUrl(photo.originalUrl, newEffect)
            .then((resultUrl) => {
              setProcessedPhotos((p) => {
                const m = new Map(p);
                const cur = m.get(photoId);
                if (cur && cur.currentEffect === newEffect) {
                  m.set(photoId, {
                    ...cur,
                    glitchedUrl: resultUrl,
                    isProcessing: false,
                  });
                }
                return m;
              });
            })
            .catch(() => {
              setProcessedPhotos((p) => {
                const m = new Map(p);
                const cur = m.get(photoId);
                if (cur) {
                  m.set(photoId, {
                    ...cur,
                    glitchedUrl: photo.originalUrl,
                    isProcessing: false,
                  });
                }
                return m;
              });
            })
            .finally(() => processingRef.current.delete(key));
        }

        return next;
      });
    },
    [onLog],
  );

  const orderedPhotos: ProcessedPhoto[] = photos
    .map((p) => processedPhotos.get(p.id))
    .filter((p): p is ProcessedPhoto => p != null);

  if (photos.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          <h2 className="text-sm font-semibold text-foreground">Captures</h2>
          <span className="text-xs text-muted-foreground">
            ({photos.length})
          </span>
        </div>
      </div>

      {/* Grid */}
      <div className="photo-grid">
        {orderedPhotos.map((photo) => (
          <PhotoCard
            key={photo.id}
            photo={photo}
            onCycleEffect={handleCycleEffect}
            onViewPhoto={onViewPhoto}
          />
        ))}
      </div>
    </div>
  );
}

export type { ProcessedPhoto };
