import type { AppSession } from "@mentra/sdk";
import type { User } from "../session/User";
import { EFFECT_META } from "./EffectManager";

/**
 * All supported touchpad gestures on the glasses.
 */
export const GESTURES = [
  "single_tap",
  "double_tap",
  "triple_tap",
  "long_press",
  "forward_swipe",
  "backward_swipe",
  "up_swipe",
  "down_swipe",
] as const;

export type GestureName = (typeof GESTURES)[number];

/**
 * InputManager — handles all physical input from the glasses (buttons + touchpad).
 *
 * GLITCH mappings:
 *   • Single tap / button press  → capture photo with current effect
 *   • Double tap                 → capture photo as ORIGINAL (bypass effect)
 *   • Forward swipe              → next effect  (+ TTS announcement)
 *   • Backward swipe             → prev effect  (+ TTS announcement)
 *   • Up swipe                   → jump to ORIGINAL effect
 *   • Down swipe                 → jump to random effect
 *   • Long press                 → announce current effect via TTS
 */
export class InputManager {
  constructor(private user: User) {}

  /** Wire up all button and touch listeners on the glasses session */
  setup(session: AppSession): void {
    this.setupButtons(session);
    this.setupTouch(session);
  }

  /** Button press handlers */
  private setupButtons(session: AppSession): void {
    session.events.onButtonPress(async (button) => {
      console.log(
        `[Button] ${this.user.userId}: ${button.buttonId} (${button.pressType})`,
      );

      if (button.pressType === "long") {
        // Long press — announce current effect
        await this.announceCurrentEffect();
        return;
      }

      // Quick press — take a photo with the current effect
      const effect = this.user.effects.getCurrentEffect();
      console.log(`🌀 Capturing with effect: ${effect}`);
      await this.user.photo.takePhoto(effect);
    });
  }

  /** Touchpad gesture handlers */
  private setupTouch(session: AppSession): void {
    // ─── Single tap: capture with current effect ───
    session.events.onTouchEvent("single_tap", async () => {
      const effect = this.user.effects.getCurrentEffect();
      console.log(
        `[Touch] ${this.user.userId}: single_tap → capture (${effect})`,
      );
      await this.user.photo.takePhoto(effect);
    });

    // ─── Double tap: capture as ORIGINAL (bypass effect) ───
    session.events.onTouchEvent("double_tap", async () => {
      console.log(
        `[Touch] ${this.user.userId}: double_tap → capture (original)`,
      );
      await this.user.photo.takePhoto("original");
    });

    // ─── Triple tap: reserved ───
    session.events.onTouchEvent("triple_tap", () => {
      console.log(`[Touch] ${this.user.userId}: triple_tap`);
    });

    // ─── Long press: announce current effect ───
    session.events.onTouchEvent("long_press", async () => {
      console.log(`[Touch] ${this.user.userId}: long_press → announce effect`);
      await this.announceCurrentEffect();
    });

    // ─── Forward swipe: next effect ───
    session.events.onTouchEvent("forward_swipe", async () => {
      const newEffect = this.user.effects.nextEffect();
      const meta = EFFECT_META[newEffect];
      const idx = this.user.effects.getCurrentIndex() + 1;
      const total = this.user.effects.getTotal();
      console.log(
        `[Touch] ${this.user.userId}: forward_swipe → ${meta.name} (${idx}/${total})`,
      );
      await this.safeSpeak(`${meta.name}`);
    });

    // ─── Backward swipe: previous effect ───
    session.events.onTouchEvent("backward_swipe", async () => {
      const newEffect = this.user.effects.prevEffect();
      const meta = EFFECT_META[newEffect];
      const idx = this.user.effects.getCurrentIndex() + 1;
      const total = this.user.effects.getTotal();
      console.log(
        `[Touch] ${this.user.userId}: backward_swipe → ${meta.name} (${idx}/${total})`,
      );
      await this.safeSpeak(`${meta.name}`);
    });

    // ─── Up swipe: jump to ORIGINAL ───
    session.events.onTouchEvent("up_swipe", async () => {
      console.log(`[Touch] ${this.user.userId}: up_swipe → reset to ORIGINAL`);
      this.user.effects.setEffect("original");
      await this.safeSpeak("Original");
    });

    // ─── Down swipe: random effect ───
    session.events.onTouchEvent("down_swipe", async () => {
      const { EFFECT_IDS } = await import("./EffectManager");
      // Pick a random effect that isn't the current one
      const current = this.user.effects.getCurrentEffect();
      const others = EFFECT_IDS.filter((e) => e !== current);
      const random = others[Math.floor(Math.random() * others.length)];
      this.user.effects.setEffect(random);
      const meta = EFFECT_META[random];
      console.log(
        `[Touch] ${this.user.userId}: down_swipe → random: ${meta.name}`,
      );
      await this.safeSpeak(`Random: ${meta.name}`);
    });
  }

  /** Announce the full current effect name + description via TTS */
  private async announceCurrentEffect(): Promise<void> {
    const effect = this.user.effects.getCurrentEffect();
    const meta = EFFECT_META[effect];
    const idx = this.user.effects.getCurrentIndex() + 1;
    const total = this.user.effects.getTotal();
    await this.safeSpeak(
      `Effect ${idx} of ${total}: ${meta.name}. ${meta.description}`,
    );
  }

  /** Speak text without crashing if no audio session available */
  private async safeSpeak(text: string): Promise<void> {
    try {
      await this.user.audio.speak(text);
    } catch (err) {
      console.warn(`[InputManager] TTS failed for ${this.user.userId}:`, err);
    }
  }
}
