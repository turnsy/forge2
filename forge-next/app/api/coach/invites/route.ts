import { listCoachPendingInvites } from "@/lib/links/repository";
import { withRole } from "@/lib/api/route";

export const GET = withRole("coach", async () => ({
  invites: await listCoachPendingInvites(),
}));
