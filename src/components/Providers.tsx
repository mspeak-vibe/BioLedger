"use client";

import type { ReactNode } from "react";
import { BioLedgerProvider } from "@/contexts/bioledger-context";
import { DemoModeProvider } from "@/contexts/demo-mode-context";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <DemoModeProvider>
      <BioLedgerProvider>{children}</BioLedgerProvider>
    </DemoModeProvider>
  );
}
