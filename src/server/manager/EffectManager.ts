import type { User } from "../session/User";

/**
 * All available glitch effects.
 * The order here defines the cycling order on the glasses touchpad.
 */
export const EFFECT_IDS = [
  "original",
  "pixel-sort",
  "rgb-shift",
  "scan-lines",
  "posterize",
  "thermal",
  "edge-glow",
  "vaporwave",
  "glitch-blocks",
  "noise-grain",
  "kaleidoscope",
] as const;

export type EffectId = (typeof EFFECT_IDS)[number];

/** Human-readable metadata for each effect */
export const EFFECT_META: Record<
  EffectId,
  { name: string; icon: string; description: string }
> = {
  original: {
    name: "ORIGINAL",
    icon: "◉",
    description: "No processing — raw capture",
  },
  "pixel-sort": {
    name: "PIXEL SORT",
    icon: "▥",
    description: "Sort pixels by luminance",
  },
  "rgb-shift": {
    name: "RGB SHIFT",
    icon: "◎",
    description: "Chromatic aberration",
  },
  "scan-lines": {
    name: "SCAN LINES",
    icon: "≡",
    description: "CRT monitor effect",
  },
  posterize: {
    name: "POSTERIZE",
    icon: "◧",
    description: "Reduced color palette",
  },
  thermal: {
    name: "THERMAL",
    icon: "◆",
    description: "Heat vision mapping",
  },
  "edge-glow": {
    name: "EDGE GLOW",
    icon: "◇",
    description: "Neon edge detection",
  },
  vaporwave: {
    name: "VAPORWAVE",
    icon: "♦",
    description: "A E S T H E T I C",
  },
  "glitch-blocks": {
    name: "GLITCH",
    icon: "▦",
    description: "Random block displacement",
  },
  "noise-grain": {
    name: "NOISE",
    icon: "░",
    description: "Analog film grain",
  },
  kaleidoscope: {
    name: "KALEIDOSCOPE",
    icon: "✦",
    description: "Mirror symmetry",
  },
};

interface SSEWriter {
  write: (data: string) => void;
  userId: string;
  close: () => void;
}

/**
 * EffectManager — tracks the currently-selected glitch effect for a user
 * and broadcasts changes to connected SSE clients (the web dashboard).
 *
 * Glasses gestures (forward/backward swipe) cycle through effects.
 * The web frontend can also set effects directly via the API.
 */
export class EffectManager {
  private currentIndex = 0;
  private sseClients: Set<SSEWriter> = new Set();

  constructor(private user: User) {}

  /** The currently active effect id */
  getCurrentEffect(): EffectId {
    return EFFECT_IDS[this.currentIndex];
  }

  /** Current index (useful for UI display like "3 / 11") */
  getCurrentIndex(): number {
    return this.currentIndex;
  }

  /** Total number of available effects */
  getTotal(): number {
    return EFFECT_IDS.length;
  }

  /** Advance to the next effect and broadcast the change */
  nextEffect(): EffectId {
    this.currentIndex = (this.currentIndex + 1) % EFFECT_IDS.length;
    this.broadcast();
    return this.getCurrentEffect();
  }

  /** Go back to the previous effect and broadcast the change */
  prevEffect(): EffectId {
    this.currentIndex =
      (this.currentIndex - 1 + EFFECT_IDS.length) % EFFECT_IDS.length;
    this.broadcast();
    return this.getCurrentEffect();
  }

  /** Jump to a specific effect by id */
  setEffect(id: EffectId): boolean {
    const idx = EFFECT_IDS.indexOf(id);
    if (idx === -1) return false;
    this.currentIndex = idx;
    this.broadcast();
    return true;
  }

  /** Push the current effect state to all connected SSE clients */
  private broadcast(): void {
    const effect = this.getCurrentEffect();
    const meta = EFFECT_META[effect];

    const payload = JSON.stringify({
      type: "effect-change",
      effectId: effect,
      name: meta.name,
      icon: meta.icon,
      description: meta.description,
      index: this.currentIndex,
      total: EFFECT_IDS.length,
      userId: this.user.userId,
      timestamp: Date.now(),
    });

    for (const client of this.sseClients) {
      try {
        client.write(payload);
      } catch {
        this.sseClients.delete(client);
      }
    }
  }

  /** Register an SSE client to receive effect change events */
  addSSEClient(client: SSEWriter): void {
    this.sseClients.add(client);
  }

  /** Unregister an SSE client */
  removeSSEClient(client: SSEWriter): void {
    this.sseClients.delete(client);
  }

  /** Tear down — drop all SSE clients */
  destroy(): void {
    this.sseClients.clear();
  }
}
