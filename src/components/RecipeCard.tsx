import type { Recipe } from "../data/recipes";
import { GOAL_LABELS } from "../data/recipes";
import { StackBadge } from "./StackBadge";

interface Props {
  recipe: Recipe;
  onOpen: (r: Recipe) => void;
}

const DIFFICULTY_DOT: Record<Recipe["difficulty"], string> = {
  beginner: "bg-emerald-500",
  intermediate: "bg-amber-500",
  advanced: "bg-rose-500",
};

export function RecipeCard({ recipe, onOpen }: Props) {
  return (
    <button
      type="button"
      onClick={() => onOpen(recipe)}
      className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-slate-400 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-600"
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <StackBadge stack={recipe.stack} />
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {GOAL_LABELS[recipe.goal]}
        </span>
        <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <span className={`h-2 w-2 rounded-full ${DIFFICULTY_DOT[recipe.difficulty]}`} />
          {recipe.difficulty}
        </span>
      </div>

      <h3 className="mb-1 text-lg font-semibold leading-tight text-slate-900 group-hover:text-indigo-600 dark:text-slate-50 dark:group-hover:text-indigo-400">
        {recipe.title}
      </h3>
      <p className="mb-4 line-clamp-3 text-sm text-slate-600 dark:text-slate-400">
        {recipe.description}
      </p>

      <dl className="mt-auto grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        <dt className="text-slate-500 dark:text-slate-500">Setup</dt>
        <dd className="text-right font-medium text-slate-700 dark:text-slate-300">
          {recipe.setup_minutes} min
        </dd>
        <dt className="text-slate-500 dark:text-slate-500">Free tier</dt>
        <dd className="text-right font-medium text-slate-700 dark:text-slate-300">
          {recipe.free_tier_limit}
        </dd>
        <dt className="text-slate-500 dark:text-slate-500">Paid alt</dt>
        <dd className="text-right font-medium text-slate-700 dark:text-slate-300">
          {recipe.paid_alt}
        </dd>
      </dl>
    </button>
  );
}
