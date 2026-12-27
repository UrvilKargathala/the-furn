import { Mark } from "./mark";

// Shown for a moment while a project or service page resolves which one was asked for
export function PageLoading() {
  return (
    <div className="grid min-h-svh place-items-center bg-ink text-ivory/40" role="status" aria-busy="true">
      <Mark className="h-8 w-auto animate-pulse" />
      <span className="sr-only">Loading</span>
    </div>
  );
}
