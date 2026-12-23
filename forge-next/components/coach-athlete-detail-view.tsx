"use client";

import { AthleteMetadataEditor } from "@/components/metadata/athlete-metadata-editor";
import { MobileHeaderContent } from "@/components/ui/mobile-app-header";
import { XIcon } from "@/components/icons/x-icon";
import { useState } from "react";
import { PencilIcon } from "@/components/icons/pencil-icon";
import { CoachAthleteDetailActions } from "@/components/coach-athlete-detail-actions";
import { CoachAthletePlanActions } from "@/components/coach-athlete-plan-actions";
import { CompletionProgressRing } from "@/components/completion-progress-ring";
import { PlanDayNavigator } from "@/components/plan/plan-day-navigator";
import { PlanViewerMeta } from "@/components/plan/plan-viewer-meta";
import {
  Button,
  EmptyState,
  List,
  ListRow,
  Message,
  MetaGroup,
  MetaItem,
  PageBackButton,
  PageHeader,
  ScrollPage,
  Tab,
  TabList,
  TabPanel,
  Tabs,
} from "@/components/ui";
import { CoachAthleteMaxesTab } from "@/components/coach-athlete-maxes-tab";
import { formatDate } from "@forge/core/format/date";
import type { CoachAthleteDetailTab } from "@/lib/coach/athlete-detail-tabs";
import { computePlanCompletionPercent } from "@forge/core/athlete/plan/domain";
import { getAssignedPlanHistoryMeta } from "@forge/core/athlete/plan/display";
import { useSaveAssignedPlan } from "@/lib/coach/assigned-plan/use-save-assigned-plan";
import { isDayEditable } from "@forge/core/plans/plan-editability";
import type { AssignedPlan } from "@forge/core/athlete/plan/types";
import type { CoachAthleteRelationship } from "@forge/core/links/types";
import type { WorkoutPlan } from "@forge/core/plans/workout-plan";

function AssignmentStatusBadge({ status }: { status: AssignedPlan["status"] }) {
  const baseClass =
    "inline-flex min-w-[5.75rem] justify-center rounded-full px-2.5 py-0.5 text-center text-xs font-medium";

  if (status === "completed") {
    return (
      <span
        className={`${baseClass} border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300`}
      >
        Completed
      </span>
    );
  }

  return (
    <span
      className={`${baseClass} border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200`}
    >
      Aborted
    </span>
  );
}

function SaveStatusLabel({
  status,
}: {
  status: "idle" | "saving" | "saved";
}) {
  if (status === "idle") {
    return null;
  }

  const label = status === "saving" ? "Saving..." : "Saved";

  return (
    <span className="text-xs text-zinc-500 dark:text-zinc-400" aria-live="polite">
      {label}
    </span>
  );
}

function CoachAssignedPlanPanel({
  assignedPlan,
  onBack,
  allowEditing = false,
}: {
  assignedPlan: AssignedPlan;
  onBack?: () => void;
  allowEditing?: boolean;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editPlan, setEditPlan] = useState<WorkoutPlan | null>(null);
  const { saveAssignedPlan, saveStatus, saveError } = useSaveAssignedPlan(assignedPlan.id);

  const plan = isEditing && editPlan ? editPlan : assignedPlan.plan;

  const completionPercent = computePlanCompletionPercent(plan);
  const isSaving = saveStatus === "saving";

  function handleEnterEditMode() {
    setEditPlan(structuredClone(assignedPlan.plan));
    setIsEditing(true);
  }

  function handleCancelEdit() {
    setEditPlan(null);
    setIsEditing(false);
  }

  async function handleSave() {
    if (!editPlan) {
      return;
    }

    const result = await saveAssignedPlan({ plan: editPlan });
    if (result !== null) {
      setIsEditing(false);
      setEditPlan(null);
    }
  }

  return (
    <div className="space-y-6">
      {onBack ? <MobileHeaderContent title={plan.name} actions={<button type="button" aria-label="Close plan history" onClick={onBack}><XIcon /></button>} /> : null}
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {onBack ? (
              <PageBackButton ariaLabel="Back to history" onClick={onBack} />
            ) : null}
            <h2 className="min-w-0 text-lg font-semibold text-surface-foreground">
              {plan.name}
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {isEditing ? <SaveStatusLabel status={saveStatus} /> : null}
            <CompletionProgressRing percent={completionPercent} size={40} />
          </div>
        </div>
        <div className="flex w-full flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <PlanViewerMeta plan={plan} layout="row" showDiscipline={false} />
          {allowEditing ? (
            <div className="flex w-full flex-col gap-2 md:w-auto md:flex-row md:items-center">
              {isEditing ? (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    fullWidth={false}
                    className="w-full md:w-auto"
                    disabled={isSaving}
                    onClick={handleCancelEdit}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    fullWidth={false}
                    className="w-full md:w-auto"
                    disabled={isSaving}
                    onClick={() => void handleSave()}
                  >
                    {isSaving ? "Saving…" : "Save"}
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  fullWidth={false}
                  className="w-full md:w-auto"
                  icon={<PencilIcon />}
                  onClick={handleEnterEditMode}
                >
                  Edit plan
                </Button>
              )}
            </div>
          ) : null}
        </div>
        {saveError ? <Message tone="error">{saveError}</Message> : null}
      </div>
      <PlanDayNavigator
        plan={plan}
        view="coach"
        readOnly={!isEditing}
        onPlanChange={isEditing ? setEditPlan : undefined}
        disabled={isSaving}
        canEditDay={isEditing ? isDayEditable : undefined}
      />
    </div>
  );
}

function PreviousPlansTab({
  previousPlans,
}: {
  previousPlans: AssignedPlan[];
}) {
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const selectedPlan =
    previousPlans.find((plan) => plan.id === selectedPlanId) ?? null;

  if (previousPlans.length === 0) {
    return (
      <EmptyState
        title="No previous plans"
        description="Completed and unassigned plans will appear here."
      />
    );
  }

  if (selectedPlan) {
    return (
      <CoachAssignedPlanPanel
        assignedPlan={selectedPlan}
        onBack={() => setSelectedPlanId(null)}
      />
    );
  }

  return (
    <List>
      {previousPlans.map((plan, index) => {
        const historyMeta = getAssignedPlanHistoryMeta(plan);

        return (
        <ListRow
          key={plan.id}
          appearIndex={index}
          leading={
            <button
              type="button"
              onClick={() => setSelectedPlanId(plan.id)}
              className="text-left"
            >
              <h2 className="text-base font-semibold text-surface-foreground">
                {plan.plan.name}
              </h2>
            </button>
          }
          meta={
            <MetaGroup>
              <MetaItem label={historyMeta.label} value={historyMeta.value} />
            </MetaGroup>
          }
          actions={<AssignmentStatusBadge status={plan.status} />}
        />
        );
      })}
    </List>
  );
}

export function CoachAthleteDetailView({
  relationship,
  activePlan,
  previousPlans,
  initialTab = "current-plan",
}: {
  relationship: CoachAthleteRelationship;
  activePlan: AssignedPlan | null;
  previousPlans: AssignedPlan[];
  initialTab?: CoachAthleteDetailTab;
}) {
  const maxesListUrl = `/api/coach/athletes/${relationship.athleteId}/maxes`;

  return (
    <Tabs defaultTab={initialTab}>
      <ScrollPage
        header={<PageHeader title={relationship.athleteName} />}
        subHeader={
          <TabList>
            <Tab id="current-plan">Current plan</Tab>
            <Tab id="previous-plans">History</Tab>
            <Tab id="maxes">Maxes</Tab>
            <Tab id="info">Profile</Tab>
          </TabList>
        }
        scrollClassName="flex flex-col gap-6"
      >
        <TabPanel id="current-plan">
          {!activePlan ? (
            <EmptyState
              title="No plan assigned"
              description="Assign a plan to start tracking this athlete's progress."
              action={<CoachAthletePlanActions relationship={relationship} />}
            />
          ) : (
            <CoachAssignedPlanPanel assignedPlan={activePlan} allowEditing />
          )}
        </TabPanel>

        <TabPanel id="previous-plans">
          <PreviousPlansTab previousPlans={previousPlans} />
        </TabPanel>

        <TabPanel id="maxes">
          <CoachAthleteMaxesTab listUrl={maxesListUrl} saveUrl={maxesListUrl} />
        </TabPanel>

        <TabPanel id="info">
          <AthleteMetadataEditor athleteId={relationship.athleteId} />
          <div className="space-y-6">
            <MetaGroup>
              <MetaItem label="Name" value={relationship.athleteName} />
              {relationship.athleteEmail ? (
                <MetaItem label="Email" value={relationship.athleteEmail} />
              ) : null}
              {relationship.linkedAt ? (
                <MetaItem label="Joined" value={formatDate(relationship.linkedAt)} />
              ) : null}
            </MetaGroup>
            <CoachAthleteDetailActions relationship={relationship} />
          </div>
        </TabPanel>
      </ScrollPage>
    </Tabs>
  );
}
