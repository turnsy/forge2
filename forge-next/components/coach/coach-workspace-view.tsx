"use client";

import { CoachArtifactPanel } from "@/components/coach/coach-artifact-panel";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { CoachConversationPanel } from "@/components/coach/coach-conversation-panel";
import { MobileComposerToolbar } from "@/components/coach/mobile-composer-toolbar";
import { ChatComposer } from "@/components/chat/chat-composer";
import { EyeIcon } from "@/components/icons/eye-icon";
import { SidebarToggleIcon } from "@/components/icons/sidebar-toggle-icon";
import { MobileHeaderContent } from "@/components/ui/mobile-app-header";
import { Button, IconButton } from "@/components/ui";
import {
  DESKTOP_ARTIFACT_COLUMN_CLASS,
  DESKTOP_ARTIFACT_SPLIT_WIDTH_CLASS,
  DESKTOP_CHAT_COLLAPSED_RAIL_CLASS,
  DESKTOP_CHAT_COLLAPSED_WIDTH,
  DESKTOP_CHAT_GRID_TRANSITION_CLASS,
  DESKTOP_CHAT_COLUMN_CLASS,
  DESKTOP_CHAT_TOGGLE_ROW_CLASS,
  DESKTOP_SPLIT_GRID_COLUMNS_EXPANDED,
  DESKTOP_WORKSPACE_HEIGHT_CLASS,
} from "@/lib/coach/desktop-workspace-layout";
import {
  MOBILE_COMPOSER_INSET_CLASS,
} from "@/lib/coach/mobile-workspace-layout";
import { artifactStructureKey } from "@/lib/coach/artifact-scroll";
import { isChatRunning } from "@/lib/chat";
import { useCoachPlanWorkspace } from "@/lib/chat/adapters/plan/use-coach-plan-workspace";
import type { TurnFinalizeReason } from "@/lib/chat/adapters/plan/turn-lifecycle";
import { type CoachWorkspaceSnapshot } from "@/lib/chat/session-types";
import {
  navigateToCoachHome,
  syncCoachSessionUrl,
  syncCoachWorkspaceUrl,
} from "@/lib/chat/session-url";
import { useOptionalSessionNavigation } from "@/lib/chat/session-navigation-context";
import type { UserRole } from "@forge/core/auth/types";
import { useIsMobile } from "@/lib/hooks/use-is-mobile";
import { useSavePlan } from "@/lib/plans/use-save-plan";
import {
  createPlanSnapshot,
  hasUnsavedPlanChanges,
} from "@forge/core/plans/snapshot";
import type { WorkoutPlan } from "@forge/core/plans/workout-plan";
import { roleLinkClass } from "@/lib/theme";
import type { HandleMessageStreamEvent } from "eve/client";

function ChatWorkspaceShell({
  children,
  headerClassName,
  className = "",
  headerStart,
  headerActions,
}: {
  children: ReactNode;
  headerClassName?: string;
  className?: string;
  headerStart?: ReactNode;
  headerActions?: ReactNode;
}) {
  const showHeader = Boolean(headerStart || headerActions);

  return (
    <div className={`flex min-h-0 flex-1 flex-col overflow-hidden${className ? ` ${className}` : ""}`}>
      {showHeader ? (
        <div className={headerClassName}>
          {headerStart ?? <span />}
          <div className="flex items-center gap-1">{headerActions}</div>
        </div>
      ) : null}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>
    </div>
  );
}

export function CoachWorkspaceView({
  firstName,
  role,
  planId: initialPlanId,
  initialPlan,
  initialSession,
  syncedEvents = [],
  resuming = false,
  initialFinalizeReason = null,
  onStopResuming,
  stripPlanIdOnClear = false,
  promptEnabled = true,
}: {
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
  syncedEvents?: readonly HandleMessageStreamEvent[];
  resuming?: boolean;
  initialFinalizeReason?: TurnFinalizeReason | null;
  onStopResuming?: () => void;
  stripPlanIdOnClear?: boolean;
  promptEnabled?: boolean;
}) {
  const router = useRouter();
  const isMobile = useIsMobile();
  const sessionNavigation = useOptionalSessionNavigation();
  const [showArtifact, setShowArtifact] = useState(Boolean(initialPlan));
  const [isChatCollapsed, setIsChatCollapsed] = useState(false);
  const [backlinkPlanId, setBacklinkPlanId] = useState<string | null>(
    initialPlanId ?? null,
  );
  const initialSavedSnapshot =
    initialPlan != null && initialPlanId
      ? createPlanSnapshot(initialPlan, initialPlan.name)
      : null;
  const savedSnapshotRef = useRef<string | null>(initialSavedSnapshot);
  const sessionIdRef = useRef("");

  const handleThreadBound = useCallback(
    ({
      sessionId,
      title,
    }: {
      sessionId: string;
      title: string | null;
    }) => {
      sessionNavigation?.registerNewSession({
        id: sessionId,
        title: title?.trim() || "New conversation",
        updatedAt: new Date().toISOString(),
      });
    },
    [sessionNavigation],
  );

  const handleSessionUrlNavigate = useCallback((sessionId: string) => {
    // Keep the live Eve stream on the current workspace instance. A hard
    // router navigation would remount and replay the live stream from storage.
    syncCoachSessionUrl(sessionId);
  }, []);

  const handleArtifactCleared = useCallback(() => {
    savedSnapshotRef.current = null;
    setShowArtifact(false);
    setIsChatCollapsed(false);
    setBacklinkPlanId(null);
    if (stripPlanIdOnClear) {
      syncCoachWorkspaceUrl({
        sessionId: sessionIdRef.current,
        planId: null,
      });
    }
  }, [stripPlanIdOnClear]);

  const {
    state,
    attachFiles,
    removeAttachment,
    sendMessage,
    respondToInput,
    updateInputDraft,
    stopResponse,
    leaveConversation,
    setArtifactTitle,
    setPlanId,
    setArtifact,
  } = useCoachPlanWorkspace(
    initialPlan
      ? {
          initialPlan,
          planId: initialPlanId,
          onArtifactCleared: handleArtifactCleared,
          onThreadInitialized: handleThreadBound,
          onSessionUrlNavigate: handleSessionUrlNavigate,
        }
      : initialSession
        ? {
            initialSession: {
              id: initialSession.id,
              snapshot: initialSession.snapshot,
            },
            syncedEvents,
            resuming,
            initialFinalizeReason,
            onStopResuming,
            onArtifactCleared: handleArtifactCleared,
          }
        : {
            onArtifactCleared: handleArtifactCleared,
            onThreadInitialized: handleThreadBound,
            onSessionUrlNavigate: handleSessionUrlNavigate,
          },
  );

  useEffect(() => {
    sessionIdRef.current = state.sessionId;
  }, [state.sessionId]);

  // Replayed show requests establish the initial baseline. Opening a saved
  // conversation starts in chat; only a new request may open its plan pane.
  const artifactShowRequest = state.artifactShowRequest ?? 0;
  const [lastArtifactShowRequest, setLastArtifactShowRequest] = useState(artifactShowRequest);
  if (artifactShowRequest !== lastArtifactShowRequest) {
    setLastArtifactShowRequest(artifactShowRequest);
    if (artifactShowRequest > lastArtifactShowRequest) setShowArtifact(true);
  }

  const activePlanId = state.planId;
  const resolvedBackPlanId = backlinkPlanId ?? activePlanId;
  const resolvedBackHref = resolvedBackPlanId
    ? `/coach/plans/${resolvedBackPlanId}`
    : undefined;

  const { saveStatus, saveError, savePlan, resetSaveStatus } =
    useSavePlan(activePlanId, {
      initialStatus: initialSavedSnapshot ? "saved" : undefined,
    });

  const showSplitPane = Boolean(state.currentArtifact) && showArtifact;
  const chatCollapsed = showSplitPane && isChatCollapsed;
  const artifactFadeKey = activePlanId ?? state.sessionId;
  const artifactScrollResetKey = state.currentArtifact
    ? `${artifactFadeKey}:${artifactStructureKey(state.currentArtifact)}`
    : "0";

  const toggleChatCollapsed = useCallback(() => {
    setIsChatCollapsed((current) => !current);
  }, []);

  const handleSendMessage = useCallback(
    async (...args: Parameters<typeof sendMessage>) => {
      if (activePlanId) {
        resetSaveStatus();
      }

      await sendMessage(...args);
    },
    [activePlanId, resetSaveStatus, sendMessage],
  );

  const handlePlanChange = useCallback(
    (plan: WorkoutPlan) => {
      setArtifact(plan);
      resetSaveStatus();
    },
    [resetSaveStatus, setArtifact],
  );

  const handleTitleChange = useCallback(
    (title: string) => {
      setArtifactTitle(title);
      resetSaveStatus();
    },
    [resetSaveStatus, setArtifactTitle],
  );

  const handleSave = useCallback(async () => {
    if (!state.currentArtifact || isChatRunning(state)) {
      return;
    }

    const result = await savePlan({
      plan: state.currentArtifact,
      title: state.artifactTitle,
    });

    if (!result) {
      return;
    }

    if (!activePlanId) {
      setPlanId(result.planId);
      setBacklinkPlanId(result.planId);
      syncCoachWorkspaceUrl({
        sessionId: state.sessionId,
        planId: result.planId,
      });
    }

    savedSnapshotRef.current = createPlanSnapshot(
      state.currentArtifact,
      state.artifactTitle,
    );
  }, [activePlanId, savePlan, setPlanId, state]);

  const handleBackClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (!savedSnapshotRef.current) {
        return;
      }

      if (
        hasUnsavedPlanChanges(
          { plan: state.currentArtifact, title: state.artifactTitle },
          savedSnapshotRef.current,
        ) &&
        !window.confirm("You have unsaved changes. Leave without saving?")
      ) {
        event.preventDefault();
      }
    },
    [state.artifactTitle, state.currentArtifact],
  );

  const handleReset = useCallback(() => {
    leaveConversation();
    navigateToCoachHome(router);
  }, [leaveConversation, router]);

  const conversationProps = {
    state,
    onAttach: attachFiles,
    onRemoveAttachment: removeAttachment,
    onSend: handleSendMessage,
    onRespondToInput: respondToInput,
    onInputDraftChange: updateInputDraft,
    onStop: stopResponse,
    onReset: handleReset,
    promptEnabled,
  };

  const artifactPanelProps = {
    state,
    artifactFadeKey,
    artifactScrollResetKey,
    resolvedBackHref,
    saveStatus,
    saveError,
    onBackClick: handleBackClick,
    onTitleChange: handleTitleChange,
    onSave: handleSave,
    disabled: isChatRunning(state),
    onPlanChange: handlePlanChange,
  };

  const welcomeComposer = (
    <ChatComposer
      overlayChrome
      compact
      state={state}
      composerKey={`${state.sessionId}-${state.messages.length}`}
      onAttach={attachFiles}
      onRemoveAttachment={removeAttachment}
      onSend={handleSendMessage}
      onStop={stopResponse}
      promptEnabled={promptEnabled}
    />
  );

  const renderMobileChatBody = (
    composerHeader?: ReactNode,
    options?: { showAttachmentsAboveComposer?: boolean },
  ) => (
    <>
    <MobileHeaderContent title={state.sessionTitle || undefined} actions={state.currentArtifact ? <button type="button" aria-label="View artifact" onClick={() => setShowArtifact(true)}><EyeIcon /></button> : undefined} />
    <CoachConversationPanel
      {...conversationProps}
      composerClassName={MOBILE_COMPOSER_INSET_CLASS}
      composerHeader={composerHeader}
      showAttachmentsAboveComposer={options?.showAttachmentsAboveComposer}
    />
    </>
  );

  if (!state.hasStarted) {
    if (isMobile) {
      return (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-4 text-center">
              <h1 className="text-3xl font-semibold tracking-tight text-surface-foreground">
                Welcome back,{" "}
                <span className={roleLinkClass(role)}>{firstName}</span>
              </h1>
            </div>
          </div>
          <div className={`shrink-0 px-4 pt-2 ${MOBILE_COMPOSER_INSET_CLASS}`}>
            {welcomeComposer}
          </div>
        </div>
      );
    }

    return (
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-8 px-4 text-center md:px-6">
        <div className="flex w-full items-center justify-center gap-3">
          <h1 className="text-3xl font-semibold tracking-tight text-surface-foreground">
            Welcome back,{" "}
            <span className={roleLinkClass(role)}>{firstName}</span>
          </h1>
        </div>

        {welcomeComposer}
      </div>
    );
  }

  if (isMobile) {
    if (!showSplitPane) {
      return (
        <ChatWorkspaceShell>{renderMobileChatBody()}</ChatWorkspaceShell>
      );
    }

    return (
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        {showArtifact ? (
            <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
              <CoachArtifactPanel
                {...artifactPanelProps}
                mobileOverlay
                onClose={() => setShowArtifact(false)}
              />
            </div>
        ) : (
          <ChatWorkspaceShell>
            {renderMobileChatBody(
              <MobileComposerToolbar
                attachments={state.attachments}
                onRemoveAttachment={removeAttachment}
              />,
              { showAttachmentsAboveComposer: false },
            )}
          </ChatWorkspaceShell>
        )}
      </div>
    );
  }

  const desktopChatToggle = showSplitPane ? (
    <IconButton
      variant="plain"
      size="sm"
      icon={<SidebarToggleIcon />}
      aria-label={chatCollapsed ? "Expand chat" : "Collapse chat"}
      aria-expanded={!chatCollapsed}
      onClick={toggleChatCollapsed}
    />
  ) : null;

  return (
    <div
      className={`relative flex ${DESKTOP_WORKSPACE_HEIGHT_CLASS} min-h-0 flex-1 flex-col overflow-hidden max-md:mx-4`}
    >
      <div
        className={`@container grid ${DESKTOP_WORKSPACE_HEIGHT_CLASS} min-h-0 flex-1 grid-rows-1 overflow-hidden ${DESKTOP_CHAT_GRID_TRANSITION_CLASS}${
          showSplitPane ? "" : " mx-auto w-full max-w-3xl"
        }`}
        style={{
          gridTemplateColumns: showSplitPane
            ? chatCollapsed
              ? `1fr ${DESKTOP_CHAT_COLLAPSED_WIDTH}`
              : DESKTOP_SPLIT_GRID_COLUMNS_EXPANDED
            : "1fr",
        }}
      >
        <div
          className={
            showSplitPane
              ? `flex ${DESKTOP_WORKSPACE_HEIGHT_CLASS} min-w-0 flex-col overflow-hidden max-md:pb-4 ${DESKTOP_ARTIFACT_COLUMN_CLASS}`
              : "hidden"
          }
        >
          {showSplitPane ? (
            <div className={`overflow-hidden ${DESKTOP_ARTIFACT_SPLIT_WIDTH_CLASS}`}>
                <CoachArtifactPanel {...artifactPanelProps} />
            </div>
          ) : null}
        </div>

        <div
          className={`flex ${DESKTOP_WORKSPACE_HEIGHT_CLASS} min-w-0 flex-col overflow-hidden max-md:pb-4 ${
            showSplitPane
              ? chatCollapsed
                ? DESKTOP_CHAT_COLLAPSED_RAIL_CLASS
                : DESKTOP_CHAT_COLUMN_CLASS
              : "w-full"
          }`}
        >
          {chatCollapsed ? (
            desktopChatToggle
          ) : (
            <>
              {desktopChatToggle || state.currentArtifact ? (
                <div className={`${DESKTOP_CHAT_TOGGLE_ROW_CLASS} gap-2`}>
                  {state.currentArtifact ? (
                    <Button
                      type="button"
                      variant={showArtifact ? "primary" : "ghost"}
                      size="sm"
                      fullWidth={false}
                      className="mr-auto"
                      icon={<EyeIcon />}
                      aria-pressed={showArtifact}
                      onClick={() => setShowArtifact((visible) => !visible)}
                    >
                      Show plan
                    </Button>
                  ) : null}
                  {desktopChatToggle}
                </div>
              ) : null}
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                <CoachConversationPanel
      {...conversationProps}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
