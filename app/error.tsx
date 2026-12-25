"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="space-y-4">
      <h1 className="text-xl font-semibold">The Sorare data did not load</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        The Sorare API can limit the number of requests. Wait one minute and try again.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="rounded-lg bg-cyan-600 px-5 py-3 font-medium text-white hover:bg-cyan-700"
      >
        Try again
      </button>
    </div>
  );
}
