import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

const isAdminRoute = createRouteMatcher(["/admin(.*)", "/api/admin(.*)"]);

// Public app; owner-only routes need the Clerk role publicMetadata.role = "admin"
// (exposed on the session token via the session claim `metadata`).
const clerk = clerkMiddleware(async (auth, req) => {
  if (!isAdminRoute(req)) return;
  const { userId, sessionClaims } = await auth();
  if (sessionClaims?.metadata?.role === "admin") return;
  if (!userId && !req.nextUrl.pathname.startsWith("/api/")) return (await auth()).redirectToSignIn();
  return new Response("Not found", { status: 404 });
});

// The live Clerk keys only work on umlstudio.tahmid.space, so pages on the old vercel.app host move there.
// /mcp and /api stay served on both hosts: published CLI versions and saved MCP configs call the old URL
// and the CLI rejects redirects.
const OLD_HOST = "umlstudio.vercel.app";
const HOST = "umlstudio.tahmid.space";

export default function proxy(req: NextRequest, event: NextFetchEvent) {
  const { pathname } = req.nextUrl;
  if (req.headers.get("host") === OLD_HOST && !pathname.startsWith("/api/") && pathname !== "/mcp") {
    const url = req.nextUrl.clone();
    url.host = HOST;
    url.port = "";
    url.protocol = "https:";
    return NextResponse.redirect(url, 308);
  }
  return clerk(req, event);
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
