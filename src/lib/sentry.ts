// Shared Sentry options for browser and server. SDK v11 collects cookies, bodies and user info by default;
// this keeps the old no-PII baseline so Clerk cookies, diagram sources and AI prompts never leave the app.
import type { init } from "@sentry/nextjs";

// Share links keep diagram source in the #fragment and PlantUML/Kroki URLs encode it in the path.
const bare = (u: unknown) => (typeof u === "string" ? u.split(/[?#]/)[0] : u);
const ownOrigin = () => (typeof location === "undefined" ? null : location.origin);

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
    if (event.request) event.request = { method: event.request.method, url: bare(event.request.url) as string };
    delete event.user;
    return event;
  },
  // Drop requests to other hosts (renderers get the source in the URL); keep our own paths without query/fragment.
  beforeBreadcrumb(b) {
    const url = b.data?.url;
    if (typeof url === "string" && /^https?:/.test(url) && (!ownOrigin() || !url.startsWith(ownOrigin()!))) return null;
    if (b.data) for (const k of ["url", "from", "to"]) if (k in b.data) b.data[k] = bare(b.data[k]);
    return b;
  },
};
