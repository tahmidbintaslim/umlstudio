const REPO = process.env.NEXT_PUBLIC_GITHUB_REPO || "tahmidbintaslim/umlstudio";

// Star count proxied and CDN-cached for an hour, so visitors never hit GitHub's 60 req/h per-IP limit.
export async function GET() {
  const res = await fetch(`https://api.github.com/repos/${REPO}`, {
    headers: { Accept: "application/vnd.github+json", "User-Agent": "umlstudio" },
    signal: AbortSignal.timeout(5000),
  }).catch(() => null);
  const stars = res?.ok ? (await res.json()).stargazers_count : null;
  return Response.json(
    { stars: typeof stars === "number" ? stars : null },
    // Cache failures briefly so a GitHub outage doesn't pin "Star" for an hour.
    { headers: { "Cache-Control": `public, s-maxage=${stars == null ? 60 : 3600}, stale-while-revalidate=86400` } },
  );
}
