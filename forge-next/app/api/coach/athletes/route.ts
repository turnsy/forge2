import { withRole } from "@/lib/api/route";
import { listCoachAthletes } from "@/lib/athletes/repository";
import { listQueryFromUrl } from "@forge/core/lists/query";

export const GET = withRole("coach", ({ request }) =>
  listCoachAthletes(listQueryFromUrl(new URL(request.url))),
);
