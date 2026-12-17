// Brand mark A: two hand-drawn classes and a use case, linked. Source: Figma brand file, "UML Studio: hand-drawn options".
// `ink` is option D (dark tile), used for the favicon; the cream tile reads on both light and dark UI.
export function MarkPaths({ ink = false }: { ink?: boolean }) {
  return (
    <>
      <rect width="96" height="96" rx="22" fill={ink ? "#1E1E1E" : "#FFF8E7"} />
      <path d="M17.5 22.5L43.5 21.2L44.6 41.8L18.4 42.6Z" fill="#FFEC99" />
      <path d="M54.5 21.6L80.2 22.4L79.6 42.6L53.6 41.9Z" fill="#D0BFFF" />
      <ellipse cx="50.2" cy="71.4" rx="10.6" ry="10.2" fill="#A5D8FF" />
      <g stroke={ink ? "#FFF8E7" : "#1E1E1E"} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M15.2 19.6C24 18.7 33.6 18.9 42.6 18.1M42.1 17.7C42.7 25 42.9 32.2 43.3 39.7M43.6 39.3C34.2 40.1 25 40.4 15.9 40.7M16.3 41.2C15.7 33.2 15.4 26.1 15.2 18.9" />
        <path d="M15.8 26.8C24.4 26.5 33.2 26.1 42.8 26.4" />
        <path d="M52.6 18.9C61.6 18.4 70.6 18.8 78.8 19.4M78.4 18.9C78.9 26.4 79.1 33 78.7 40.3M79.1 39.9C70.2 40.2 61.4 40.6 52.9 40.3M53.3 40.8C52.7 33.4 52.4 26.6 52.3 18.6" />
        <path d="M52.8 26.6C61.2 26.2 70.1 26.4 79 26.8" />
        <path d="M38.4 68.4C38 61.8 44.6 58.2 49.8 58.8C56.9 59.6 60.2 65.2 59.3 70.8C58.4 77.2 52.4 81 46.6 80.1C40.9 79.2 37.6 74.6 38.9 67.6" />
        <path d="M29.6 41.6C32.8 49.4 37.2 55.6 41.8 60.6" />
        <path d="M66.6 41.4C63.4 49.6 59.1 55.7 55.2 60.4" />
        <path d="M43.8 30.2C46.4 29.8 48.8 29.9 51.6 29.6M48.2 26.6L52.1 29.6L48.6 33" />
      </g>
    </>
  );
}
