/** Shown instantly on admin navigation while the server renders the page. */
export default function Loading() {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-48 rounded bg-white/5" />
      <div className="h-32 rounded-panel bg-white/5" />
      <div className="h-64 rounded-panel bg-white/5" />
    </div>
  );
}
