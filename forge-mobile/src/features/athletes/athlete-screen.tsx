import type { CoachAthleteDetail } from "@forge/core/api/contract";
import { errorMessage } from "@forge/core/api/errors";
import { formatDate } from "@forge/core/format/date";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ClipboardList, History, Pencil, Unlink } from "lucide-react-native";
import { useState } from "react";
import {
  Button,
  ConfirmSheet,
  EmptyState,
  ListGroup,
  ListRow,
  QueryView,
  Screen,
  SegmentedControl,
  Text,
  useToast,
} from "@/components/ui";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";
import { MaxFormSheet, type MaxDraft } from "../maxes/max-form-sheet";
import { MaxList } from "../maxes/max-list";
import { NEW_MAX } from "../maxes/maxes-screen";
import { AssignedPlanList } from "../plan/assigned-plan-list";
import { ProfileSummary } from "../profile/profile-summary";
import { PlanProgress } from "../plan/plan-progress";
import { PlanViewer } from "../plan/plan-viewer";
import { AssignPlanSheet } from "../plans/assign-plan-sheet";
import { useAthlete } from "./use-athlete";

const TABS = [
  { value: "plan", label: "Plan" },
  { value: "history", label: "History" },
  { value: "maxes", label: "Maxes" },
  { value: "profile", label: "Profile" },
] as const;

type Tab = (typeof TABS)[number]["value"];

export type AthleteNavigation = {
  onBack: () => void;
  onEditPlan: () => void;
  onEditProfile: (athleteName: string) => void;
  onOpenHistory: (assignmentId: string) => void;
  onOpenMax: (exerciseId: string) => void;
};

export function AthleteScreen({ athleteId, ...navigation }: { athleteId: string } & AthleteNavigation) {
  const athlete = useAthlete(athleteId);
  const [tab, setTab] = useState<Tab>("plan");
  return (
    <Screen
      title={athlete.data?.relationship.athleteName ?? "Athlete"}
      onBack={navigation.onBack}
      onRefresh={() => athlete.refetch()}
    >
      <QueryView query={athlete}>
        {(detail) => (
          <>
            <SegmentedControl label="Athlete details" options={TABS} value={tab} onChange={setTab} />
            {tab === "plan" ? <CurrentPlanTab detail={detail} onEdit={navigation.onEditPlan} /> : null}
            {tab === "history" ? <HistoryTab detail={detail} onOpen={navigation.onOpenHistory} /> : null}
            {tab === "maxes" ? <MaxesTab athleteId={athleteId} onOpen={navigation.onOpenMax} /> : null}
            {tab === "profile" ? <ProfileTab detail={detail} onEdit={navigation.onEditProfile} onUnlinked={navigation.onBack} /> : null}
          </>
        )}
      </QueryView>
    </Screen>
  );
}

function CurrentPlanTab({ detail, onEdit }: { detail: CoachAthleteDetail; onEdit: () => void }) {
  const { relationship, activePlan } = detail;
  const [assigning, setAssigning] = useState(false);
  return (
    <>
      {activePlan ? (
        <>
          <Text variant="title">{activePlan.plan.name}</Text>
          <PlanProgress plan={activePlan.plan} />
          <ListGroup>
            <ListRow title="Edit plan" icon={Pencil} onPress={onEdit} />
            <ListRow title="Assign a different plan" icon={ClipboardList} onPress={() => setAssigning(true)} />
          </ListGroup>
          <PlanViewer key={activePlan.id} plan={activePlan.plan} view="athlete" />
        </>
      ) : (
        <EmptyState
          icon={ClipboardList}
          title="No plan assigned"
          description="Assign a plan to start tracking this athlete’s progress."
          action={<Button label="Assign plan" size="sm" onPress={() => setAssigning(true)} />}
        />
      )}
      <AssignPlanSheet
        open={assigning}
        athlete={{ id: relationship.athleteId, name: relationship.athleteName }}
        replaces={activePlan?.plan.name}
        onClose={() => setAssigning(false)}
      />
    </>
  );
}

function HistoryTab({ detail, onOpen }: { detail: CoachAthleteDetail; onOpen: (id: string) => void }) {
  if (detail.previousPlans.length === 0) {
    return (
      <EmptyState
        icon={History}
        title="No previous plans"
        description="Completed and unassigned plans will appear here."
      />
    );
  }
  return <AssignedPlanList plans={detail.previousPlans} onOpen={onOpen} />;
}

function MaxesTab({ athleteId, onOpen }: { athleteId: string; onOpen: (exerciseId: string) => void }) {
  const [draft, setDraft] = useState<MaxDraft | null>(null);
  return (
    <>
      <Button label="Add max" variant="secondary" onPress={() => setDraft(NEW_MAX)} />
      <MaxList athleteId={athleteId} onOpen={onOpen} onAdd={() => setDraft(NEW_MAX)} />
      <MaxFormSheet athleteId={athleteId} draft={draft} onClose={() => setDraft(null)} />
    </>
  );
}

function ProfileTab({
  detail: { relationship },
  onEdit,
  onUnlinked,
}: {
  detail: CoachAthleteDetail;
  onEdit: (athleteName: string) => void;
  onUnlinked: () => void;
}) {
  const api = useApi();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const unlink = useMutation({
    mutationFn: () => api.updateLink(relationship.relationshipId, "unlink"),
    onSuccess: () => {
      toast(`${relationship.athleteName} unlinked`);
      onUnlinked();
      // This athlete's page is no longer readable, so drop it instead of refetching.
      queryClient.removeQueries({ queryKey: queryKeys.athlete(relationship.athleteId) });
      queryClient.removeQueries({ queryKey: queryKeys.profile(relationship.athleteId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allAthletes });
    },
  });
  return (
    <>
      <ListGroup>
        <ListRow title="Name" value={relationship.athleteName} />
        <ListRow title="Email" value={relationship.athleteEmail} />
        {relationship.linkedAt ? <ListRow title="Joined" value={formatDate(relationship.linkedAt)} /> : null}
      </ListGroup>
      <ProfileSummary athleteId={relationship.athleteId} onEdit={() => onEdit(relationship.athleteName)} />
      <ListGroup>
        <ListRow title="Unlink athlete" icon={Unlink} tone="danger" trailing={null} onPress={() => setConfirming(true)} />
      </ListGroup>
      <ConfirmSheet
        destructive
        open={confirming}
        title="Unlink athlete?"
        description={`You will no longer be linked to ${relationship.athleteName}. You will lose access to their active plan and progress.`}
        confirmLabel="Unlink athlete"
        pending={unlink.isPending}
        error={unlink.error ? errorMessage(unlink.error) : null}
        onConfirm={() => unlink.mutate()}
        onClose={() => setConfirming(false)}
      />
    </>
  );
}
