import type { SaveMaxInput } from "@forge/core/api/contract";
import { groupMaxesByExercise } from "@forge/core/maxes/group-by-exercise";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";

/** Pass null for the signed-in athlete's own maxes. */
export function useMaxes(athleteId: string | null) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.maxes(athleteId),
    queryFn: () => (athleteId ? api.coach.athleteMaxes(athleteId) : api.athlete.maxes()),
    select: groupMaxesByExercise,
  });
}

export function useSaveMax(athleteId: string | null) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveMaxInput) =>
      athleteId ? api.coach.saveAthleteMax(athleteId, input) : api.athlete.saveMax(input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.maxes(athleteId) }),
        // Percentage sets show weights worked out from these.
        queryClient.invalidateQueries({ queryKey: queryKeys.athleteHome }),
      ]),
  });
}
