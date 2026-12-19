"use client";

import React from "react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center bg-zinc-950 text-white p-6">
        <div className="max-w-md w-full rounded-3xl bg-zinc-900 border border-white/10 p-8 text-center space-y-4">
          <h1 className="text-2xl font-black">iPalace — Temporary Error</h1>
          <p className="text-sm text-zinc-400">
            An unexpected error occurred. Click below to reload cleanly.
          </p>
          <button
            onClick={reset}
            className="rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white cursor-pointer"
          >
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}
