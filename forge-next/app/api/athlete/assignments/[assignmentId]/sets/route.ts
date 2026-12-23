import type { SaveSetInput } from "@forge/core/api/contract";
import { saveSetActualsAction } from "@/lib/athlete/plan/actions";
import { HttpError, readJson, unwrap, withRole } from "@/lib/api/route";

function parseSaveSet(body: Record<string, unknown>): SaveSetInput {
  const { weekPos, dayPos, exercisePos, setPos, actual, identity } = body as Partial<SaveSetInput>;
  const positions = [weekPos, dayPos, exercisePos, setPos];
  if (
    !positions.every(Number.isInteger) ||
    actual === undefined ||
    typeof identity?.exerciseId !== "string" ||
    typeof identity.setId !== "string"
  ) {
    throw new HttpError(400, "Invalid workout set");
  }
  return body as SaveSetInput;
}

// The action checks ownership and validates the result against the plan schema.
export const PUT = withRole<{ assignmentId: string }>(
  "athlete",
  async ({ request, params }) => {
    const input = parseSaveSet(await readJson(request));
    return unwrap(
      await saveSetActualsAction(
        params.assignmentId,
        input.weekPos,
        input.dayPos,
        input.exercisePos,
        input.setPos,
        input.actual,
        {
          exerciseId: input.identity.exerciseId,
          setId: input.identity.setId,
          catalogId: input.identity.catalogId ?? null,
        },
      ),
    );
  },
);
