import type { User } from "../session/User";
import type { EffectId } from "./EffectManager";

export interface StoredPhoto {
  requestId: string;
  buffer: Buffer;
  timestamp: Date;
  userId: string;
  mimeType: string;
  filename: string;
  size: number;
  /** The glitch effect that was active when this photo was captured */
  activeEffect: EffectId;
}

interface SSEWriter {
  write: (data: string) => void;
  userId: string;
  close: () => void;
}

/**
 * PhotoManager — captures, stores, and broadcasts photos for a single user.
 *
 * Each photo is tagged with the glitch effect that was active at capture time
 * so the frontend can apply the correct distortion client-side.
 */
export class PhotoManager {
  private photos: Map<string, StoredPhoto> = new Map();
  private sseClients: Set<SSEWriter> = new Set();

  constructor(private user: User) {}

  /**
   * Capture a photo from the glasses and store + broadcast it.
   * @param activeEffect — the effect to tag on this capture (defaults to user's current effect)
   */
  async takePhoto(activeEffect?: EffectId): Promise<void> {
    const session = this.user.appSession;
    if (!session) throw new Error("No active glasses session");

    const effect = activeEffect ?? this.user.effects.getCurrentEffect();

    const photo = await session.camera.requestPhoto();

    const stored: StoredPhoto = {
      requestId: photo.requestId,
      buffer: photo.buffer,
      timestamp: photo.timestamp,
      userId: this.user.userId,
      mimeType: photo.mimeType,
      filename: photo.filename,
      size: photo.size,
      activeEffect: effect,
    };

    this.photos.set(photo.requestId, stored);
    this.broadcastPhoto(stored);
    console.log(
      `🌀 Photo captured for ${this.user.userId} (${photo.size} bytes, effect: ${effect})`,
    );
  }

  /** Push a photo to all connected SSE clients */
  broadcastPhoto(photo: StoredPhoto): void {
    const base64Data = photo.buffer.toString("base64");
    const payload = JSON.stringify({
      requestId: photo.requestId,
      timestamp: photo.timestamp.getTime(),
      mimeType: photo.mimeType,
      filename: photo.filename,
      size: photo.size,
      userId: photo.userId,
      activeEffect: photo.activeEffect,
      base64: base64Data,
      dataUrl: `data:${photo.mimeType};base64,${base64Data}`,
    });

    for (const client of this.sseClients) {
      try {
        client.write(payload);
      } catch {
        this.sseClients.delete(client);
      }
    }
  }

  getPhoto(requestId: string): StoredPhoto | undefined {
    return this.photos.get(requestId);
  }

  /** All photos for this user, sorted newest-first */
  getAll(): StoredPhoto[] {
    return Array.from(this.photos.values()).sort(
      (a, b) => b.timestamp.getTime() - a.timestamp.getTime(),
    );
  }

  /** The full photos map (used by SSE to send history on connect) */
  getAllMap(): Map<string, StoredPhoto> {
    return this.photos;
  }

  removeAll(): void {
    this.photos.clear();
  }

  addSSEClient(client: SSEWriter): void {
    this.sseClients.add(client);
  }

  removeSSEClient(client: SSEWriter): void {
    this.sseClients.delete(client);
  }

  /** Tear down — clear photos and SSE clients */
  destroy(): void {
    this.photos.clear();
    this.sseClients.clear();
  }
}
