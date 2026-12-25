import Link from "next/link";

export default function PlayerNotFound() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Player not found</h1>
      <p className="text-zinc-600 dark:text-zinc-400">Sorare has no football player with this name.</p>
      <Link href="/" className="text-cyan-700 hover:underline dark:text-cyan-400">
        Search again
      </Link>
    </div>
  );
}
