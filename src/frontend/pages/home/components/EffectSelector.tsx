import { useState, useEffect, useRef, useCallback } from "react";
import {
  EFFECTS,
  EFFECT_MAP,
  generateEffectPreview,
  type EffectId,
} from "../../../lib/effects";

interface EffectSelectorProps {
  activeEffect: EffectId;
  onSelectEffect: (id: EffectId) => void;
  previewSource: string | null;
  glassesConnected?: boolean;
}

export function EffectSelector({
  activeEffect,
  onSelectEffect,
  previewSource,
  glassesConnected = false,
}: EffectSelectorProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);
  const [previews, setPreviews] = useState<Record<string, string>>({});

  // Generate preview thumbnails when source available
  useEffect(() => {
    if (!previewSource) return;
    let cancelled = false;

    (async () => {
      const results: Record<string, string> = {};
      for (const effect of EFFECTS) {
        if (cancelled) return;
        try {
          results[effect.id] = await generateEffectPreview(
            previewSource,
            effect.id,
            80,
          );
        } catch {}
      }
      if (!cancelled) setPreviews(results);
    })();

    return () => {
      cancelled = true;
    };
  }, [previewSource]);

  // Scroll active into view
  useEffect(() => {
    activeRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [activeEffect]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const idx = EFFECTS.findIndex((eff) => eff.id === activeEffect);
      if (e.key === "ArrowRight") {
        e.preventDefault();
        onSelectEffect(EFFECTS[(idx + 1) % EFFECTS.length].id);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        onSelectEffect(EFFECTS[(idx - 1 + EFFECTS.length) % EFFECTS.length].id);
      }
    },
    [activeEffect, onSelectEffect],
  );

  const activeIndex = EFFECTS.findIndex((e) => e.id === activeEffect);
  const activeMeta = EFFECT_MAP[activeEffect];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-base"
            style={{
              backgroundColor: `color-mix(in oklch, ${activeMeta?.color || "#888"}, transparent 88%)`,
            }}
          >
            <span style={{ color: activeMeta?.color }}>{activeMeta?.icon}</span>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-semibold text-foreground">
                {activeMeta?.name || "Original"}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {activeIndex + 1} / {EFFECTS.length}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {activeMeta?.description}
            </p>
          </div>
        </div>

        {glassesConnected && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green/10 border border-green/20">
            <div className="w-1.5 h-1.5 rounded-full bg-green animate-pulse" />
            <span className="text-xs font-medium text-green">Synced</span>
          </div>
        )}
      </div>

      {/* Scrollable effect strip */}
      <div
        ref={scrollRef}
        className="effect-strip flex gap-2 overflow-x-auto pb-1 -mx-1 px-1"
        role="listbox"
        aria-label="Visual effects"
        onKeyDown={handleKeyDown}
      >
        {EFFECTS.map((effect) => {
          const isActive = effect.id === activeEffect;
          const preview = previews[effect.id];

          return (
            <button
              key={effect.id}
              ref={isActive ? activeRef : undefined}
              role="option"
              aria-selected={isActive}
              onClick={() => onSelectEffect(effect.id)}
              className={[
                "group relative flex-shrink-0 rounded-xl overflow-hidden transition-all duration-200 outline-none",
                "focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                isActive
                  ? "ring-2 ring-offset-1 ring-offset-background"
                  : "ring-1 ring-border hover:ring-foreground/15",
              ].join(" ")}
              style={
                isActive
                  ? { ["--tw-ring-color" as string]: effect.color }
                  : undefined
              }
            >
              {/* Preview image or icon fallback */}
              <div className="w-20 h-14 bg-surface-2 relative">
                {preview ? (
                  <img
                    src={preview}
                    alt=""
                    className={[
                      "w-full h-full object-cover transition-all duration-200",
                      isActive
                        ? ""
                        : "brightness-[0.6] group-hover:brightness-[0.8]",
                    ].join(" ")}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <span
                      className={[
                        "text-xl transition-opacity",
                        isActive
                          ? "opacity-100"
                          : "opacity-40 group-hover:opacity-60",
                      ].join(" ")}
                      style={{ color: effect.color }}
                    >
                      {effect.icon}
                    </span>
                  </div>
                )}

                {/* Active dot */}
                {isActive && (
                  <div className="absolute top-1.5 right-1.5">
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: effect.color }}
                    />
                  </div>
                )}
              </div>

              {/* Label */}
              <div
                className={[
                  "px-2 py-1.5 text-center transition-colors",
                  isActive
                    ? "bg-surface-3"
                    : "bg-surface-1 group-hover:bg-surface-2",
                ].join(" ")}
              >
                <span
                  className={[
                    "block text-[11px] font-semibold tracking-wide leading-none",
                    isActive
                      ? ""
                      : "text-muted-foreground group-hover:text-foreground/70",
                  ].join(" ")}
                  style={isActive ? { color: effect.color } : undefined}
                >
                  {effect.name}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
