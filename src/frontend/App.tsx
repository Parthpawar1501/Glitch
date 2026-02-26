import { useState, useEffect, createContext, useContext } from "react";
import { useMentraAuth } from "@mentra/react";
import HomePage from "./pages/home/HomePage";

interface EffectContextValue {
  glassesEffect: string;
  setGlassesEffect: (id: string) => void;
}

const EffectContext = createContext<EffectContextValue>({
  glassesEffect: "original",
  setGlassesEffect: () => {},
});

export function useGlassesEffect() {
  return useContext(EffectContext);
}

export default function App() {
  const { userId, isLoading, error, isAuthenticated } = useMentraAuth();
  const [glassesEffect, setGlassesEffect] = useState("original");

  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-9 h-9 rounded-full border-2 border-primary/20 border-t-primary animate-spinner" />
          <p className="text-sm text-muted-foreground">Connecting...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center p-8 max-w-sm">
          <div className="w-11 h-11 rounded-xl bg-destructive/10 flex items-center justify-center mx-auto mb-4">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-destructive"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <h2 className="text-base font-semibold text-foreground mb-1.5">
            Connection Failed
          </h2>
          <p className="text-sm text-destructive/80 mb-3">{error}</p>
          <p className="text-xs text-muted-foreground">
            Open this page from MentraOS on your glasses.
          </p>
        </div>
      </div>
    );
  }

  return (
    <EffectContext.Provider value={{ glassesEffect, setGlassesEffect }}>
      <div className="font-sans bg-background text-foreground min-h-screen">
        <HomePage userId={userId || ""} />
      </div>
    </EffectContext.Provider>
  );
}
