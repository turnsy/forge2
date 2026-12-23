import { beforeEach, describe, expect, it, vi } from "vitest";
import { minimalWorkoutPlan } from "@forge/core/testing/plan-fixtures";

const getAthleteCoachLink = vi.fn();
const getActiveAthletePlan = vi.fn();
const listAthleteMaxes = vi.fn();
vi.mock("@/lib/links/repository", () => ({ getAthleteCoachLink: () => getAthleteCoachLink() }));
vi.mock("@/lib/athlete/plan/repository", () => ({
  getActiveAthletePlan: (id: string) => getActiveAthletePlan(id),
}));
vi.mock("@/lib/maxes/mutations", () => ({
  listAthleteMaxes: (...args: unknown[]) => listAthleteMaxes(...args),
}));

import { listPlanBasisExerciseIds, loadAthleteHome } from "@/lib/athlete/plan/home";

const plan = structuredClone(minimalWorkoutPlan);
plan.weeks[0].days[0].blocks[0].exercises[0].resolvedExerciseId = "squat";

describe("loadAthleteHome", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAthleteCoachLink.mockResolvedValue({ status: "active", coachName: "Coach" });
    getActiveAthletePlan.mockResolvedValue({ ok: true, plan: { id: "a1", plan } });
    listAthleteMaxes.mockResolvedValue([
      { exercise_id: "squat", value: 100, unit: "kg", source: "tested", logged_at: "2026-01-01" },
    ]);
  });

  it.each([null, { status: "pending" }])("skips the plan until the link is active", async (link) => {
    getAthleteCoachLink.mockResolvedValue(link);
    await expect(loadAthleteHome("u1")).resolves.toMatchObject({ link, assignment: null });
    expect(getActiveAthletePlan).not.toHaveBeenCalled();
  });

  it("returns the plan with the maxes it depends on", async () => {
    const home = await loadAthleteHome("u1");
    expect(listAthleteMaxes).toHaveBeenCalledWith("u1", ["squat"]);
    expect(home.assignment?.id).toBe("a1");
    expect(home.maxesByExerciseId).toEqual({ squat: { value: 100, unit: "kg" } });
  });

  it("prefers the basis exercise for percentage loads", () => {
    const next = structuredClone(plan);
    next.weeks[0].days[0].blocks[0].exercises[0].resolvedBasisExerciseId = "back-squat";
    expect(listPlanBasisExerciseIds(next)).toEqual(["back-squat"]);
  });

  it("throws when the plan cannot be loaded", async () => {
    getActiveAthletePlan.mockResolvedValue({ ok: false, code: "db_error", message: "down" });
    await expect(loadAthleteHome("u1")).rejects.toThrow("down");
  });
});
