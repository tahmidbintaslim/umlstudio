// Browser error monitoring. No-op unless NEXT_PUBLIC_SENTRY_DSN is set, so forks send nothing.
import * as Sentry from "@sentry/nextjs";
import { sentryOptions } from "@/lib/sentry";

Sentry.init(sentryOptions);

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
