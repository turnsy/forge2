import { notFound } from "next/navigation";
import { CoachAthleteDetailView } from "@/components/coach-athlete-detail-view";
import { PageShell } from "@/components/ui";
import { requireRole } from "@/lib/auth/session";
import { parseCoachAthleteDetailTab } from "@/lib/coach/athlete-detail-tabs";
import { loadCoachAthleteDetail } from "@/lib/coach/athlete-detail";

export default async function CoachAthleteDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ athleteId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const coach = await requireRole("coach");
  const { athleteId } = await params;
  const { tab } = await searchParams;
  const initialTab = parseCoachAthleteDetailTab(tab);
  const detail = await loadCoachAthleteDetail(coach.id, athleteId);

  if (!detail) {
    notFound();
  }

  return (
    <PageShell back={{ href: "/coach/athletes", ariaLabel: "Back to athletes" }}>
      <CoachAthleteDetailView
        relationship={detail.relationship}
        activePlan={detail.activePlan}
        previousPlans={detail.previousPlans}
        initialTab={initialTab}
      />
    </PageShell>
  );
}
