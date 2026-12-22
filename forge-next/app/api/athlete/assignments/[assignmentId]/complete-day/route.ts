import { completeDayAction } from "@/lib/athlete/plan/actions";
import { HttpError, readJson, unwrap, withRole } from "@/lib/api/route";

export const POST = withRole<{ assignmentId: string }>(
  "athlete",
  async ({ request, params }) => {
    const { weekPos, dayPos } = await readJson(request);
    if (!Number.isInteger(weekPos) || !Number.isInteger(dayPos)) {
      throw new HttpError(400, "Invalid workout day");
    }
    return unwrap(
      await completeDayAction(params.assignmentId, weekPos as number, dayPos as number),
    );
  },
);
