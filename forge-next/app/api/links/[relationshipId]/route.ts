import type { LinkAction } from "@forge/core/api/contract";
import {
  acceptCoachLinkAction,
  cancelCoachLinkRequestAction,
  rejectCoachLinkAction,
  unlinkCoachAthleteAction,
} from "@/lib/links/actions";
import { HttpError, readJson, unwrapAction, withRole } from "@/lib/api/route";

// The database functions check that the caller is part of the relationship.
const actions = {
  accept: acceptCoachLinkAction,
  reject: rejectCoachLinkAction,
  cancel: cancelCoachLinkRequestAction,
  unlink: unlinkCoachAthleteAction,
} satisfies Record<LinkAction, unknown>;

export const POST = withRole<{ relationshipId: string }>(
  "any",
  async ({ request, params }) => {
    const { action } = await readJson(request);
    if (typeof action !== "string" || !Object.hasOwn(actions, action)) {
      throw new HttpError(400, "Unknown link action");
    }
    return unwrapAction(await actions[action as LinkAction](params.relationshipId));
  },
);
