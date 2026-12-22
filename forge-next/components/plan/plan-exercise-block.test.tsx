import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PlanExerciseBlock } from "@/components/plan/plan-exercise-block";
import { makeExercise, makeSet } from "@forge/core/testing/plan-fixtures";

vi.mock("@/components/exercises/exercise-videos", () => ({
  useExerciseVideo: (id?: string) => id === "with-video" ? "https://youtu.be/demo" : undefined,
}));

describe("PlanExerciseBlock", () => {
  it("shows a video icon when exercise has a videoUrl", () => {
    render(
      <PlanExerciseBlock
        exercise={makeExercise({
          name: "Back Squat",
          resolvedExerciseId: "with-video",
        })}
        view="coach"
      />,
    );

    expect(screen.getByLabelText("Video link attached")).toBeInTheDocument();
  });

  it("hides the video icon when exercise has no videoUrl", () => {
    render(
      <PlanExerciseBlock exercise={makeExercise({ name: "Back Squat" })} view="coach" />,
    );

    expect(screen.queryByLabelText("Video link attached")).not.toBeInTheDocument();
  });

  it("shows the percentage basis when it differs from the exercise name", () => {
    render(
      <PlanExerciseBlock
        exercise={makeExercise({
          name: "Close Grip Bench",
          basisRaw: "Bench Press",
          sets: [
            makeSet({
              id: "set-1",
              planned: {
                type: "exact",
                reps: 5,
                target: { type: "percentage", value: 75, unit: "lb" },
              },
            }),
          ],
        })}
        view="coach"
      />,
    );

    expect(screen.getByText("Basis: Bench Press")).toBeInTheDocument();
  });

  it("shows the exercise name as basis when no custom basis is set on percentage sets", () => {
    render(
      <PlanExerciseBlock
        exercise={makeExercise({
          name: "Back Squat",
          sets: [
            makeSet({
              id: "set-1",
              planned: {
                type: "exact",
                reps: 5,
                target: { type: "percentage", value: 75, unit: "lb" },
              },
            }),
          ],
        })}
        view="coach"
      />,
    );

    expect(screen.getByText("Basis: Back Squat")).toBeInTheDocument();
  });

  it("hides basis when sets are not percentage based", () => {
    render(
      <PlanExerciseBlock exercise={makeExercise({ name: "Back Squat" })} view="coach" />,
    );

    expect(screen.queryByText(/^Basis:/)).not.toBeInTheDocument();
  });

  it("opens the video link in a new tab when the icon is clicked", async () => {
    const user = userEvent.setup();
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);

    render(
      <PlanExerciseBlock
        exercise={makeExercise({
          name: "Back Squat",
          resolvedExerciseId: "with-video",
        })}
        view="coach"
      />,
    );

    await user.click(screen.getByLabelText("Video link attached"));

    expect(openSpy).toHaveBeenCalledWith(
      "https://youtu.be/demo",
      "_blank",
      "noopener,noreferrer",
    );

    openSpy.mockRestore();
  });
});
