"use client";

import { CoachWorkspaceView } from "@/components/coach/coach-workspace-view";
import { usePersistCaughtUpSession } from "@/lib/chat/adapters/plan/use-persist-caught-up-session";
import { useEffect, useState } from "react";
import { CoachSessionLoadingView } from "@/components/coach/coach-session-loading-view";
import {
  isCoachEveSessionLoading,
  useCoachEveCatchUp,
} from "@/lib/chat/adapters/plan/coach-eve-session";
import { type CoachWorkspaceSnapshot } from "@/lib/chat/session-types";
import { COACH_WORKSPACE_HOME_NAVIGATE_EVENT } from "@/lib/chat/session-url";
import type { UserRole } from "@forge/core/auth/types";
import type { WorkoutPlan } from "@forge/core/plans/workout-plan";

export function CoachWorkspace(
  props: {
    firstName: string;
    role: UserRole;
    planId?: string;
    initialPlan?: WorkoutPlan;
    initialSession?: {
      id: string;
      snapshot: CoachWorkspaceSnapshot;
      createdAt: string;
      updatedAt: string;
    };
    stripPlanIdOnClear?: boolean;
    promptEnabled?: boolean;
  },
) {
  const catchUp = useCoachEveCatchUp(props.initialSession);
  const [homeWorkspaceEpoch, setHomeWorkspaceEpoch] = useState(0);

  useEffect(() => {
    if (props.initialSession) {
      return;
    }

    function handleHomeNavigate() {
      setHomeWorkspaceEpoch((epoch) => epoch + 1);
    }

    window.addEventListener(
      COACH_WORKSPACE_HOME_NAVIGATE_EVENT,
      handleHomeNavigate,
    );
    return () => {
      window.removeEventListener(
        COACH_WORKSPACE_HOME_NAVIGATE_EVENT,
        handleHomeNavigate,
      );
    };
  }, [props.initialSession]);

  usePersistCaughtUpSession(props.initialSession, catchUp);

  if (isCoachEveSessionLoading(catchUp.loadPhase)) {
    return <CoachSessionLoadingView />;
  }

  if (catchUp.loadPhase === "error") {
    return (
      <div
        className="flex min-h-0 flex-1 flex-col items-center justify-center p-6"
        role="alert"
      >
        <p className="text-sm text-surface-muted">{catchUp.errorMessage}</p>
      </div>
    );
  }

  const sessionKey = props.initialSession?.id ?? "coach-home";
  const resuming = catchUp.loadPhase === "resuming";

  return (
    <CoachWorkspaceView
      // Remount when the live tail settles so the Eve agent store is always
      // created from a complete, consistent event log.
      key={`${sessionKey}:${homeWorkspaceEpoch}:${resuming ? "resuming" : "settled"}`}
      {...props}
      syncedEvents={catchUp.events}
      resuming={resuming}
      initialFinalizeReason={resuming ? null : catchUp.finalizeReason}
      onStopResuming={catchUp.stopResuming}
    />
  );
}

