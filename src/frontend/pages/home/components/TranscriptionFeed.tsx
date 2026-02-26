import { Card, CardContent, ScrollArea, Badge } from "../../../components/ui";

export interface Transcription {
  id: number;
  text: string;
  time: string;
  isFinal: boolean;
}

interface TranscriptionFeedProps {
  transcriptions: Transcription[];
}

export function TranscriptionFeed({ transcriptions }: TranscriptionFeedProps) {
  return (
    <Card>
      <CardContent className="pt-4">
        <ScrollArea className="h-72">
          {transcriptions.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-2 py-12">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-muted-foreground/40"
              >
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" x2="12" y1="19" y2="22" />
              </svg>
              <p className="text-sm text-muted-foreground">
                Listening for audio...
              </p>
            </div>
          ) : (
            <div className="space-y-2 pr-3">
              {transcriptions.map((t) => (
                <div
                  key={t.id}
                  className={[
                    "relative rounded-lg px-3 py-2.5 animate-slide-down border",
                    t.isFinal
                      ? "bg-card border-green/10"
                      : "bg-card border-cyan/10",
                  ].join(" ")}
                >
                  {/* Left accent bar */}
                  <div
                    className={[
                      "absolute left-0 top-2.5 bottom-2.5 w-[2px] rounded-full",
                      t.isFinal ? "bg-green/50" : "bg-cyan/30 animate-pulse",
                    ].join(" ")}
                  />

                  {/* Header */}
                  <div className="flex items-center gap-2 mb-1 pl-1.5">
                    <div
                      className={[
                        "w-1.5 h-1.5 rounded-full shrink-0",
                        t.isFinal ? "bg-green" : "bg-cyan animate-pulse",
                      ].join(" ")}
                    />
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {t.time}
                    </span>
                    <Badge
                      variant="secondary"
                      className={[
                        "text-[10px] h-[18px] px-1.5 font-medium",
                        t.isFinal
                          ? "bg-green/10 text-green border-green/15"
                          : "bg-cyan/10 text-cyan border-cyan/15",
                      ].join(" ")}
                    >
                      {t.isFinal ? "final" : "live"}
                    </Badge>
                  </div>

                  {/* Text */}
                  <p
                    className={[
                      "text-sm leading-relaxed pl-1.5",
                      t.isFinal
                        ? "text-foreground"
                        : "text-foreground/70 italic",
                    ].join(" ")}
                  >
                    {t.text}
                    {!t.isFinal && (
                      <span className="inline-block w-[2px] h-[14px] ml-0.5 bg-cyan/60 animate-pulse rounded-sm align-text-bottom" />
                    )}
                  </p>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
