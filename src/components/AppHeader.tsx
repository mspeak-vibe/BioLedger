"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { db } from "@/lib/instant-db";
import { useBioLedger } from "@/contexts/bioledger-context";
import { useDemoMode } from "@/contexts/demo-mode-context";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const profileBadgeClass = "max-w-[220px] truncate text-sm font-semibold text-orange-500 sm:max-w-xs";

export function AppHeader() {
  const { authLoading, user, authError, dataLoading, profileDisplayName } = useBioLedger();
  const { isDemo, enterDemo, exitDemo } = useDemoMode();

  if (authError) {
    return (
      <div className="space-y-3 border-b border-border pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">BioLedger</h1>
          <p className="mt-1 text-sm text-muted-foreground">FinOps for Nutrition</p>
        </div>
        <div className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <p>{authError}</p>
          {(authError.includes("NEXT_PUBLIC_INSTANT_APP_ID") || authError.toLowerCase().includes("app id")) && (
            <p className="mt-2 text-xs text-destructive/90">
              Add <code className="text-xs">NEXT_PUBLIC_INSTANT_APP_ID</code> to <code className="text-xs">.env.local</code> and
              restart the dev server.
            </p>
          )}
        </div>
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className="flex flex-col gap-2 border-b border-border pb-4 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">BioLedger</h1>
          <p className="mt-1 text-sm text-muted-foreground">FinOps for Nutrition</p>
        </div>
        <p className="text-sm text-muted-foreground">Connecting…</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">BioLedger</h1>
        <p className="mt-1 text-sm text-muted-foreground">FinOps for Nutrition</p>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 sm:justify-end">
        {user ? (
          <>
            <span className={profileBadgeClass} title={profileDisplayName ?? user.email ?? undefined}>
              {profileDisplayName ?? user.email}
            </span>
            {dataLoading && <span className="text-xs text-muted-foreground">Syncing…</span>}
            <Button
              size="sm"
              variant="outline"
              type="button"
              onClick={() => {
                db.auth.signOut();
              }}
            >
              Sign out
            </Button>
          </>
        ) : isDemo ? (
          <>
            <span className={profileBadgeClass}>DEMO</span>
            <Button size="sm" variant="outline" type="button" onClick={() => exitDemo()}>
              Exit demo
            </Button>
          </>
        ) : (
          <div className="group relative inline-block text-left">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="gap-1 pr-2"
              aria-haspopup="menu"
            >
              Sign in
              <ChevronDown className="size-3.5 shrink-0 opacity-60" aria-hidden />
            </Button>
            <div
              className={cn(
                "absolute right-0 top-full z-50 pt-1",
                "hidden group-hover:block group-focus-within:block"
              )}
              role="menu"
              aria-label="Sign in options"
            >
              <div
                className={cn(
                  "min-w-[10rem] rounded-md border border-border p-1 shadow-lg",
                  "bg-card text-card-foreground"
                )}
              >
                <Link
                  href="/"
                  role="menuitem"
                  className="block rounded-sm px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground"
                  onClick={() => enterDemo()}
                >
                  Demo
                </Link>
                <Link
                  href="/login"
                  role="menuitem"
                  className="block rounded-sm px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground"
                >
                  My Account
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
