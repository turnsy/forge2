import type { WorkoutPlan } from "./workout-plan";

export type CoachPlanListItem = {
  id: string;
  title: string;
  weekCount: number;
  createdAt: string;
};

export type PlanActionResult =
  | { ok: true }
  | { ok: false; error: string };

export type PlanViewerView = "coach" | "athlete";

export type CoachPlanDetail = {
  id: string;
  createdAt: string;
  plan: WorkoutPlan;
};

export type CoachPlanVersionListItem = {
  id: string;
  changeSummary: string | null;
  createdAt: string;
  createdBy: string;
  isActive: boolean;
};

export type CoachPlanDeleteInfo = {
  planTitle: string;
  activeAssignmentCount: number;
};
