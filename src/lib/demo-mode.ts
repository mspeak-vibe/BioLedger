/** Session flag: user chose "Demo" from the sign-in menu (local-only, cleared on account sign-in). */
export const DEMO_SESSION_KEY = "bioledger-demo";

export const DEMO_SESSION_EVENT = "bioledger-demo-change";

export function clearDemoSession(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(DEMO_SESSION_KEY);
  window.dispatchEvent(new Event(DEMO_SESSION_EVENT));
}

export function readDemoSession(): boolean {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(DEMO_SESSION_KEY) === "1";
}
