import { NextResponse } from "next/server";
import { HttpError, readJson } from "@/lib/api/route";
import { preparePlanExerciseResolution } from "@/lib/exercises/prepare-plan";
import { parseSavePlanRequest } from "@/lib/plans/parse-save-plan-request";
import { preparePlanForSave } from "@/lib/plans/utils";
import type { WorkoutPlan } from "@forge/core/plans/workout-plan";

export type PlanToSave =
  | { ok: true; plan: WorkoutPlan; changeSummary: string | null }
  | { ok: false; response: NextResponse };

/** Parses, validates and links a submitted plan's exercises to the catalog. */
export async function readPlanToSave(
  request: Request,
  coachId: string,
): Promise<PlanToSave> {
  const parsed = parseSavePlanRequest(await readJson(request));
  if (!parsed.ok) throw new HttpError(400, parsed.message);

  const prepared = preparePlanForSave(parsed.body.plan, parsed.body.title);
  if (!prepared.ok) {
    return {
      ok: false,
      response: NextResponse.json({ errors: prepared.errors }, { status: 422 }),
    };
  }

  try {
    const plan = await preparePlanExerciseResolution(prepared.plan, coachId);
    return { ok: true, plan, changeSummary: parsed.body.changeSummary ?? null };
  } catch (error) {
    throw new HttpError(
      422,
      error instanceof Error ? error.message : "Exercise resolution failed",
    );
  }
}
