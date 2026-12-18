import Script from "next/script";

// Microsoft Clarity (heatmaps, session replay). Production deployment only: Vercel previews, local
// builds and forks load nothing. The project id is a public tag id, not a secret.
const id = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID;

export function Clarity() {
  if (!id || process.env.VERCEL_ENV !== "production") return null;
  return (
    <Script id="clarity" strategy="afterInteractive">
      {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script",${JSON.stringify(id)});`}
    </Script>
  );
}
