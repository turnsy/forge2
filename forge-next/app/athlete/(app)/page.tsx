import { AthleteLinkForm } from "@/components/athlete-link-form";
import { AthleteLinkPendingView } from "@/components/athlete-link-pending-view";
import { AthletePlanEntryView } from "@/components/athlete-plan-entry-view";
import { NoPlanAssignedView } from "@/components/no-plan-assigned-view";
import { PageShell } from "@/components/ui";
import { requireRole } from "@/lib/auth/session";
import { loadAthleteHome } from "@/lib/athlete/plan/home";
import { findCurrentDay } from "@forge/core/athlete/plan/domain";

const centeredMainClass =
  "mx-auto flex min-h-full max-w-3xl flex-1 items-center justify-center p-4 md:p-8";

const stackedMainClass =
  "mx-auto flex min-h-full max-w-3xl flex-col gap-6 p-4 md:p-8";

export default async function AthletePage() {
  const user = await requireRole("athlete");
  const { link, assignment, maxesByExerciseId } = await loadAthleteHome(user.id);

  if (!link) {
    return (
      <main className={centeredMainClass}>
        <AthleteLinkForm />
      </main>
    );
  }

  if (link.status === "pending") {
    return (
      <main className={stackedMainClass}>
        <AthleteLinkPendingView link={link} />
      </main>
    );
  }

  if (!assignment || !findCurrentDay(assignment.plan)) {
    return (
      <main className={stackedMainClass}>
        <NoPlanAssignedView />
      </main>
    );
  }

  return (
    <PageShell>
      <AthletePlanEntryView
        assignmentId={assignment.id}
        plan={assignment.plan}
        coachName={link.coachName}
        maxesByExerciseId={maxesByExerciseId}
      />
    </PageShell>
  );
}
