"use client";

import { useRouter } from "next/navigation";
import { useId, useMemo, useRef, useState, useTransition } from "react";

import type { Opponent } from "@/lib/sorare/stats";

import type { View } from "./view-switcher";

/** Lowercase and remove accents, so "atletico" finds "Atlético de Madrid". */
function normalize(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

// Follows the WAI-ARIA combobox pattern with a listbox popup:
// https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-list/
export function OpponentPicker({
  playerSlug,
  opponents,
  selected,
  view,
}: {
  playerSlug: string;
  opponents: Opponent[];
  selected: string | null;
  view: View;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const selectedTeam = opponents.find((o) => o.slug === selected) ?? null;

  const [query, setQuery] = useState(selectedTeam?.name ?? "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const id = useId();
  const listId = `${id}-list`;
  const optionId = (i: number) => `${id}-option-${i}`;

  // When the text still equals the selected team, show the full list.
  const filterText = selectedTeam && query === selectedTeam.name ? "" : query;
  const matches = useMemo(() => {
    const needle = normalize(filterText.trim());
    return needle
      ? opponents.filter((o) => normalize(o.name).includes(needle))
      : opponents;
  }, [opponents, filterText]);

  function choose(team: Opponent) {
    setQuery(team.name);
    setOpen(false);
    startTransition(() => {
      const params = new URLSearchParams({ team: team.slug });
      if (view !== "cards") params.set("view", view);
      router.push(`/players/${playerSlug}?${params}`, {
        scroll: false,
      });
    });
  }

  function moveTo(index: number) {
    setActive(index);
    document.getElementById(optionId(index))?.scrollIntoView({ block: "nearest" });
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) setOpen(true);
        else if (matches.length) moveTo(Math.min(active + 1, matches.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        if (open && matches.length) moveTo(Math.max(active - 1, 0));
        break;
      case "Enter":
        if (open && matches[active]) {
          e.preventDefault();
          choose(matches[active]);
        }
        break;
      case "Escape":
        if (open) {
          e.preventDefault();
          setOpen(false);
        } else {
          setQuery("");
        }
        break;
    }
  }

  return (
    <div className="relative space-y-1">
      <label htmlFor={`${id}-input`} className="text-sm font-medium">
        Opponent team
      </label>
      <div className="relative">
        <input
          ref={inputRef}
          id={`${id}-input`}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open && matches[active] ? optionId(active) : undefined}
          aria-busy={isPending}
          autoComplete="off"
          spellCheck={false}
          placeholder={`Type a team name (${opponents.length} teams)`}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={(e) => {
            e.currentTarget.select();
            setOpen(true);
          }}
          onClick={() => setOpen(true)}
          onBlur={(e) => {
            // Keep the list open while the pointer is on an option.
            if (!listRef.current?.contains(e.relatedTarget as Node)) setOpen(false);
          }}
          onKeyDown={onKeyDown}
          className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-3 pr-24 text-base dark:border-zinc-700 dark:bg-zinc-900"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-zinc-500"
        >
          {isPending ? "Loading..." : "\u25BE"}
        </span>
      </div>

      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label="Opponent teams"
        hidden={!open}
        className="absolute z-10 mt-1 max-h-80 w-full overflow-y-auto rounded-lg border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
      >
        {matches.length === 0 ? (
          <li role="presentation" className="px-4 py-2 text-sm text-zinc-500">
            No team found
          </li>
        ) : (
          matches.map((team, i) => (
            <li
              key={team.slug}
              id={optionId(i)}
              role="option"
              aria-selected={team.slug === selected}
              tabIndex={-1}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(team)}
              className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-2 ${
                i === active ? "bg-cyan-50 dark:bg-cyan-950/60" : ""
              }`}
            >
              <span className={team.slug === selected ? "font-semibold" : ""}>{team.name}</span>
              <span className="shrink-0 text-xs text-zinc-500">
                {team.kind === "NationalTeam" && "National team · "}
                {team.games} {team.games === 1 ? "game" : "games"}
              </span>
            </li>
          ))
        )}
      </ul>
      <p className="sr-only" aria-live="polite">
        {open ? `${matches.length} ${matches.length === 1 ? "team" : "teams"} found` : ""}
      </p>
    </div>
  );
}
