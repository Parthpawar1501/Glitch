import { useState } from "react";
import { Card, Button, Input } from "../../../components/ui";

interface AudioControlsProps {
  userId: string;
  onLog: (message: string) => void;
}

export function AudioControls({ userId, onLog }: AudioControlsProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakText, setSpeakText] = useState("");

  const handleSpeak = async () => {
    if (!speakText.trim()) {
      onLog("Please enter text to speak");
      return;
    }

    try {
      const response = await fetch("/api/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: speakText, userId }),
      });

      const data = await response.json();

      if (response.ok) {
        onLog(`Speaking: "${speakText}"`);
        setIsSpeaking(true);
        setTimeout(() => setIsSpeaking(false), 2000);
        setSpeakText("");
      } else {
        onLog(`Error: ${data.error}`);
      }
    } catch (error) {
      onLog(`Failed to speak: ${error}`);
    }
  };

  return (
    <Card className="gap-0 p-0 overflow-hidden">
      <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border">
        <div className="relative flex items-center justify-center w-7 h-7">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={
              isSpeaking
                ? "text-magenta animate-pulse"
                : "text-muted-foreground"
            }
          >
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
          </svg>
        </div>
        <span className="text-sm font-semibold text-foreground">
          Text-to-Speech
        </span>
        {isSpeaking && (
          <div className="flex items-center gap-1.5 ml-auto">
            <div className="flex items-end gap-[3px] h-3.5">
              {[0.6, 1, 0.7, 0.9, 0.5].map((h, i) => (
                <div
                  key={i}
                  className="w-[3px] rounded-full bg-magenta animate-pulse"
                  style={{
                    height: `${h * 100}%`,
                    animationDelay: `${i * 80}ms`,
                  }}
                />
              ))}
            </div>
            <span className="text-xs font-medium text-magenta">Speaking</span>
          </div>
        )}
      </div>

      <div className="flex gap-2 p-3">
        <Input
          value={speakText}
          onChange={(e) => setSpeakText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSpeak()}
          placeholder="Type something to speak on glasses..."
          className="h-9 text-sm"
        />
        <Button
          size="sm"
          onClick={handleSpeak}
          disabled={!speakText.trim()}
          className="shrink-0 h-9 px-4"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          </svg>
          <span className="hidden sm:inline">
            {isSpeaking ? "Speaking..." : "Speak"}
          </span>
        </Button>
      </div>
    </Card>
  );
}
