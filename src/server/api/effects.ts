import type { Context } from "hono";
import { streamSSE } from "hono/streaming";
import { sessions } from "../manager/SessionManager";
import { EFFECT_IDS, EFFECT_META, type EffectId } from "../manager/EffectManager";

/** GET /effects — list all available effects with metadata */
export function listEffects(c: Context) {
  const effects = EFFECT_IDS.map((id, index) => ({
    id,
    index,
    ...EFFECT_META[id],
  }));
  return c.json({ effects, total: effects.length });
}

/** GET /current-effect — get the user's currently selected effect */
export function getCurrentEffect(c: Context) {
  const userId = c.req.query("userId");
  if (!userId) return c.json({ error: "userId is required" }, 400);

  const user = sessions.get(userId);
  if (!user) return c.json({ error: `No user for ${userId}` }, 404);

  const effectId = user.effects.getCurrentEffect();
  const meta = EFFECT_META[effectId];

  return c.json({
    effectId,
    name: meta.name,
    icon: meta.icon,
    description: meta.description,
    index: user.effects.getCurrentIndex(),
    total: user.effects.getTotal(),
    userId,
  });
}

/** POST /set-effect — set the user's current effect by id */
export async function setEffect(c: Context) {
  const { userId, effectId } = await c.req.json();

  if (!userId) return c.json({ error: "userId is required" }, 400);
  if (!effectId) return c.json({ error: "effectId is required" }, 400);

  const user = sessions.get(userId);
  if (!user) return c.json({ error: `No user for ${userId}` }, 404);

  const success = user.effects.setEffect(effectId as EffectId);
  if (!success) {
    return c.json(
      { error: `Unknown effect: ${effectId}. Valid effects: ${EFFECT_IDS.join(", ")}` },
      400,
    );
  }

  const current = user.effects.getCurrentEffect();
  const meta = EFFECT_META[current];

  // Announce via TTS on glasses if session is active
  if (user.appSession) {
    try {
      await user.audio.speak(meta.name);
    } catch {
      // TTS is best-effort
    }
  }

  return c.json({
    success: true,
    effectId: current,
    name: meta.name,
    icon: meta.icon,
    description: meta.description,
    index: user.effects.getCurrentIndex(),
    total: user.effects.getTotal(),
    userId,
  });
}

/** POST /next-effect — advance to the next effect */
export async function nextEffect(c: Context) {
  const { userId } = await c.req.json();
  if (!userId) return c.json({ error: "userId is required" }, 400);

  const user = sessions.get(userId);
  if (!user) return c.json({ error: `No user for ${userId}` }, 404);

  const effectId = user.effects.nextEffect();
  const meta = EFFECT_META[effectId];

  if (user.appSession) {
    try {
      await user.audio.speak(meta.name);
    } catch {}
  }

  return c.json({
    success: true,
    effectId,
    name: meta.name,
    index: user.effects.getCurrentIndex(),
    total: user.effects.getTotal(),
    userId,
  });
}

/** POST /prev-effect — go back to the previous effect */
export async function prevEffect(c: Context) {
  const { userId } = await c.req.json();
  if (!userId) return c.json({ error: "userId is required" }, 400);

  const user = sessions.get(userId);
  if (!user) return c.json({ error: `No user for ${userId}` }, 404);

  const effectId = user.effects.prevEffect();
  const meta = EFFECT_META[effectId];

  if (user.appSession) {
    try {
      await user.audio.speak(meta.name);
    } catch {}
  }

  return c.json({
    success: true,
    effectId,
    name: meta.name,
    index: user.effects.getCurrentIndex(),
    total: user.effects.getTotal(),
    userId,
  });
}

/** GET /effect-stream — SSE for real-time effect change notifications */
export function effectStream(c: Context) {
  const userId = c.req.query("userId");
  if (!userId) return c.json({ error: "userId is required" }, 400);

  const user = sessions.get(userId);
  if (!user) return c.json({ error: `No user for ${userId}` }, 404);

  console.log(`[SSE Effect] Client connected for user: ${userId}`);

  return streamSSE(c, async (stream) => {
    const client = {
      write: (data: string) => stream.writeSSE({ data }),
      userId,
      close: () => stream.close(),
    };

    user.effects.addSSEClient(client);

    // Send the current effect state immediately on connect
    const effectId = user.effects.getCurrentEffect();
    const meta = EFFECT_META[effectId];

    await stream.writeSSE({
      data: JSON.stringify({
        type: "connected",
        effectId,
        name: meta.name,
        icon: meta.icon,
        description: meta.description,
        index: user.effects.getCurrentIndex(),
        total: user.effects.getTotal(),
        userId,
      }),
    });

    stream.onAbort(() => {
      console.log(`[SSE Effect] Client disconnected for user: ${userId}`);
      user.effects.removeSSEClient(client);
    });

    // Keep alive
    while (true) {
      await stream.sleep(30000);
    }
  });
}
