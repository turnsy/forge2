import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { minimalWorkoutPlan } from "@forge/core/testing/plan-fixtures";

const mockCreatePlan = vi.fn();
const mockSavePlan = vi.fn();

vi.mock("@/lib/api/client", () => ({
  forgeApi: {
    coach: {
      createPlan: (...args: unknown[]) => mockCreatePlan(...args),
      savePlan: (...args: unknown[]) => mockSavePlan(...args),
    },
  },
}));

import { useSavePlan } from "@/lib/plans/use-save-plan";

describe("useSavePlan", () => {
  beforeEach(() => {
    mockCreatePlan.mockReset();
    mockSavePlan.mockReset();
    mockCreatePlan.mockResolvedValue({ planId: "plan-1" });
    mockSavePlan.mockResolvedValue(undefined);
  });

  it("creates a plan when planId is null", async () => {
    const { result } = renderHook(() => useSavePlan(null));

    let saved: { planId: string } | null = null;

    await act(async () => {
      saved = await result.current.savePlan({
        plan: minimalWorkoutPlan,
        title: "Plan",
      });
    });

    expect(saved).toEqual({ planId: "plan-1" });
    expect(mockCreatePlan).toHaveBeenCalled();
    expect(result.current.saveStatus).toBe("saved");
  });

  it("saves a version when planId is set", async () => {
    const { result } = renderHook(() => useSavePlan("plan-1"));

    await act(async () => {
      await result.current.savePlan({
        plan: minimalWorkoutPlan,
        title: "Plan",
      });
    });

    expect(mockSavePlan).toHaveBeenCalledWith("plan-1", {
      plan: minimalWorkoutPlan,
      title: "Plan",
    });
    expect(result.current.saveStatus).toBe("saved");
  });

  it("starts in the saved state when requested", () => {
    const { result } = renderHook(() =>
      useSavePlan("plan-1", { initialStatus: "saved" }),
    );

    expect(result.current.saveStatus).toBe("saved");
  });

  it("resets save status after edit save", async () => {
    const { result } = renderHook(() => useSavePlan("plan-1"));

    await act(async () => {
      await result.current.savePlan({
        plan: minimalWorkoutPlan,
        title: "Plan",
      });
    });

    act(() => {
      result.current.resetSaveStatus();
    });

    expect(result.current.saveStatus).toBe("idle");
  });

  it("surfaces save errors", async () => {
    mockCreatePlan.mockRejectedValue(new Error("Failed to save plan"));

    const { result } = renderHook(() => useSavePlan(null));

    await act(async () => {
      await result.current.savePlan({
        plan: minimalWorkoutPlan,
        title: "Plan",
      });
    });

    await waitFor(() => {
      expect(result.current.saveError).toBe("Failed to save plan");
      expect(result.current.saveStatus).toBe("idle");
    });
  });
});
