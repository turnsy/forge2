"use client";

import { errorMessage } from "@forge/core/api/errors";
import type { WorkoutPlan } from "@forge/core/plans/workout-plan";
import { forgeApi } from "@/lib/api/client";
import { useSaveArtifact, type SaveArtifactStatus } from "@/lib/chat/use-save-artifact";

export type { SaveArtifactStatus as SavePlanStatus } from "@/lib/chat/use-save-artifact";

export function useSavePlan(
  planId: string | null,
  options?: { initialStatus?: SaveArtifactStatus },
) {
  const { save, ...rest } = useSaveArtifact<
    { plan: WorkoutPlan; title: string },
    { planId: string }
  >({
    initialStatus: options?.initialStatus,
    successStatus: "saved",
    save: async (input) => {
      try {
        if (!planId) {
          return { ok: true, value: await forgeApi.coach.createPlan(input) };
        }
        await forgeApi.coach.savePlan(planId, input);
        return { ok: true, value: { planId } };
      } catch (error) {
        return { ok: false, message: errorMessage(error, "Failed to save plan") };
      }
    },
  });

  return {
    ...rest,
    savePlan: save,
  };
}
