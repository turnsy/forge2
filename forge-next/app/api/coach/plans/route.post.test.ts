import { beforeEach, describe, expect, it, vi } from "vitest";
import { minimalWorkoutPlan } from "@forge/core/testing/plan-fixtures";

const mockRequireApiRole = vi.fn();
const mockCreateCoachPlan = vi.fn();
const mockPreparePlanForSave = vi.fn();
const mockPreparePlanExerciseResolution = vi.fn();

vi.mock("@/lib/auth/api", () => ({
  requireApiRole: (...args: unknown[]) => mockRequireApiRole(...args),
}));

vi.mock("@/lib/plans/mutations", () => ({
  createCoachPlan: (...args: unknown[]) => mockCreateCoachPlan(...args),
}));

vi.mock("@/lib/plans/utils", () => ({
  preparePlanForSave: (...args: unknown[]) => mockPreparePlanForSave(...args),
}));
vi.mock("@/lib/exercises/prepare-plan", () => ({
  preparePlanExerciseResolution: (...args: unknown[]) =>
    mockPreparePlanExerciseResolution(...args),
}));

import { POST } from "@/app/api/coach/plans/route";

describe("POST /api/coach/plans", () => {
  beforeEach(() => {
    mockRequireApiRole.mockReset();
    mockCreateCoachPlan.mockReset();
    mockPreparePlanForSave.mockReset();
    mockPreparePlanExerciseResolution.mockReset();
    mockPreparePlanForSave.mockReturnValue({
      ok: true,
      plan: minimalWorkoutPlan,
    });
    mockPreparePlanExerciseResolution.mockResolvedValue(minimalWorkoutPlan);
    mockCreateCoachPlan.mockResolvedValue({
      ok: true,
      planId: "plan-1",
      versionId: "version-1",
    });
  });

  it("returns 403 for non-coach users", async () => {
    mockRequireApiRole.mockResolvedValue({
      ok: false,
      response: new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
      }),
    });

    const response = await POST(
      new Request("http://localhost/api/coach/plans", {
        method: "POST",
        body: JSON.stringify({ plan: minimalWorkoutPlan, title: "Plan" }),
      }),
    );

    expect(response.status).toBe(403);
  });

  it("creates a plan for coaches", async () => {
    mockRequireApiRole.mockResolvedValue({
      ok: true,
      user: { id: "coach-1", role: "coach", email: "c@x.com", fullName: null },
    });

    const response = await POST(
      new Request("http://localhost/api/coach/plans", {
        method: "POST",
        body: JSON.stringify({ plan: minimalWorkoutPlan, title: "Plan" }),
      }),
    );

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({
      planId: "plan-1",
      versionId: "version-1",
    });
    expect(mockPreparePlanForSave).toHaveBeenCalledWith(minimalWorkoutPlan, "Plan");
    expect(mockCreateCoachPlan).toHaveBeenCalledWith(minimalWorkoutPlan, null);
  });
});
