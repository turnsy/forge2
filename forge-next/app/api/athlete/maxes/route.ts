import { withRole } from "@/lib/api/route";
import { createMaxResponse } from "@/lib/maxes/api";
import { listAthleteMaxesWithExerciseNames } from "@/lib/maxes/list-with-exercise-names";

export const GET = withRole("athlete", async ({ user }) => ({
  maxes: await listAthleteMaxesWithExerciseNames(user.id),
}));

export const POST = withRole("athlete", ({ request, user }) =>
  createMaxResponse(request, user.id, "athlete_entered"),
);
