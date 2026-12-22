import type { Set, SetTarget } from "@forge/core/plans/workout-plan";

/** "75%" or "60 kg". The unit behind a percentage only matters once it is a weight. */
export function formatLoad(target: SetTarget): string {
  return target.type === "percentage" ? `${target.value}%` : `${target.value} ${target.unit}`;
}

export function formatPlanned({ planned }: Set): string {
  if (planned.type === "target") return planned.instruction;
  return `${planned.reps} × ${formatLoad(planned.target)}`;
}

export function formatActual({ actual }: Set): string {
  if (actual?.reps === undefined) return "Done";
  return actual.target ? `${actual.reps} × ${formatLoad(actual.target)}` : `${actual.reps} reps`;
}

export type SetGroup = { count: number; set: Set };

/** Folds neighbouring sets with the same prescription into one line. */
export function groupSets(sets: readonly Set[]): SetGroup[] {
  const groups: SetGroup[] = [];
  for (const set of sets) {
    const last = groups.at(-1);
    if (last && sameSet(last.set, set)) last.count += 1;
    else groups.push({ count: 1, set });
  }
  return groups;
}

function sameSet(a: Set, b: Set): boolean {
  return (
    a.status === "planned" &&
    b.status === "planned" &&
    JSON.stringify(a.planned) === JSON.stringify(b.planned) &&
    a.notes === b.notes
  );
}

/** "3 sets · 5 × 75%", for places with room for one line. */
export function summarizeSets(sets: readonly Set[]): string {
  return groupSets(sets)
    .map(({ count, set }) => (count > 1 ? `${count} sets · ${formatPlanned(set)}` : formatPlanned(set)))
    .join("\n");
}
