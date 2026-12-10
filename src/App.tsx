import { Sparkles } from "lucide-react";

export default function App() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900">
      <section className="max-w-lg w-full rounded-2xl border border-white/15 bg-white/10 p-8 shadow-2xl backdrop-blur">
        <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/30 px-3 py-1 text-xs font-medium text-indigo-100">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Fusion Starter Template
        </div>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-white">Ready to Build</h1>
        <p className="mt-2 text-sm text-slate-200">
          Vite, React, TypeScript, Tailwind CSS, Biome, Vitest, Playwright QA + a11y, and GitHub Pages CI are pre-configured.
        </p>
      </section>
    </main>
  );
}
