import { Card, CardContent, ScrollArea } from "../../../components/ui";

export interface Log {
  id: number;
  message: string;
  time: string;
}

interface SystemLogsProps {
  logs: Log[];
}

export function SystemLogs({ logs }: SystemLogsProps) {
  return (
    <Card>
      <CardContent className="pt-4">
        <ScrollArea className="h-72">
          {logs.length === 0 ? (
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
                <polyline points="4 17 10 11 4 5" />
                <line x1="12" x2="20" y1="19" y2="19" />
              </svg>
              <p className="text-sm text-muted-foreground">
                No system logs yet
              </p>
            </div>
          ) : (
            <div className="space-y-px font-mono text-[13px] pr-3">
              {logs.map((log, index) => {
                const isError =
                  log.message.toLowerCase().includes("error") ||
                  log.message.toLowerCase().includes("failed");
                const isConnection = log.message
                  .toLowerCase()
                  .includes("connected");
                const isDisconnect =
                  log.message.toLowerCase().includes("disconnect") ||
                  log.message.toLowerCase().includes("reconnect");
                const isEffect = log.message.toLowerCase().includes("effect");
                const isCapture =
                  log.message.toLowerCase().includes("photo") ||
                  log.message.toLowerCase().includes("capture");

                let messageColor = "text-foreground/70";
                if (isError) messageColor = "text-red";
                else if (isConnection) messageColor = "text-green";
                else if (isDisconnect) messageColor = "text-orange";
                else if (isEffect) messageColor = "text-magenta";
                else if (isCapture) messageColor = "text-cyan";

                return (
                  <div
                    key={log.id}
                    className="flex items-start gap-3 px-3 py-1.5 rounded-md animate-slide-down hover:bg-accent/50 transition-colors"
                  >
                    <span className="shrink-0 w-5 text-right text-xs tabular-nums text-muted-foreground/30 select-none leading-5">
                      {logs.length - index}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground/50 tabular-nums leading-5">
                      {log.time}
                    </span>
                    <span className="text-muted-foreground/30 leading-5 select-none">
                      →
                    </span>
                    <span
                      className={`text-xs leading-5 break-words min-w-0 ${messageColor}`}
                    >
                      {log.message}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
