import type {
  RecipeDifficulty,
  RecipeGoal,
  RecipeStack,
} from "../data/recipes";
import {
  DIFFICULTIES,
  GOALS,
  GOAL_LABELS,
  STACKS,
  STACK_LABELS,
} from "../data/recipes";

interface Props {
  selectedGoals: Set<RecipeGoal>;
  selectedStacks: Set<RecipeStack>;
  selectedDifficulties: Set<RecipeDifficulty>;
  toggleGoal: (g: RecipeGoal) => void;
  toggleStack: (s: RecipeStack) => void;
  toggleDifficulty: (d: RecipeDifficulty) => void;
  clearAll: () => void;
  activeCount: number;
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
        active
          ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
          : "border-slate-300 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-500"
      }`}
    >
      {children}
    </button>
  );
}

export function FilterBar({
  selectedGoals,
  selectedStacks,
  selectedDifficulties,
  toggleGoal,
  toggleStack,
  toggleDifficulty,
  clearAll,
  activeCount,
}: Props) {
  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Goal
        </p>
        <div className="flex flex-wrap gap-2">
          {GOALS.map((g) => (
            <Chip
              key={g}
              active={selectedGoals.has(g)}
              onClick={() => toggleGoal(g)}
            >
              {GOAL_LABELS[g]}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Stack
        </p>
        <div className="flex flex-wrap gap-2">
          {STACKS.map((s) => (
            <Chip
              key={s}
              active={selectedStacks.has(s)}
              onClick={() => toggleStack(s)}
            >
              {STACK_LABELS[s]}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Difficulty
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {DIFFICULTIES.map((d) => (
            <Chip
              key={d}
              active={selectedDifficulties.has(d)}
              onClick={() => toggleDifficulty(d)}
            >
              {d}
            </Chip>
          ))}
          {activeCount > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="ml-2 text-xs font-medium text-indigo-600 underline-offset-2 hover:underline dark:text-indigo-400"
            >
              Clear ({activeCount})
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
