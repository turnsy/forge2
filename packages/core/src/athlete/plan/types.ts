import type { WorkoutPlan } from "../../plans/workout-plan";

export type AssignedPlanStatus = "active" | "completed" | "unassigned";

export type AssignedPlan = {
  id: string;
  athleteId: string;
  coachId: string;
  status: AssignedPlanStatus;
  assignedAt: string;
  completedAt: string | null;
  unassignedAt: string | null;
  planVersionId: string | null;
  plan: WorkoutPlan;
};
