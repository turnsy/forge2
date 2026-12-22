import { beforeEach, describe, expect, it, vi } from "vitest";
import { minimalWorkoutPlan } from "@forge/core/testing/plan-fixtures";

const mockFrom = vi.fn();
const mockSelect = vi.fn();
const mockEq = vi.fn();
const mockNeq = vi.fn();
const mockOrder = vi.fn();
const mockLimit = vi.fn();
const mockMaybeSingle = vi.fn();
const mockUpdate = vi.fn();
const mockRpc = vi.fn();

vi.mock("@/utils/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    from: mockFrom,
    rpc: mockRpc,
  })),
}));

import {
  getActiveAthletePlan,
  listAthleteAssignedPlans,
  listMyPlanHistory,
  mapAssignedPlanRow,
  savePlanActuals,
  saveWorkoutSetActuals,
  completeDay,
} from "@/lib/athlete/plan/repository";

function mockAssignedPlanQuery(result: { data: unknown; error: unknown }) {
  mockFrom.mockReturnValue({
    select: mockSelect,
    update: mockUpdate,
  });
  mockSelect.mockReturnValue({ eq: mockEq });
  mockEq.mockReturnValue({ eq: mockEq, order: mockOrder, maybeSingle: mockMaybeSingle });
  mockOrder.mockReturnValue({ limit: mockLimit });
  mockLimit.mockReturnValue({ maybeSingle: mockMaybeSingle });
  mockMaybeSingle.mockResolvedValue(result);
}

describe("athlete plan repository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUpdate.mockReturnValue({
      eq: vi.fn().mockResolvedValue({ error: null }),
    });
  });

  it("maps assigned plan rows with validated workout plans", () => {
    const mapped = mapAssignedPlanRow({
      id: "assignment-1",
      athlete_id: "athlete-1",
      coach_id: "coach-1",
      plan_data: minimalWorkoutPlan,
      status: "active",
      assigned_at: "2026-01-01T00:00:00.000Z",
      completed_at: null,
      unassigned_at: null,
      plan_version_id: "version-1",
    });

    expect(mapped).toEqual(
      expect.objectContaining({
        id: "assignment-1",
        athleteId: "athlete-1",
        plan: minimalWorkoutPlan,
      }),
    );
  });

  it("returns null for invalid plan data", () => {
    expect(
      mapAssignedPlanRow({
        id: "assignment-1",
        athlete_id: "athlete-1",
        coach_id: "coach-1",
        plan_data: { invalid: true },
        status: "active",
        assigned_at: "2026-01-01T00:00:00.000Z",
        completed_at: null,
        unassigned_at: null,
        plan_version_id: null,
      }),
    ).toBeNull();
  });

  it("fetches the active assignment for an athlete", async () => {
    mockAssignedPlanQuery({
      data: {
        id: "assignment-1",
        athlete_id: "athlete-1",
        coach_id: "coach-1",
        plan_data: minimalWorkoutPlan,
        status: "active",
        assigned_at: "2026-01-01T00:00:00.000Z",
        completed_at: null,
        unassigned_at: null,
        plan_version_id: null,
      },
      error: null,
    });

    const result = await getActiveAthletePlan("athlete-1");

    expect(result).toEqual(
      expect.objectContaining({
        ok: true,
        plan: expect.objectContaining({ id: "assignment-1" }),
      }),
    );
    expect(mockFrom).toHaveBeenCalledWith("assigned_plans");
    expect(mockEq).toHaveBeenCalledWith("athlete_id", "athlete-1");
    expect(mockEq).toHaveBeenCalledWith("status", "active");
  });

  it("returns null when no active assignment exists", async () => {
    // RLS may also return null when a row exists but is not visible to the caller.
    mockAssignedPlanQuery({ data: null, error: null });

    await expect(getActiveAthletePlan("athlete-1")).resolves.toEqual({
      ok: true,
      plan: null,
    });
  });

  it("returns a db error when the query fails", async () => {
    mockAssignedPlanQuery({
      data: null,
      error: { message: "connection failed" },
    });

    await expect(getActiveAthletePlan("athlete-1")).resolves.toEqual({
      ok: false,
      code: "db_error",
      message: "connection failed",
    });
  });

  it("updates plan_data when saving actuals", async () => {
    const updateEq = vi.fn().mockResolvedValue({ error: null });
    mockFrom.mockReturnValue({
      update: vi.fn().mockReturnValue({ eq: updateEq }),
    });

    await expect(
      savePlanActuals("assignment-1", minimalWorkoutPlan),
    ).resolves.toEqual({
      ok: true,
    });

    expect(updateEq).toHaveBeenCalledWith("id", "assignment-1");
  });

  it("rejects invalid actuals before calling the database", async () => {
    const result = await saveWorkoutSetActuals({
      identity: { exerciseId: "exercise", setId: "set", catalogId: null },
      assignmentId: "assignment-1",
      plan: minimalWorkoutPlan,
      weekPos: 0,
      dayPos: 0,
      exercisePos: 0,
      setPos: 0,
      actual: { reps: 1, target: { type: "absolute", value: -5, unit: "kg" } },
    });
    expect(result.ok).toBe(false);
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("completes the latest stored workout through the atomic RPC", async () => {
    mockRpc.mockResolvedValue({ data: { plan: minimalWorkoutPlan, allDaysDone: false, maxChanged: true, setStatuses: [{ setIndex: 0, status: "completed" }] }, error: null });
    const result = await completeDay("assignment-1", 0, 1);
    expect(mockRpc).toHaveBeenCalledWith("complete_workout_day", { p_assignment_id: "assignment-1", p_week_pos: 0, p_day_pos: 1 });
    expect(result).toMatchObject({ ok: true, plan: minimalWorkoutPlan, maxChanged: true });
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("rejects an invalid completion result instead of trusting unvalidated plan JSON", async () => {
    mockRpc.mockResolvedValue({ data: { plan: { broken: true } }, error: null });
    expect(await completeDay("assignment-1", 0, 0)).toMatchObject({ ok: false, code: "db_error" });
  });

  it.each([
    ["P0002", "not_found"],
    ["22023", "validation_error"],
    ["XX000", "db_error"],
  ])("maps atomic save error %s to %s", async (code, expected) => {
    mockRpc.mockResolvedValue({
      data: null,
      error: { code, message: "Save rejected" },
    });
    const result = await saveWorkoutSetActuals({
      identity: { exerciseId: "exercise", setId: "set", catalogId: null },
      assignmentId: "assignment-1",
      plan: minimalWorkoutPlan,
      weekPos: 0,
      dayPos: 0,
      exercisePos: 0,
      setPos: 0,
      actual: null,
    });
    expect(result).toEqual({
      ok: false,
      code: expected,
      message: "Save rejected",
    });
  });

  it("lists non-active assigned plans for an athlete and coach", async () => {
    mockFrom.mockReturnValue({ select: mockSelect });
    mockSelect.mockReturnValue({ eq: mockEq });
    mockEq.mockReturnValue({ eq: mockEq, neq: mockNeq });
    mockNeq.mockReturnValue({ order: mockOrder });
    mockOrder.mockResolvedValue({
      data: [
        {
          id: "assignment-2",
          athlete_id: "athlete-1",
          coach_id: "coach-1",
          plan_data: minimalWorkoutPlan,
          status: "completed",
          assigned_at: "2026-01-01T00:00:00.000Z",
          completed_at: "2026-02-01T00:00:00.000Z",
          unassigned_at: null,
          plan_version_id: null,
        },
        {
          id: "assignment-3",
          athlete_id: "athlete-1",
          coach_id: "coach-1",
          plan_data: minimalWorkoutPlan,
          status: "unassigned",
          assigned_at: "2025-12-01T00:00:00.000Z",
          completed_at: null,
          unassigned_at: "2026-06-12T00:00:00.000Z",
          plan_version_id: null,
        },
      ],
      error: null,
    });

    const result = await listAthleteAssignedPlans("athlete-1", "coach-1");

    expect(result).toEqual({
      ok: true,
      plans: [
        expect.objectContaining({ id: "assignment-2", status: "completed" }),
        expect.objectContaining({ id: "assignment-3", status: "unassigned" }),
      ],
    });
    expect(mockEq).toHaveBeenCalledWith("athlete_id", "athlete-1");
    expect(mockEq).toHaveBeenCalledWith("coach_id", "coach-1");
    expect(mockNeq).toHaveBeenCalledWith("status", "active");
  });

  it("lists non-active plans via coach link discovery", async () => {
    const mockRpc = vi.fn().mockResolvedValue({
      data: [
        {
          relationship_id: "rel-1",
          status: "active",
          coach_id: "coach-1",
          coach_name: "Coach Alex",
          requested_at: "2026-01-01T00:00:00.000Z",
          linked_at: "2026-01-02T00:00:00.000Z",
        },
      ],
      error: null,
    });

    mockFrom.mockReturnValue({ select: mockSelect });
    mockSelect.mockReturnValue({ eq: mockEq });
    mockEq.mockReturnValue({ eq: mockEq, neq: mockNeq });
    mockNeq.mockReturnValue({ order: mockOrder });
    mockOrder.mockResolvedValue({
      data: [
        {
          id: "assignment-2",
          athlete_id: "athlete-1",
          coach_id: "coach-1",
          plan_data: minimalWorkoutPlan,
          status: "completed",
          assigned_at: "2026-01-01T00:00:00.000Z",
          completed_at: "2026-02-01T00:00:00.000Z",
          unassigned_at: null,
          plan_version_id: null,
        },
      ],
      error: null,
    });

    const mockClient = {
      from: mockFrom,
      rpc: mockRpc,
    };

    const result = await listMyPlanHistory("athlete-1", mockClient as never);

    expect(result).toEqual({
      ok: true,
      plans: [expect.objectContaining({ id: "assignment-2", status: "completed" })],
    });
    expect(mockRpc).toHaveBeenCalledWith("get_athlete_coach_link");
  });

  it("returns empty history when no coach link exists", async () => {
    const mockRpc = vi.fn().mockResolvedValue({ data: [], error: null });
    const mockClient = {
      from: mockFrom,
      rpc: mockRpc,
    };

    const result = await listMyPlanHistory("athlete-1", mockClient as never);

    expect(result).toEqual({ ok: true, plans: [] });
    expect(mockFrom).not.toHaveBeenCalled();
  });
});
