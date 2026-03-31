import { createInstantRouteHandler } from "@instantdb/core";

const appId = process.env.NEXT_PUBLIC_INSTANT_APP_ID?.trim();

/** Avoid throwing at import time so `next build` succeeds when env is not set (e.g. misconfigured Vercel). */
export const POST =
  appId != null && appId !== ""
    ? createInstantRouteHandler({ appId }).POST
    : async function POST() {
        return Response.json(
          {
            ok: false,
            error:
              "InstantDB is not configured. Set NEXT_PUBLIC_INSTANT_APP_ID in your environment (e.g. Vercel project settings) and redeploy.",
          },
          { status: 503 }
        );
      };
