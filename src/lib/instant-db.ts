import { init } from "@instantdb/react";
import schema from "../../instant.schema";

const appId = process.env.NEXT_PUBLIC_INSTANT_APP_ID;

if (!appId) {
  throw new Error("Missing NEXT_PUBLIC_INSTANT_APP_ID");
}

export const db = init({
  appId,
  schema,
  /** Syncs auth cookies with Next.js so sessions complete reliably in the App Router. */
  firstPartyPath: "/api/instant",
});
