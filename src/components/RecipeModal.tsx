import { useEffect, useState } from "react";
import type { Recipe } from "../data/recipes";
import { GOAL_LABELS } from "../data/recipes";
import { StackBadge } from "./StackBadge";

export function RecipeModal({
  recipe,
  onClose,
}: {
  recipe: Recipe;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const copy = async () => {
    await navigator.clipboard.writeText(recipe.starter_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="my-8 w-full max-w-3xl rounded-2xl bg-white shadow-2xl dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 p-5 dark:border-slate-800">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <StackBadge stack={recipe.stack} />
              <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {GOAL_LABELS[recipe.goal]}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {recipe.difficulty} · {recipe.setup_minutes} min
              </span>
            </div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-50">
              {recipe.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </header>

        <section className="space-y-4 p-5">
          <p className="text-sm text-slate-700 dark:text-slate-300">
            {recipe.description}
          </p>

          <dl className="grid grid-cols-1 gap-2 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-3 dark:bg-slate-800/50">
            <div>
              <dt className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                Free tier
              </dt>
              <dd className="mt-0.5 text-slate-700 dark:text-slate-200">
                {recipe.free_tier_limit}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                Paid alternative
              </dt>
              <dd className="mt-0.5 text-slate-700 dark:text-slate-200">
                {recipe.paid_alt}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                Docs
              </dt>
              <dd className="mt-0.5">
                <a
                  href={recipe.docs_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Reference ↗
                </a>
              </dd>
            </div>
          </dl>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Starter code
              </h3>
              <button
                type="button"
                onClick={copy}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <pre className="code-scroll max-h-[55vh] overflow-auto rounded-xl bg-slate-950 p-4 text-xs leading-relaxed text-slate-100">
              <code className="font-mono whitespace-pre">{recipe.starter_code}</code>
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
}
