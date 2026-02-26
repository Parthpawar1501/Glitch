import { useState, useEffect, useCallback, useRef } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../../components/ui";
import { useGlassesEffect } from "../../App";
import { EffectSelector } from "./components/EffectSelector";
import {
  GlitchGallery,
  type GlitchPhoto,
  type ProcessedPhoto,
} from "./components/GlitchGallery";
import { EffectViewer, type ViewerPhoto } from "./components/EffectViewer";
import { AudioControls } from "./components/AudioControls";
import {
  TranscriptionFeed,
  type Transcription,
} from "./components/TranscriptionFeed";
import { SystemLogs, type Log } from "./components/SystemLogs";
import type { EffectId } from "../../lib/effects";

interface HomePageProps {
  userId: string;
}

export default function HomePage({ userId }: HomePageProps) {
  const { setGlassesEffect } = useGlassesEffect();
  const [photos, setPhotos] = useState<GlitchPhoto[]>([]);
  const [transcriptions, setTranscriptions] = useState<Transcription[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [activeEffect, setActiveEffect] = useState<EffectId>("original");
  const [viewerPhoto, setViewerPhoto] = useState<ViewerPhoto | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const logIdCounter = useRef(Date.now());

  const addLog = useCallback((message: string) => {
    setLogs((prev) =>
      [
        {
          id: logIdCounter.current++,
          message,
          time: new Date().toLocaleTimeString(),
        },
        ...prev,
      ].slice(0, 30),
    );
  }, []);

  const previewSource =
    photos.length > 0 ? photos[photos.length - 1].originalUrl : null;

  // SSE: Photo Stream
  useEffect(() => {
    let es: EventSource | null = null;
    let timer: ReturnType<typeof setTimeout>;

    const connect = () => {
      try {
        es = new EventSource(
          `/api/photo-stream?userId=${encodeURIComponent(userId)}`,
        );
        es.onopen = () => {
          setIsConnected(true);
          addLog("Connected to photo stream");
        };
        es.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === "connected") return;
            const photoEffect: EffectId =
              data.activeEffect || activeEffect || "original";
            setPhotos((prev) => {
              if (prev.some((p) => p.requestId === data.requestId)) return prev;
              addLog(`Photo captured — ${photoEffect.toUpperCase()}`);
              return [
                {
                  id: data.requestId,
                  requestId: data.requestId,
                  originalUrl: data.dataUrl,
                  activeEffect: photoEffect,
                  timestamp: new Date(data.timestamp).toLocaleTimeString(),
                  rawTimestamp: data.timestamp,
                },
                ...prev,
              ].slice(0, 12);
            });
          } catch {}
        };
        es.onerror = () => {
          setIsConnected(false);
          addLog("Photo stream disconnected, reconnecting...");
          es?.close();
          timer = setTimeout(connect, 3000);
        };
      } catch {
        addLog("Failed to connect to photo stream");
      }
    };

    connect();
    return () => {
      es?.close();
      clearTimeout(timer);
    };
  }, [addLog, userId]);

  // SSE: Effect Stream
  useEffect(() => {
    let es: EventSource | null = null;
    let timer: ReturnType<typeof setTimeout>;

    const connect = () => {
      try {
        es = new EventSource(
          `/api/effect-stream?userId=${encodeURIComponent(userId)}`,
        );
        es.onopen = () => addLog("Connected to effect stream");
        es.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === "connected" && data.effectId) {
              setActiveEffect(data.effectId as EffectId);
              setGlassesEffect(data.effectId);
              return;
            }
            if (data.type === "effect-change" && data.effectId) {
              setActiveEffect(data.effectId as EffectId);
              setGlassesEffect(data.effectId);
              addLog(`Glasses → ${data.name || data.effectId}`);
            }
          } catch {}
        };
        es.onerror = () => {
          addLog("Effect stream reconnecting...");
          es?.close();
          timer = setTimeout(connect, 3000);
        };
      } catch {
        addLog("Failed to connect to effect stream");
      }
    };

    connect();
    return () => {
      es?.close();
      clearTimeout(timer);
    };
  }, [addLog, userId, setGlassesEffect]);

  // SSE: Transcription Stream
  useEffect(() => {
    let es: EventSource | null = null;
    let idCounter = Date.now();
    let timer: ReturnType<typeof setTimeout>;

    const connect = () => {
      try {
        es = new EventSource(
          `/api/transcription-stream?userId=${encodeURIComponent(userId)}`,
        );
        es.onopen = () => addLog("Connected to transcription stream");
        es.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === "connected") return;
            setTranscriptions((prev) => {
              const entry = {
                id: idCounter++,
                text: data.text,
                time: new Date(data.timestamp).toLocaleTimeString(),
                isFinal: data.isFinal,
              };
              if (data.isFinal) {
                if (prev.length > 0 && !prev[0].isFinal) {
                  const updated = [...prev];
                  updated[0] = { ...updated[0], ...entry, id: updated[0].id };
                  return updated.slice(0, 15);
                }
                return [entry, ...prev].slice(0, 15);
              } else {
                if (prev.length === 0 || prev[0].isFinal) {
                  return [entry, ...prev].slice(0, 15);
                }
                const updated = [...prev];
                updated[0] = { ...updated[0], ...entry, id: updated[0].id };
                return updated;
              }
            });
          } catch {}
        };
        es.onerror = () => {
          addLog("Transcription stream reconnecting...");
          es?.close();
          timer = setTimeout(connect, 3000);
        };
      } catch {
        addLog("Failed to connect to transcription stream");
      }
    };

    connect();
    return () => {
      es?.close();
      clearTimeout(timer);
    };
  }, [addLog, userId]);

  const handleSelectEffect = useCallback(
    (effectId: EffectId) => {
      setActiveEffect(effectId);
      addLog(`Effect → ${effectId.toUpperCase()}`);
      fetch("/api/set-effect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, effectId }),
      }).catch(() => {});
    },
    [userId, addLog],
  );

  const handleViewPhoto = useCallback((photo: ProcessedPhoto) => {
    setViewerPhoto({
      id: photo.id,
      requestId: photo.requestId,
      originalUrl: photo.originalUrl,
      glitchedUrl: photo.glitchedUrl,
      currentEffect: photo.currentEffect,
      timestamp: photo.timestamp,
      isProcessing: photo.isProcessing,
    });
  }, []);

  const handleCloseViewer = useCallback(() => {
    setViewerPhoto(null);
  }, []);

  return (
    <>
      <div className="max-w-5xl mx-auto px-4 md:px-6 py-6 space-y-8">
        {/* Header */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-primary"
                >
                  <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                  <circle cx="12" cy="13" r="3" />
                </svg>
              </div>
              <div
                className={[
                  "absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-background",
                  isConnected ? "bg-green" : "bg-muted-foreground/30",
                ].join(" ")}
              />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-foreground leading-none">
                GLITCH
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Reality Distortion Engine
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div
              className={[
                "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border",
                isConnected
                  ? "border-green/20 text-green bg-green/5"
                  : "border-border text-muted-foreground bg-card",
              ].join(" ")}
            >
              <div
                className={[
                  "w-1.5 h-1.5 rounded-full",
                  isConnected
                    ? "bg-green animate-pulse"
                    : "bg-muted-foreground/40",
                ].join(" ")}
              />
              {isConnected ? "Live" : "Offline"}
            </div>
            <div className="px-2.5 py-1.5 rounded-lg text-xs text-muted-foreground border border-border bg-card font-mono tabular-nums">
              {userId?.substring(0, 8)}…
            </div>
          </div>
        </header>

        {/* Effect Selector */}
        <section className="rounded-xl border border-border bg-card p-4">
          <EffectSelector
            activeEffect={activeEffect}
            onSelectEffect={handleSelectEffect}
            previewSource={previewSource}
            glassesConnected={isConnected}
          />
        </section>

        {/* Gallery */}
        <section>
          <GlitchGallery
            photos={photos}
            onViewPhoto={handleViewPhoto}
            onLog={addLog}
          />
        </section>

        {/* Audio Controls */}
        <section>
          <AudioControls userId={userId} onLog={addLog} />
        </section>

        {/* Transcriptions & Logs */}
        <section>
          <Tabs defaultValue="transcriptions">
            <TabsList className="w-full">
              <TabsTrigger value="transcriptions" className="flex-1 gap-1.5">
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
                  <path d="M2 10v3" />
                  <path d="M6 6v11" />
                  <path d="M10 3v18" />
                  <path d="M14 8v7" />
                  <path d="M18 5v13" />
                  <path d="M22 10v3" />
                </svg>
                Transcriptions
                {transcriptions.length > 0 && (
                  <span className="text-[11px] text-muted-foreground">
                    ({transcriptions.length})
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="logs" className="flex-1 gap-1.5">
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
                  <polyline points="4 17 10 11 4 5" />
                  <line x1="12" x2="20" y1="19" y2="19" />
                </svg>
                System Logs
                {logs.length > 0 && (
                  <span className="text-[11px] text-muted-foreground">
                    ({logs.length})
                  </span>
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="transcriptions">
              <TranscriptionFeed transcriptions={transcriptions} />
            </TabsContent>

            <TabsContent value="logs">
              <SystemLogs logs={logs} />
            </TabsContent>
          </Tabs>
        </section>

        {/* Footer */}
        <footer className="flex items-center justify-center pb-4">
          <p className="text-xs text-muted-foreground/40">
            GLITCH v1.0 · MentraOS
          </p>
        </footer>
      </div>

      {viewerPhoto && (
        <EffectViewer
          photo={viewerPhoto}
          onClose={handleCloseViewer}
          onLog={addLog}
        />
      )}
    </>
  );
}
