"use client";

import { useEffect } from "react";
import { useCoachEveCatchUp } from "@/lib/chat/adapters/plan/coach-eve-session";
import { saveSessionSnapshot } from "@/lib/chat/actions";
import {
  buildPersistedCoachSnapshot,
} from "@/lib/chat/adapters/plan/coach-eve-persist";
import { isTurnComplete } from "@/lib/chat/adapters/plan/replay-eve-session";
import {
  getPersistedEveEvents,
  toEveSessionState,
  withForgeSessionId,
  type CoachWorkspaceSnapshot,
} from "@/lib/chat/session-types";

/** Saves turns that finished on the server while this session was closed. */
export function usePersistCaughtUpSession(
  initialSession: { id: string; snapshot: CoachWorkspaceSnapshot } | undefined,
  catchUp: ReturnType<typeof useCoachEveCatchUp>,
): void {
  useEffect(() => {
    if (!initialSession || catchUp.loadPhase !== "ready") {
      return;
    }

    const snapshot = withForgeSessionId(
      initialSession.id,
      initialSession.snapshot,
    );
    const eve = snapshot.eve;

    if (!eve?.sessionId) {
      return;
    }

    const persisted = getPersistedEveEvents(snapshot);
    const replayAdvanced =
      catchUp.events.length > persisted.length ||
      (persisted.length > 0 &&
        !isTurnComplete(persisted) &&
        isTurnComplete(catchUp.events));
    const needsMarker =
      catchUp.finalizeReason === "stopped" ||
      catchUp.finalizeReason === "interrupted";

    if (!replayAdvanced && !needsMarker) {
      return;
    }

    void saveSessionSnapshot(
      initialSession.id,
      buildPersistedCoachSnapshot({
        messageAttachments: snapshot.messageAttachments,
        inputCardResponses: snapshot.inputCardResponses,
        forgeSessionId: initialSession.id,
        title: snapshot.title,
        session: toEveSessionState(eve, catchUp.events.length),
        events: catchUp.events,
        lastTurn:
          !isTurnComplete(catchUp.events) && catchUp.finalizeReason
            ? {
                status:
                  catchUp.finalizeReason === "stopped"
                    ? "stopped"
                    : "interrupted",
                eventCount: catchUp.events.length,
              }
            : null,
      }),
    );
  }, [
    catchUp.events,
    catchUp.finalizeReason,
    catchUp.loadPhase,
    initialSession,
  ]);
}
