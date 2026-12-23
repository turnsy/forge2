import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { WorkoutPlanArtifactPreview } from "@/components/artifact/workout-plan-artifact-preview";
import { minimalWorkoutPlan } from "@forge/core/testing/plan-fixtures";

vi.mock("@/lib/hooks/use-is-mobile", () => ({
  useIsMobile: () => false,
}));

describe("WorkoutPlanArtifactPreview", () => {
  it("renders editable plan navigation with required props", () => {
    render(
      <WorkoutPlanArtifactPreview
        plan={minimalWorkoutPlan}
        runStatus="done"
        disabled={false}
        onPlanChange={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("Week")).toBeInTheDocument();
    expect(screen.getByLabelText("Exercise")).toHaveValue("Back Squat");
  });

  it("keeps safe-area scroll spacing without reserving bottom navigation space", () => {
    const { container } = render(
      <WorkoutPlanArtifactPreview
        plan={minimalWorkoutPlan}
        runStatus="done"
        disabled={false}
        onPlanChange={vi.fn()}
      />,
    );

    const scrollContainer = container.firstElementChild;
    expect(scrollContainer?.className).toContain("overflow-y-auto");
    expect(scrollContainer?.className).toContain("max-md:pb-[max(1rem");
  });

  it("locks artifact scroll while a turn is in progress", () => {
    const { container } = render(
      <WorkoutPlanArtifactPreview
        plan={minimalWorkoutPlan}
        runStatus="sandbox"
        disabled={false}
        onPlanChange={vi.fn()}
      />,
    );

    const scrollContainer = container.firstElementChild;
    expect(scrollContainer?.className).toContain("overflow-hidden");
    expect(scrollContainer?.className).not.toContain("overflow-y-auto");
    expect(screen.getByText("Building")).toBeInTheDocument();
  });

  it("shows spinner overlay while generating", () => {
    render(
      <WorkoutPlanArtifactPreview
        plan={minimalWorkoutPlan}
        runStatus="generating"
        phase="streaming"
        disabled={false}
        onPlanChange={vi.fn()}
      />,
    );

    expect(screen.getByText("Generating")).toBeInTheDocument();
  });
});
