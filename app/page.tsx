import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { searchPlayers } from "@/lib/sorare/api";

const MIN_QUERY_LENGTH = 2;
const MAX_QUERY_LENGTH = 60;

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">
          How does a player score against one team?
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Find a Sorare football player. Then select a team to see each game against it,
          with the points and the decisive actions.
        </p>
      </section>

      <Suspense fallback={<SearchForm />}>
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function SearchForm({ defaultValue = "" }: { defaultValue?: string }) {
  return (
    <Form action="/" role="search" className="flex gap-2">
      <label htmlFor="q" className="sr-only">
        Player name
      </label>
      <input
        id="q"
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder="Player name, for example Lamine Yamal"
        minLength={MIN_QUERY_LENGTH}
        maxLength={MAX_QUERY_LENGTH}
        required
        autoComplete="off"
        className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-3 text-base dark:border-zinc-700 dark:bg-zinc-900"
      />
      <button
        type="submit"
        className="rounded-lg bg-cyan-600 px-5 py-3 font-medium text-white hover:bg-cyan-700"
      >
        Search
      </button>
    </Form>
  );
}

async function SearchResults({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { q } = await searchParams;
  const query = (typeof q === "string" ? q : "").trim().slice(0, MAX_QUERY_LENGTH);

  if (query.length < MIN_QUERY_LENGTH) return <SearchForm defaultValue={query} />;

  const players = await searchPlayers(query);

  return (
    <div className="space-y-4">
      <SearchForm defaultValue={query} />
      <h2 className="sr-only">Search results</h2>
      {players.length === 0 ? (
        <p className="text-zinc-600 dark:text-zinc-400">
          No football player found for &quot;{query}&quot;. Try a different spelling.
        </p>
      ) : (
        <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
          {players.map((p) => (
            <li key={p.slug}>
              <Link
                href={`/players/${p.slug}`}
                className="flex items-center gap-4 px-4 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
              >
                {p.pictureUrl ? (
                  <Image
                    src={p.pictureUrl}
                    alt=""
                    width={40}
                    height={40}
                    className="h-10 w-10 rounded-full bg-zinc-100 object-cover object-top dark:bg-zinc-800"
                  />
                ) : (
                  <span aria-hidden className="h-10 w-10 rounded-full bg-zinc-200 dark:bg-zinc-800" />
                )}
                <span className="flex flex-col">
                  <span className="font-medium">{p.displayName}</span>
                  <span className="text-sm text-zinc-500">
                    {[p.position, p.clubName ?? "No club"].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
