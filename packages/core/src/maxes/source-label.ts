const SOURCE_LABELS: Record<string, string> = {
  logged_single: "Logged single",
  coach_entered: "Coach",
  athlete_entered: "Athlete",
  estimated_from_log: "Retired estimate",
};

export function maxSourceLabel(source: string | undefined): string {
  return SOURCE_LABELS[source ?? ""] ?? "Tested";
}
