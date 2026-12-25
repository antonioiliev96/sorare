import Link from "next/link";

export type View = "cards" | "table";

const VIEWS: { value: View; label: string }[] = [
  { value: "cards", label: "Cards" },
  { value: "table", label: "Table" },
];

export function parseView(value: string | string[] | undefined): View {
  return value === "table" ? "table" : "cards";
}

export function ViewSwitcher({
  playerSlug,
  teamSlug,
  view,
}: {
  playerSlug: string;
  teamSlug: string;
  view: View;
}) {
  return (
    <nav aria-label="Games view">
      <ul className="inline-flex rounded-lg border border-zinc-300 p-0.5 dark:border-zinc-700">
        {VIEWS.map((v) => {
          const params = new URLSearchParams({ team: teamSlug });
          if (v.value !== "cards") params.set("view", v.value);
          const current = v.value === view;
          return (
            <li key={v.value}>
              <Link
                href={`/players/${playerSlug}?${params}`}
                scroll={false}
                aria-current={current ? "page" : undefined}
                className={`block rounded-md px-3 py-1.5 text-sm font-medium ${
                  current
                    ? "bg-cyan-600 text-white"
                    : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                }`}
              >
                {v.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
