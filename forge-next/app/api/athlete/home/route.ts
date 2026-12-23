import { loadAthleteHome } from "@/lib/athlete/plan/home";
import { withRole } from "@/lib/api/route";

export const GET = withRole("athlete", ({ user }) => loadAthleteHome(user.id));
