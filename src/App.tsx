import { useEffect, useMemo, useState } from "react";
import Fuse from "fuse.js";
import type {
  Recipe,
  RecipeDifficulty,
  RecipeGoal,
  RecipeStack,
} from "./data/recipes";
import { recipes } from "./data/recipes";
import { FilterBar } from "./components/FilterBar";
import { RecipeCard } from "./components/RecipeCard";
import { RecipeModal } from "./components/RecipeModal";

function useDarkMode() {
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const stored = localStorage.getItem("theme");
    if (stored) return stored === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (dark) root.classList.add("dark");
    else root.classList.remove("dark");
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  return [dark, setDark] as const;
}

function toggle<T>(set: Set<T>, item: T): Set<T> {
  const next = new Set(set);
  if (next.has(item)) next.delete(item);
  else next.add(item);
  return next;
}

export default function App() {
  const [dark, setDark] = useDarkMode();
  const [query, setQuery] = useState("");
  const [selectedGoals, setSelectedGoals] = useState<Set<RecipeGoal>>(new Set());
  const [selectedStacks, setSelectedStacks] = useState<Set<RecipeStack>>(new Set());
  const [selectedDifficulties, setSelectedDifficulties] = useState<Set<RecipeDifficulty>>(new Set());
  const [open, setOpen] = useState<Recipe | null>(null);

  const fuse = useMemo(
    () =>
      new Fuse(recipes, {
        keys: [
          { name: "title", weight: 2 },
          { name: "description", weight: 1 },
          { name: "stack", weight: 0.5 },
          { name: "goal", weight: 0.5 },
          { name: "paid_alt", weight: 0.5 },
        ],
        threshold: 0.35,
        ignoreLocation: true,
      }),
    [],
  );

  const filtered = useMemo(() => {
    const base = query.trim()
      ? fuse.search(query.trim()).map((r) => r.item)
      : recipes;
    return base.filter((r) => {
      if (selectedGoals.size && !selectedGoals.has(r.goal)) return false;
      if (selectedStacks.size && !selectedStacks.has(r.stack)) return false;
      if (selectedDifficulties.size && !selectedDifficulties.has(r.difficulty))
        return false;
      return true;
    });
  }, [query, fuse, selectedGoals, selectedStacks, selectedDifficulties]);

  const activeFilterCount =
    selectedGoals.size + selectedStacks.size + selectedDifficulties.size;

  const clearAll = () => {
    setSelectedGoals(new Set());
    setSelectedStacks(new Set());
    setSelectedDifficulties(new Set());
  };

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-gradient-to-b from-white to-slate-50 dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="flex items-start justify-between gap-4">
            <div className="max-w-3xl">
              <p className="mb-3 inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                Open catalog · {recipes.length} recipes
              </p>
              <h1 className="text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl dark:text-slate-50">
                Zero-cost automation recipes
              </h1>
              <p className="mt-3 text-lg text-slate-600 dark:text-slate-400">
                Copy-paste automations that run for free on the tools you already have —
                GitHub Actions, Google Apps Script, Vercel Cron, n8n, Val.town, iOS Shortcuts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDark(!dark)}
              aria-label="Toggle dark mode"
              className="rounded-lg border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {dark ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="relative mb-6">
          <svg
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search recipes — try 'email', 'rss', 'cron', 'discord'…"
            className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-12 pr-4 text-base shadow-sm placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        <FilterBar
          selectedGoals={selectedGoals}
          selectedStacks={selectedStacks}
          selectedDifficulties={selectedDifficulties}
          toggleGoal={(g) => setSelectedGoals((s) => toggle(s, g))}
          toggleStack={(s) => setSelectedStacks((cur) => toggle(cur, s))}
          toggleDifficulty={(d) => setSelectedDifficulties((s) => toggle(s, d))}
          clearAll={clearAll}
          activeCount={activeFilterCount}
        />

        <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
          {filtered.length} {filtered.length === 1 ? "recipe" : "recipes"}
          {query && ` matching "${query}"`}
        </p>

        {filtered.length === 0 ? (
          <div className="mt-12 rounded-xl border border-dashed border-slate-300 p-12 text-center text-slate-500 dark:border-slate-700 dark:text-slate-400">
            <p className="text-lg">No recipes match.</p>
            <p className="mt-1 text-sm">Try clearing a filter or broadening your search.</p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((r) => (
              <RecipeCard key={r.id} recipe={r} onOpen={setOpen} />
            ))}
          </div>
        )}
      </div>

      <footer className="mt-16 border-t border-slate-200 py-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <p>
          MIT-licensed ·{" "}
          <a
            href="https://github.com/alexwagman3/Public-Work-Automation-Catalogue"
            className="text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Contribute on GitHub
          </a>
        </p>
      </footer>

      {open && <RecipeModal recipe={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
