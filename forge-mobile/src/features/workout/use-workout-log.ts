import { resolveSaveActual } from "@forge/core/athlete/plan/domain";
import { createSetSaveQueue, type SetSaveStatus } from "@forge/core/athlete/plan/set-save-queue";
import type { SaveSetInput } from "@forge/core/api/contract";
import { getFlattenedExerciseRefs } from "@forge/core/plans/day-blocks";
import type { DaySelection } from "@forge/core/plans/plan-day-navigator";
import type { Day } from "@forge/core/plans/workout-plan";
import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { normalizeDecimal } from "@/components/ui/value-entry";
import { useApi } from "@/lib/services/context";
import { initialLog, setKey, type LogState, type SetEntry } from "./log-state";

export type WorkoutLog = {
  /** What was saved for the day, with anything typed since on top. */
  entries: (day: Day, position: DaySelection) => LogState;
  edit: (
    day: Day,
    position: DaySelection,
    set: { exercisePos: number; setPos: number },
    change: Partial<SetEntry>,
  ) => void;
  status: SetSaveStatus;
  flush: () => Promise<void>;
};

const dayKey = ({ weekPos, dayPos }: DaySelection) => `${weekPos}-${dayPos}`;

/**
 * What the athlete has typed for a plan, saved in the background as they go.
 * It covers every day, so moving between days never drops an unsaved set.
 */
export function useWorkoutLog(assignmentId: string): WorkoutLog {
  const api = useApi();
  const [typed, setTyped] = useState<Record<string, LogState>>({});
  const [status, setStatus] = useState<SetSaveStatus>("idle");
  const [queue] = useState(() =>
    createSetSaveQueue<SaveSetInput>({
      save: (input) => api.athlete.saveSet(assignmentId, input),
      onStatusChange: setStatus,
    }),
  );

  useEffect(() => {
    const flush = () => void queue.flush().catch(() => undefined);
    // Phones get locked between sets, which can suspend the app mid-debounce.
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") flush();
    });
    return () => {
      subscription.remove();
      flush();
    };
  }, [queue]);

  const entries: WorkoutLog["entries"] = (day, position) => ({
    ...initialLog(day),
    ...typed[dayKey(position)],
  });

  return {
    entries,
    edit(day, position, { exercisePos, setPos }, change) {
      const key = setKey(exercisePos, setPos);
      const { exercise } = getFlattenedExerciseRefs(day)[exercisePos];
      const set = exercise.sets[setPos];
      const next = { ...entries(day, position)[key], ...change };
      next.target = normalizeDecimal(next.target);
      setTyped((current) => ({
        ...current,
        [dayKey(position)]: { ...current[dayKey(position)], [key]: next },
      }));
      queue.schedule(`${dayKey(position)}:${key}`, {
        ...position,
        exercisePos,
        setPos,
        actual: resolveSaveActual(next.reps, next.target, set).actual,
        identity: {
          exerciseId: exercise.id,
          setId: set.id,
          catalogId: exercise.resolvedExerciseId ?? null,
        },
      });
    },
    status,
    flush: queue.flush,
  };
}
