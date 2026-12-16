// Shared Sentry options for browser and server. SDK v11 collects cookies, bodies and user info by default;
// this keeps the old no-PII baseline so Clerk cookies, diagram sources and AI prompts never leave the app.
import type { init } from "@sentry/nextjs";

const deny = ["forwarded", "-ip", "remote-", "via", "-user", "authorization", "token"];

export const sentryOptions: Parameters<typeof init>[0] = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  enabled: !!process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: { request: { deny }, response: { deny } },
    httpBodies: [],
    urlQueryParams: false,
    genAI: { inputs: false, outputs: false },
    mcp: { inputs: false, outputs: false },
    // Local variables in stack frames can hold prompts and diagram source.
    stackFrameVariables: false,
    databaseQueryData: false,
    graphQL: { document: false, variables: false },
  },
};
