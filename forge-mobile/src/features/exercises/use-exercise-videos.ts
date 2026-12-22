import { flattenDayExercises } from "@forge/core/plans/day-blocks";
import type { Day } from "@forge/core/plans/workout-plan";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";

/** Video links for a day's exercises. They are a bonus, so failures stay quiet. */
export function useExerciseVideos(day: Day | undefined): Record<string, string | null> {
  const api = useApi();
  const ids = useMemo(
    () =>
      day
        ? [...new Set(flattenDayExercises(day).flatMap(({ resolvedExerciseId: id }) => (id ? [id] : [])))].sort()
        : [],
    [day],
  );
  const { data } = useQuery({
    queryKey: queryKeys.exerciseVideos(ids),
    queryFn: () => api.exerciseVideos(ids),
    enabled: ids.length > 0,
    staleTime: 5 * 60_000,
  });
  return data ?? {};
}
