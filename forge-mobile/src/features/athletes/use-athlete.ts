import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";

export function useAthlete(athleteId: string) {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.athlete(athleteId), queryFn: () => api.coach.athlete(athleteId) });
}
