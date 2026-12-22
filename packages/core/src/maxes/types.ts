export type MaxSource =
  | "tested"
  | "coach_entered"
  | "athlete_entered"
  | "estimated_from_log"
  | "logged_single";

export type AthleteMaxRecord = {
  id: string;
  athlete_id: string;
  exercise_id: string;
  value: number;
  unit: string;
  source: MaxSource;
  logged_at: string;
  entry_order?: number;
  voided_at?: string | null;
};
