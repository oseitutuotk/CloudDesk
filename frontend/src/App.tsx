import { envError } from "@/lib/env";

/** Temporary root. Routing and providers arrive with the auth and shell steps. */
export function App() {
  if (envError) {
    return (
      <main className="grid min-h-dvh place-items-center p-6">
        <div className="max-w-md rounded-card border border-line bg-surface p-6">
          <h1 className="text-md font-semibold">Configuration needed</h1>
          <p className="mt-2 text-muted">{envError}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <p className="text-muted">Setup complete.</p>
    </main>
  );
}
