import { formatScore, scoreTone } from "@/lib/sorare/stats";

export function ScorePill({ score, muted = false }: { score: number; muted?: boolean }) {
  const tone = muted
    ? "bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
    : scoreTone(score);
  return (
    <span
      className={`inline-flex min-w-12 justify-center rounded-md px-2 py-1 font-mono text-sm font-semibold tabular-nums ${tone}`}
    >
      {formatScore(score)}
    </span>
  );
}
