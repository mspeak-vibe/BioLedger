"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { DEMO_SESSION_EVENT, DEMO_SESSION_KEY, readDemoSession } from "@/lib/demo-mode";

type DemoModeContextValue = {
  isDemo: boolean;
  enterDemo: () => void;
  exitDemo: () => void;
};

const DemoModeContext = createContext<DemoModeContextValue | null>(null);

export function DemoModeProvider({ children }: { children: ReactNode }) {
  const [isDemo, setIsDemo] = useState(() =>
    typeof window !== "undefined" ? readDemoSession() : false
  );

  const sync = useCallback(() => {
    setIsDemo(readDemoSession());
  }, []);

  useEffect(() => {
    sync();
    const onStorage = (e: StorageEvent) => {
      if (e.key === DEMO_SESSION_KEY || e.key === null) sync();
    };
    const onCustom = () => sync();
    window.addEventListener("storage", onStorage);
    window.addEventListener(DEMO_SESSION_EVENT, onCustom);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(DEMO_SESSION_EVENT, onCustom);
    };
  }, [sync]);

  const enterDemo = useCallback(() => {
    sessionStorage.setItem(DEMO_SESSION_KEY, "1");
    setIsDemo(true);
    window.dispatchEvent(new Event(DEMO_SESSION_EVENT));
  }, []);

  const exitDemo = useCallback(() => {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    setIsDemo(false);
    window.dispatchEvent(new Event(DEMO_SESSION_EVENT));
  }, []);

  return (
    <DemoModeContext.Provider value={{ isDemo, enterDemo, exitDemo }}>
      {children}
    </DemoModeContext.Provider>
  );
}

export function useDemoMode(): DemoModeContextValue {
  const ctx = useContext(DemoModeContext);
  if (!ctx) {
    throw new Error("useDemoMode must be used within DemoModeProvider");
  }
  return ctx;
}
