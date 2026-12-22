import {
  collectAnswers,
  type AnswerInput,
  type DraftValues,
  type Field,
  type Value,
} from "@forge/core/metadata/domain";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";

export function useProfile(athleteId: string) {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.profile(athleteId), queryFn: () => api.profile(athleteId) });
}

export function useProfileFields() {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.profileFields, queryFn: api.coach.profileFields });
}

export function useSaveProfile(athleteId: string) {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (answers: AnswerInput[]) => api.saveProfile(athleteId, answers),
    onSuccess: (snapshot) => {
      queryClient.setQueryData(queryKeys.profile(athleteId), snapshot);
      void queryClient.invalidateQueries({ queryKey: queryKeys.profileHistory(athleteId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allAthletes });
    },
    // The coach may have changed a question meanwhile, so the next try needs the new version.
    onError: () => queryClient.invalidateQueries({ queryKey: queryKeys.profile(athleteId), exact: true }),
  });
}

/** Answers typed but not saved, over whatever is already stored. */
export function useProfileDraft() {
  const [edits, setEdits] = useState<DraftValues>({});
  const [problems, setProblems] = useState<Record<string, string>>({});
  return {
    edits,
    problems,
    /** Sits by the save button, which can be a scroll away from the answer itself. */
    problemSummary: Object.keys(problems).length > 0 ? "Fix the highlighted answers first." : null,
    dirty: Object.keys(edits).length > 0,
    change(fieldId: string, value: Value) {
      setEdits((current) => ({ ...current, [fieldId]: value }));
      setProblems(({ [fieldId]: _, ...rest }) => rest);
    },
    /** The answers to save, or null after pointing out the ones that aren't valid. */
    collect(fields: Field[]): AnswerInput[] | null {
      const result = collectAnswers(fields, edits);
      setProblems(result.problems);
      return Object.keys(result.problems).length > 0 ? null : result.answers;
    },
    reset() {
      setEdits({});
      setProblems({});
    },
  };
}
