import type { Meta, StoryObj } from "@storybook/react-native";
import { useState } from "react";
import { createDemoData } from "@/lib/demo/seed";
import { PlanEditor } from "../plan-editor/plan-editor";
import { useWorkoutLog } from "../workout/use-workout-log";
import { WorkoutDay } from "../workout/workout-day";
import { AssignedPlanList } from "./assigned-plan-list";
import { PlanProgress } from "./plan-progress";
import { PlanViewer } from "./plan-viewer";

const { assignments, plans } = createDemoData();
const current = assignments[0];
const template = plans[0].versions[0].plan;

const meta = { title: "Training/Plan", component: PlanViewer, args: { plan: template } } satisfies Meta<typeof PlanViewer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Prescribed: Story = {};
export const Trained: Story = { args: { plan: current.plan } };
export const Progress: Story = { render: () => <PlanProgress plan={current.plan} /> };
export const History: Story = { render: () => <AssignedPlanList plans={assignments.slice(1, 3)} onOpen={() => {}} /> };

/** Switch the role above to Athlete: only athletes can save sets. */
function Logging() {
  const workout = useWorkoutLog(current.id);
  return (
    <WorkoutDay
      assignmentId={current.id}
      day={template.weeks[1].days[1]}
      position={{ weekPos: 1, dayPos: 1 }}
      workout={workout}
      maxesByExerciseId={{ "ex-bench": { value: 62.5, unit: "kg" } }}
      onCompleted={() => {}}
    />
  );
}
export const Workout: Story = { render: () => <Logging /> };

function Editing() {
  const [plan, setPlan] = useState(template);
  return <PlanEditor plan={plan} onChange={setPlan} />;
}
export const Editor: Story = { render: () => <Editing /> };
