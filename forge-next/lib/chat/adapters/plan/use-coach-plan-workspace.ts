"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, startTransition } from "react";
import type { HandleMessageStreamEvent, InputResponse, SessionState } from "eve/client";
import { useEveAgent } from "eve/react";
import {
  generateSessionTitleFromPrompt,
  removeSessionAttachments,
  saveSessionSnapshot,
} from "@/lib/chat/actions";
import {
  buildPersistedCoachSnapshot,
  createCoachEvePersister,
} from "@/lib/chat/adapters/plan/coach-eve-persist";
import { createEveCoachReducer } from "@/lib/chat/adapters/plan/eve-coach-reducer";
import { isTurnComplete } from "@/lib/chat/adapters/plan/replay-eve-session";
import {
  canSendInPhase,
  resolveTurnView,
  type LocalTurnFinalization,
  type TurnFinalizeReason,
} from "@/lib/chat/adapters/plan/turn-lifecycle";
import {
  bindForgeEveSessionSend,
  createForgeEveClient,
  type ForgeEvePostResponse,
} from "@/lib/chat/adapters/plan/forge-eve-client";
import { prepareForgeClientSend } from "@/lib/chat/adapters/plan/forge-client-context";
import {
  resolveEffectiveClientArtifact,
  resolveOutboundClientArtifact,
  stablePlanJson,
  type ClientArtifactSnapshot,
} from "@/lib/chat/adapters/plan/plan-artifact-diff";
import { uploadContextFile } from "@/lib/chat/adapters/plan/upload-context-client";
import { validateClientFiles } from "@/lib/chat/adapters/plan/validate-client-files";
import { chatWorkspaceReducer } from "@/lib/chat/reducer";
import { createInitialChatWorkspaceState } from "@/lib/chat/initial-state";
import {
  toEveSessionState,
  toForgeEvePointer,
  withForgeSessionId,
  type CoachWorkspaceSnapshot,
  type ForgeEvePointer,
  type MessageAttachmentRecord,
} from "@/lib/chat/session-types";
import { snapshotHasConversation } from "@/lib/chat/snapshot-messages";
import { createSessionId, formatAttachmentDisplayLabel } from "@/lib/chat/utils";
import type { PlanWorkspaceState } from "@/lib/chat/adapters/plan/types";
import type { ChatWorkspaceAction, ChatWorkspaceState } from "@/lib/chat/types";
import type { WorkoutPlan } from "@forge/core/plans/workout-plan";
import type { PromptSegment } from "@/lib/prompts/mentions/types";
import { chatInputResponse, isValidInputResponse } from "@/lib/chat/input-selection";
import {
  serializePromptDocument,
  serializePromptForAgent,
} from "@/lib/prompts/prompt-document";

const EMPTY_SYNCED_EVENTS: readonly HandleMessageStreamEvent[] = [];

type AttachmentState = Pick<
  ChatWorkspaceState<WorkoutPlan>,
  "attachments" | "contextFileIds" | "phase"
>;

function createAttachmentState(): AttachmentState {
  return {
    attachments: [],
    contextFileIds: [],
    phase: "idle",
  };
}

function attachmentReducer(
  state: AttachmentState,
  action: ChatWorkspaceAction<WorkoutPlan>,
): AttachmentState {
  const workspace = chatWorkspaceReducer(
    {
      ...createInitialChatWorkspaceState<WorkoutPlan>(),
      ...state,
      sessionId: "",
      hasStarted: false,
      sessionTitle: null,
      artifactTitle: "",
      planId: null,
      messages: [],
      currentArtifact: null,
      runStatus: null,
      warnings: [],
      errors: [],
      streamingAssistantText: "",
    },
    action,
  );

  return {
    attachments: workspace.attachments,
    contextFileIds: workspace.contextFileIds,
    phase: workspace.phase,
  };
}

function resolveInitialEveSession(
  snapshot: CoachWorkspaceSnapshot | null,
  initialEvents: readonly HandleMessageStreamEvent[],
): SessionState | undefined {
  if (!snapshot?.eve?.sessionId) {
    return undefined;
  }

  return toEveSessionState(snapshot.eve, initialEvents.length);
}

export function useCoachPlanWorkspace(options?: {
  initialPlan?: WorkoutPlan;
  planId?: string;
  initialSession?: { id: string; snapshot: CoachWorkspaceSnapshot };
  syncedEvents?: readonly HandleMessageStreamEvent[];
  /** True while the catch-up layer is still tailing a live turn. */
  resuming?: boolean;
  /** Set when the restored log's last turn was finalized locally. */
  initialFinalizeReason?: TurnFinalizeReason | null;
  onStopResuming?: () => void;
  onArtifactCleared?: () => void;
  onThreadInitialized?: (payload: {
    sessionId: string;
    title: string | null;
  }) => void;
  onSessionUrlNavigate?: (sessionId: string) => void;
}) {
  const initialPlan = options?.initialPlan;
  const entryPlanId = options?.planId;
  const initialSession = options?.initialSession;
  const syncedEvents = options?.syncedEvents ?? EMPTY_SYNCED_EVENTS;
  const resuming = options?.resuming ?? false;
  const initialFinalizeReason = options?.initialFinalizeReason ?? null;
  const onStopResuming = options?.onStopResuming;
  const onArtifactCleared = options?.onArtifactCleared;
  const onThreadInitialized = options?.onThreadInitialized;
  const onSessionUrlNavigate = options?.onSessionUrlNavigate;

  const normalizedSnapshot = useMemo(() => {
    if (!initialSession) {
      return null;
    }

    return withForgeSessionId(initialSession.id, initialSession.snapshot);
  }, [initialSession]);

  const [forgeSessionId] = useState(() => {
    if (initialSession?.id) {
      return initialSession.id;
    }
    return createSessionId();
  });

  const [localArtifact, setLocalArtifact] = useState<WorkoutPlan | null>(
    initialPlan ?? null,
  );
  const [localPlanId, setLocalPlanId] = useState<string | null>(
    entryPlanId ?? null,
  );
  const [localArtifactTitle, setLocalArtifactTitle] = useState(
    initialPlan?.name ?? "",
  );

  const reducerSeedMessages = useMemo(() => [], []);
  const initialInputCardResponses = normalizedSnapshot?.inputCardResponses;
  const inputCardResponsesRef = useRef<InputResponse[]>([...initialInputCardResponses ?? []]);
  const inputResponsesToPersistRef = useRef<readonly InputResponse[]>([]);
  const inputDraftsRef = useRef(new Map<string, InputResponse>());
  const updateInputDraft = useCallback((response: InputResponse) => {
    inputDraftsRef.current.set(response.requestId, response);
  }, []);
  const messageAttachmentsRef = useRef<MessageAttachmentRecord[]>([...normalizedSnapshot?.messageAttachments ?? []]);
  const [messageAttachments, setMessageAttachments] = useState<MessageAttachmentRecord[]>(() => [...normalizedSnapshot?.messageAttachments ?? []]);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);


  const eveReducer = useMemo(
    () =>
      createEveCoachReducer({
        inputCardResponses: initialInputCardResponses,
        messages: reducerSeedMessages,
        currentArtifact: null,
        planId: null,
        artifactTitle: "",
      }),
    [reducerSeedMessages, initialInputCardResponses],
  );

  const sessionTitleRef = useRef<string | null>(
    normalizedSnapshot?.title ?? null,
  );
  const [sessionTitle, setSessionTitle] = useState<string | null>(
    normalizedSnapshot?.title ?? null,
  );
  const hasPersistedSessionRef = useRef(
    Boolean(normalizedSnapshot?.eve?.sessionId),
  );
  const hasRedirectedRef = useRef(Boolean(initialSession));
  const titlePromiseRef = useRef<Promise<boolean> | null>(null);
  const lastPersistedPointerRef = useRef<ForgeEvePointer | null>(
    normalizedSnapshot?.eve ?? null,
  );
  const latestAgentSessionRef = useRef<SessionState | null>(null);
  const latestAgentEventsRef = useRef<readonly HandleMessageStreamEvent[]>([]);
  const lastSyncedAgentArtifactRef = useRef<string | null>(null);

  const buildClientArtifactSnapshot = useCallback(
    (agentData: {
      currentArtifact: WorkoutPlan | null;
      planId: string | null;
      artifactTitle: string;
    }): ClientArtifactSnapshot | null =>
      resolveEffectiveClientArtifact({
        agentArtifact: agentData.currentArtifact,
        agentPlanId: agentData.planId,
        agentTitle: agentData.artifactTitle,
        localArtifact,
        localPlanId,
        localTitle: localArtifactTitle,
      }),
    [localArtifact, localArtifactTitle, localPlanId],
  );

  const agentDataRef = useRef({
    currentArtifact: null as WorkoutPlan | null,
    planId: null as string | null,
    artifactTitle: "",
  });
  const localArtifactRef = useRef(localArtifact);
  const localPlanIdRef = useRef(localPlanId);
  const localArtifactTitleRef = useRef(localArtifactTitle);

  useEffect(() => {
    localArtifactRef.current = localArtifact;
    localPlanIdRef.current = localPlanId;
    localArtifactTitleRef.current = localArtifactTitle;
  }, [localArtifact, localArtifactTitle, localPlanId]);

  const ensureSessionTitle = useCallback(
    async (title: string | null, displayPrompt: string) => {
      if (sessionTitleRef.current !== null) {
        return true;
      }

      if (!titlePromiseRef.current) {
        titlePromiseRef.current = (async () => {
          const resolvedTitle =
            title ??
            (await generateSessionTitleFromPrompt(displayPrompt).catch(
              () => null,
            ));

          sessionTitleRef.current = resolvedTitle;
          setSessionTitle(resolvedTitle);
          return true;
        })();
      }

      return titlePromiseRef.current;
    },
    [setSessionTitle],
  );

  /* eslint-disable react-hooks/refs -- persistence and Eve callbacks read refs at event time */
  const persister = useMemo(
    () =>
      createCoachEvePersister({
        forgeSessionId,
        getTitle: () => sessionTitleRef.current,
        getMessageAttachments: () => messageAttachmentsRef.current,
        getInputCardResponses: () => inputCardResponsesRef.current,
        saveSnapshot: async (input) => {
          const result = await saveSessionSnapshot(
            forgeSessionId,
            buildPersistedCoachSnapshot(input),
          );

          if (!result.ok) {
            return false;
          }

          const pointer = toForgeEvePointer({
            ...input.session,
            streamIndex: input.events.length,
          });

          if (pointer) {
            lastPersistedPointerRef.current = pointer;
          }

          hasPersistedSessionRef.current = true;
          return true;
        },
      }),
    [forgeSessionId],
  );

  const maybeRedirectToSessionUrl = useCallback(() => {
    if (
      initialSession ||
      hasRedirectedRef.current ||
      !hasPersistedSessionRef.current ||
      latestAgentEventsRef.current.length === 0
    ) {
      return;
    }

    hasRedirectedRef.current = true;
    onThreadInitialized?.({
      sessionId: forgeSessionId,
      title: sessionTitleRef.current,
    });
    if (mountedRef.current) onSessionUrlNavigate?.(forgeSessionId);
  }, [
    forgeSessionId,
    initialSession,
    onSessionUrlNavigate,
    onThreadInitialized,
  ]);

  const maybeRedirectToSessionUrlRef = useRef(maybeRedirectToSessionUrl);

  const persisterRef = useRef(persister);

  const handleEvePostResponse = useCallback((response: ForgeEvePostResponse) => {
    latestAgentSessionRef.current = {
      sessionId: response.sessionId,
      continuationToken: response.continuationToken,
      streamIndex: latestAgentEventsRef.current.length,
    };
    const inputResponses = inputResponsesToPersistRef.current;
    if (inputResponses.length) {
      // Persist the selected row as soon as Eve acknowledges receipt, before
      // waiting for model/tool events. A reload must not reopen the same form.
      const responsesById = new Map(inputCardResponsesRef.current.map((response) => [response.requestId, response]));
      for (const response of inputResponses) responsesById.set(response.requestId, response);
      inputCardResponsesRef.current = [...responsesById.values()];
    }
    // Store the durable cursor even if the user immediately starts a new chat.
    void persisterRef.current.flush(latestAgentSessionRef.current, latestAgentEventsRef.current).catch(() => false);
  }, []);

  const handleAgentStreamEventRef = useRef<
    (event: HandleMessageStreamEvent) => void
  >(() => {});

  useLayoutEffect(() => {
    maybeRedirectToSessionUrlRef.current = maybeRedirectToSessionUrl;
    persisterRef.current = persister;
    handleAgentStreamEventRef.current = (event) => {
      const session = latestAgentSessionRef.current;
      if (!session?.sessionId) {
        return;
      }

      const nextEvents = [...latestAgentEventsRef.current, event];
      latestAgentEventsRef.current = nextEvents;

      void persisterRef.current
        .onStreamEvent(session, nextEvents, event)
        .then((saved) => {
          if (saved) {
            maybeRedirectToSessionUrlRef.current();
          }
        });
    };
  });

  const initialEveEvents = syncedEvents;

  // --- Turn lifecycle machine state ---
  const [stopPending, setStopPending] = useState(false);
  const stopPendingRef = useRef(false);
  const [sendFailure, setSendFailure] = useState<string | null>(null);
  const [finalization, setFinalization] =
    useState<LocalTurnFinalization | null>(() =>
      initialFinalizeReason
        ? { reason: initialFinalizeReason, eventCount: syncedEvents.length }
        : null,
    );

  /**
   * Records that the current turn ended by user stop and persists the
   * terminal marker so any later load settles instantly. Skips the marker
   * when the log actually reached a boundary (stop raced turn completion).
   */
  const finalizeStoppedTurn = useCallback(() => {
    const events = latestAgentEventsRef.current;
    const session = latestAgentSessionRef.current;

    setFinalization({ reason: "stopped", eventCount: events.length });

    if (session?.sessionId) {
      void persisterRef.current.flush(
        session,
        events,
        isTurnComplete(events)
          ? null
          : { status: "stopped", eventCount: events.length },
      );
    }
  }, []);

  const eveClient = useMemo(
    () => createForgeEveClient(forgeSessionId),
    [forgeSessionId],
  );

  const eveSession = useMemo(
    () =>
      bindForgeEveSessionSend(
        eveClient.session(
          resolveInitialEveSession(normalizedSnapshot, initialEveEvents),
        ),
        handleEvePostResponse,
      ),
    [eveClient, handleEvePostResponse, initialEveEvents, normalizedSnapshot],
  );
  /* eslint-enable react-hooks/refs */

  const agent = useEveAgent({
    reducer: eveReducer,
    session: eveSession,
    initialEvents: initialEveEvents,
    prepareSend: (input) => {
      const clientArtifact = resolveOutboundClientArtifact({
        agentArtifact: agentDataRef.current.currentArtifact,
        agentPlanId: agentDataRef.current.planId,
        agentTitle: agentDataRef.current.artifactTitle,
        localArtifact: localArtifactRef.current,
        localPlanId: localPlanIdRef.current,
        localTitle: localArtifactTitleRef.current,
      });

      return prepareForgeClientSend(input, {
        forgeSessionId,
        clientArtifact: clientArtifact
          ? {
              plan: clientArtifact.plan,
              planId: clientArtifact.planId,
              title: clientArtifact.title,
            }
          : null,
      });
    },
    onEvent: (event) => {
      handleAgentStreamEventRef.current(event);
    },
    onFinish: async (snapshot) => {
      latestAgentSessionRef.current = snapshot.session;
      latestAgentEventsRef.current = snapshot.events;

      // A user stop settles here: the Eve store fires onFinish once the
      // aborted turn winds down.
      if (stopPendingRef.current) {
        stopPendingRef.current = false;
        setStopPending(false);
        finalizeStoppedTurn();
        return;
      }

      const pointer = toForgeEvePointer(snapshot.session);
      if (!pointer) {
        return;
      }

      const saved = await persisterRef.current.flush(
        snapshot.session,
        snapshot.events,
      );
      if (saved) {
        maybeRedirectToSessionUrlRef.current();
      }
    },
  });

  useEffect(() => {
    latestAgentSessionRef.current = agent.session;
    latestAgentEventsRef.current = agent.events;
  }, [agent.events, agent.session]);

  useEffect(() => {
    return () => {
      persisterRef.current.dispose();
    };
  }, []);

  const [attachmentState, dispatchAttachments] = useReducer(
    attachmentReducer,
    createAttachmentState(),
  );
  const attachmentStateRef = useRef(attachmentState);
  const [isInitializingThread, setIsInitializingThread] = useState(false);

  useEffect(() => {
    attachmentStateRef.current = attachmentState;
  }, [attachmentState]);

  // While the catch-up layer tails a live turn, its growing event log (not
  // the frozen agent store) is the projection source. The workspace remounts
  // on a settled log, so the agent store is never mixed with tail events.
  const resumingProjection = useMemo(() => {
    if (!resuming) {
      return null;
    }

    let data = eveReducer.initial();
    for (const event of syncedEvents) {
      data = eveReducer.reduce(data, event);
    }
    return data;
  }, [eveReducer, resuming, syncedEvents]);

  const projectionData = resumingProjection ?? agent.data;
  const projectionEventCount = resuming
    ? syncedEvents.length
    : agent.events.length;

  const turnView = resolveTurnView({
    agentStatus: resuming ? "ready" : agent.status,
    agentErrorMessage: resuming ? null : (agent.error?.message ?? null),
    stopPending,
    finalization,
    eventCount: projectionEventCount,
    data: projectionData,
  });

  const workspaceData = turnView.data;
  const uiPhase = turnView.uiPhase;
  const turnActive =
    uiPhase === "sending" || uiPhase === "streaming" || uiPhase === "stopping";

  useEffect(() => {
    const agentPlan = projectionData.currentArtifact;
    if (!agentPlan) {
      lastSyncedAgentArtifactRef.current = null;
      return;
    }

    const agentJson = stablePlanJson(agentPlan);
    if (agentJson === lastSyncedAgentArtifactRef.current) {
      return;
    }

    lastSyncedAgentArtifactRef.current = agentJson;

    if (!turnActive) {
      return;
    }

    startTransition(() => {
      setLocalArtifact(agentPlan);
      setLocalPlanId(projectionData.planId);
      setLocalArtifactTitle(projectionData.artifactTitle || agentPlan.name);
    });
  }, [
    projectionData.artifactTitle,
    projectionData.currentArtifact,
    projectionData.planId,
    turnActive,
  ]);

  const effectiveArtifact = buildClientArtifactSnapshot(projectionData);
  const displayedArtifact = effectiveArtifact?.plan ?? null;
  const displayedPlanId = effectiveArtifact?.planId ?? null;
  const displayedArtifactTitle = effectiveArtifact?.title ?? "";

  useEffect(() => {
    agentDataRef.current = {
      currentArtifact: projectionData.currentArtifact,
      planId: projectionData.planId,
      artifactTitle: projectionData.artifactTitle,
    };
  }, [
    projectionData.artifactTitle,
    projectionData.currentArtifact,
    projectionData.planId,
  ]);

  const phase: PlanWorkspaceState["phase"] = isInitializingThread
    ? "initializing"
    : attachmentState.phase === "uploading"
      ? "uploading"
      : uiPhase === "error"
        ? "error"
        : turnActive
          ? "streaming"
          : workspaceData.phase;

  const errors = sendFailure
    ? [{ message: sendFailure }, ...workspaceData.errors]
    : workspaceData.errors;

  const state: PlanWorkspaceState = {
    pendingInputRequests: workspaceData.pendingInputRequests ?? [],
    sessionId: forgeSessionId,
    hasStarted:
      workspaceData.messages.length > 0 ||
      turnActive ||
      uiPhase === "error" ||
      errors.length > 0 ||
      displayedArtifact !== null ||
      Boolean(initialPlan) ||
      Boolean(normalizedSnapshot && snapshotHasConversation(normalizedSnapshot)),
    sessionTitle,
    artifactTitle: displayedArtifactTitle,
    planId: displayedPlanId,
    messages: (() => {
      let userMessageIndex = 0;
      return workspaceData.messages.map((message) => {
        if (message.role !== "user") return message;
        const messageIndex = userMessageIndex++;
        const record = messageAttachments.find((item) => item.userMessageIndex === messageIndex);
        return record ? { ...message, attachments: record.attachments } : message;
      });
    })(),
    artifactShowRequest: workspaceData.artifactShowRequest,
    currentArtifact: displayedArtifact,
    contextFileIds: attachmentState.contextFileIds,
    attachments: attachmentState.attachments,
    runStatus: workspaceData.runStatus,
    warnings: workspaceData.warnings,
    errors,
    phase,
    streamingAssistantText: workspaceData.streamingAssistantText,
  };

  const previousArtifactRef = useRef<WorkoutPlan | null>(null);
  useEffect(() => {
    if (previousArtifactRef.current && !state.currentArtifact) {
      onArtifactCleared?.();
    }
    previousArtifactRef.current = state.currentArtifact;
  }, [state.currentArtifact, onArtifactCleared]);

  const attachFiles = useCallback(
    async (files: File[]) => {
      const validation = validateClientFiles([
        ...attachmentStateRef.current.attachments.flatMap((item) => item.file ? [item.file] : []),
        ...files,
      ]);
      if (!validation.ok) {
        setSendFailure(validation.message);
        return;
      }

      setSendFailure(null);
      const attachments = files.map((file) => ({
        localId: crypto.randomUUID(),
        file,
        status: "pending" as const,
        displayLabel: file.name,
      }));

      dispatchAttachments({ type: "ATTACH_FILES", attachments });

      for (const attachment of attachments) {
        dispatchAttachments({
          type: "ATTACH_UPLOAD_START",
          localIds: [attachment.localId],
        });

        const result = await uploadContextFile({
          sessionId: forgeSessionId,
          file: attachment.file!,
        });

        if (!result.ok) {
          dispatchAttachments({
            type: "ATTACH_UPLOAD_FAILURE",
            localId: attachment.localId,
            errorMessage: result.message,
          });
          continue;
        }

        dispatchAttachments({
          type: "ATTACH_UPLOAD_SUCCESS",
          localId: attachment.localId,
          contextFileIds: result.contextFileIds,
          displayLabel: formatAttachmentDisplayLabel(
            attachment.file!.name,
            result.contextFileIds.length,
          ),
        });
      }
    },
    [forgeSessionId],
  );

  const removeAttachment = useCallback(
    async (localId: string) => {
      const attachment = attachmentStateRef.current.attachments.find(
        (item) => item.localId === localId,
      );
      if (!attachment) {
        return;
      }

      const contextFileIds = attachment.contextFileIds ?? [];
      if (contextFileIds.length === 0) {
        dispatchAttachments({ type: "REMOVE_ATTACHMENT", localId });
        return;
      }

      const result = await removeSessionAttachments(
        forgeSessionId,
        contextFileIds,
      );
      if (!result.ok) {
        dispatchAttachments({
          type: "ATTACH_UPLOAD_FAILURE",
          localId,
          errorMessage: result.message,
        });
        return;
      }

      dispatchAttachments({ type: "REMOVE_ATTACHMENT", localId });
    },
    [forgeSessionId],
  );

  const canSendNow =
    !resuming && !isInitializingThread && canSendInPhase(uiPhase) &&
    !attachmentState.attachments.some((item) => item.status === "pending" || item.status === "uploading");

  const inputResponsePendingRef = useRef(false);
  const respondToInput = useCallback(async (response: InputResponse) => {
    if (!canSendNow || inputResponsePendingRef.current) return;
    if (!agent.session.sessionId || !agent.session.continuationToken) {
      setSendFailure("This request's conversation has ended. Reset the conversation to continue.");
      return;
    }
    const request = workspaceData.pendingInputRequests?.find((request) => request.requestId === response.requestId);
    if (!request) return;
    if (!isValidInputResponse(request, response)) return;
    inputResponsePendingRef.current = true;
    inputResponsesToPersistRef.current = [response];
    setSendFailure(null);
    try {
      await agent.send({ inputResponses: [response] });
    } catch (error) {
      setSendFailure(error instanceof Error ? error.message : "Couldn't send your response.");
    } finally {
      inputResponsePendingRef.current = false;
      inputResponsesToPersistRef.current = [];
    }
  }, [agent, canSendNow, workspaceData.pendingInputRequests]);

  const sendMessage = useCallback(
    async (segments: PromptSegment[]) => {
      const displayPrompt = serializePromptDocument(segments).trim();
      const agentPrompt = serializePromptForAgent(segments).trim();
      if (displayPrompt.length === 0 || !canSendNow || inputResponsePendingRef.current) {
        return;
      }
      const pendingRequests = workspaceData.pendingInputRequests ?? [];
      if (pendingRequests.length && (!agent.session.sessionId || !agent.session.continuationToken)) {
        setSendFailure("This request's conversation has ended. Reset the conversation to continue.");
        return;
      }
      inputResponsePendingRef.current = true;
      setIsInitializingThread(true);
      try {
        const titled = await ensureSessionTitle(
          sessionTitleRef.current,
          displayPrompt,
        );
        if (!titled) {
          inputResponsePendingRef.current = false;
          return;
        }
      } catch (error) {
        inputResponsePendingRef.current = false;
        setSendFailure(error instanceof Error ? error.message : "Couldn't start your message.");
        return;
      } finally {
        setIsInitializingThread(false);
      }

      stopPendingRef.current = false;
      setStopPending(false);
      setSendFailure(null);

      const sentAttachments = attachmentStateRef.current.attachments
        .filter((item) => item.status === "uploaded")
        .map(({ localId, status, displayLabel, contextFileIds }) => ({ localId, status, displayLabel, contextFileIds }));
      const userMessageIndex = workspaceData.messages.filter((message) => message.role === "user").length;
      if (sentAttachments.length) {
        messageAttachmentsRef.current = [...messageAttachmentsRef.current, { userMessageIndex, attachments: sentAttachments }];
        setMessageAttachments(messageAttachmentsRef.current);
      }
      dispatchAttachments({ type: "CLEAR_COMPOSER_ATTACHMENTS" });

      const responses = pendingRequests.map((request) => chatInputResponse(request, displayPrompt, inputDraftsRef.current.get(request.requestId)));
      inputResponsesToPersistRef.current = responses;
      try {
        await agent.send({ message: agentPrompt, ...(responses.length ? { inputResponses: responses } : {}) });
      } catch (error) {
        setSendFailure(
          error instanceof Error ? error.message : "Couldn't send message.",
        );
      } finally {
        inputResponsePendingRef.current = false;
        inputResponsesToPersistRef.current = [];
      }
    },
    [agent, canSendNow, ensureSessionTitle, workspaceData.pendingInputRequests, workspaceData.messages],
  );

  // Navigation leaves the durable turn and its persistence callbacks running.
  const leaveConversation = useCallback(() => {
    mountedRef.current = false;
  }, []);

  const restart = useCallback(() => {
    messageAttachmentsRef.current = [];
    setMessageAttachments([]);
    inputDraftsRef.current.clear();
    inputCardResponsesRef.current = [];
    inputResponsesToPersistRef.current = [];
    stopPendingRef.current = false;
    setStopPending(false);
    setFinalization(null);
    setSendFailure(null);
    persisterRef.current.reset();
    latestAgentSessionRef.current = null;
    latestAgentEventsRef.current = [];
    lastSyncedAgentArtifactRef.current = null;
    agent.reset();
    dispatchAttachments({ type: "RESTART", sessionId: forgeSessionId });
    sessionTitleRef.current = null;
    setSessionTitle(null);
    titlePromiseRef.current = null;
    hasPersistedSessionRef.current = false;
    hasRedirectedRef.current = false;
    lastPersistedPointerRef.current = null;
    setIsInitializingThread(false);
    setLocalArtifact(initialPlan ?? null);
    setLocalPlanId(entryPlanId ?? null);
    setLocalArtifactTitle(initialPlan?.name ?? "");
  }, [agent, entryPlanId, forgeSessionId, initialPlan]);

  const setArtifactTitle = useCallback((artifactTitle: string) => {
    setLocalArtifactTitle(artifactTitle);
    setLocalArtifact((current) =>
      current ? { ...current, name: artifactTitle } : current,
    );
  }, []);

  const setPlanId = useCallback((planId: string) => {
    setLocalPlanId(planId);
  }, []);

  const setArtifact = useCallback((artifact: WorkoutPlan) => {
    setLocalArtifact(artifact);
    setLocalArtifactTitle(artifact.name);
  }, []);

  const stopResponse = useCallback(() => {
    if (resuming) {
      onStopResuming?.();
      return;
    }

    setSendFailure(null);

    if (agent.status === "submitted" || agent.status === "streaming") {
      // Abort the in-flight turn; onFinish settles the stop once the Eve
      // store winds down.
      stopPendingRef.current = true;
      setStopPending(true);
      agent.stop();
      return;
    }

    // The client stream already ended but the turn is still open (server-side
    // tools). Nothing to abort; finalize the local view immediately.
    finalizeStoppedTurn();
  }, [agent, finalizeStoppedTurn, onStopResuming, resuming]);

  return {
    state,
    attachFiles,
    removeAttachment,
    sendMessage,
    respondToInput,
    updateInputDraft,
    stopResponse,
    leaveConversation,
    restart,
    setArtifactTitle,
    setPlanId,
    setArtifact,
  };
}

export type { PlanWorkspaceState };
