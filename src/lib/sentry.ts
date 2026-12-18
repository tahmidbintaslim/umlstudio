// Shared Sentry options for browser and server. SDK v11 collects cookies, bodies and user info by default;
// this keeps the old no-PII baseline so Clerk cookies, diagram sources and AI prompts never leave the app.
import type { init } from "@sentry/nextjs";

export const sentryOptions: Parameters<typeof init>[0] = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: !!process.env.NEXT_PUBLIC_SENTRY_DSN,
  // Errors only: no performance tracing, so no request spans or their attributes leave the app.
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    genAI: { inputs: false, outputs: false },
    mcp: { inputs: false, outputs: false },
    // Local variables in stack frames can hold prompts and diagram source.
    stackFrameVariables: false,
    databaseQueryData: false,
    graphQL: { document: false, variables: false },
  },
  // Belt and braces: the options above stop capture, this strips anything that still reached the request
  // (a synthetic test showed request.data survives when a request body is already on the scope).
  beforeSend(event) {
    if (event.request) event.request = { method: event.request.method, url: event.request.url };
    delete event.user;
    return event;
  },
};
