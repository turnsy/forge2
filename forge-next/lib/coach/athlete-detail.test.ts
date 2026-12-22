import { beforeEach, describe, expect, it, vi } from "vitest";

const getCoachAthleteRelationship = vi.fn();
const getActiveAthletePlan = vi.fn();
const listAthleteAssignedPlans = vi.fn();
vi.mock("@/lib/links/repository", () => ({
  getCoachAthleteRelationship: (id: string) => getCoachAthleteRelationship(id),
}));
vi.mock("@/lib/athlete/plan/repository", () => ({
  getActiveAthletePlan: (id: string) => getActiveAthletePlan(id),
  listAthleteAssignedPlans: (...args: unknown[]) => listAthleteAssignedPlans(...args),
}));

import { loadCoachAthleteDetail } from "@/lib/coach/athlete-detail";

const linked = { athleteId: "a1", status: "active", currentPlanName: "Block" };

describe("loadCoachAthleteDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getActiveAthletePlan.mockResolvedValue({ ok: true, plan: { id: "p1" } });
    listAthleteAssignedPlans.mockResolvedValue({ ok: true, plans: [] });
  });

  it.each([null, { ...linked, status: "pending" }])(
    "hides athletes who are not actively linked",
    async (relationship) => {
      getCoachAthleteRelationship.mockResolvedValue(relationship);
      await expect(loadCoachAthleteDetail("c1", "a1")).resolves.toBeNull();
      expect(listAthleteAssignedPlans).not.toHaveBeenCalled();
    },
  );

  it("loads the current plan and this coach's history", async () => {
    getCoachAthleteRelationship.mockResolvedValue(linked);
    await expect(loadCoachAthleteDetail("c1", "a1")).resolves.toMatchObject({
      activePlan: { id: "p1" },
      previousPlans: [],
    });
    expect(listAthleteAssignedPlans).toHaveBeenCalledWith("a1", "c1");
  });
});
