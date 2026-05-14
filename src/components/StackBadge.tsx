import type { RecipeStack } from "../data/recipes";
import { STACK_LABELS } from "../data/recipes";

const STACK_COLORS: Record<RecipeStack, string> = {
  "github-actions":
    "bg-slate-900 text-slate-100 dark:bg-slate-100 dark:text-slate-900",
  "apps-script":
    "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200",
  "vercel-cron":
    "bg-black text-white dark:bg-white dark:text-black",
  n8n:
    "bg-pink-100 text-pink-900 dark:bg-pink-900/40 dark:text-pink-200",
  "val-town":
    "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200",
  "shortcuts-ios":
    "bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-200",
};

export function StackBadge({ stack }: { stack: RecipeStack }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${STACK_COLORS[stack]}`}
    >
      {STACK_LABELS[stack]}
    </span>
  );
}
