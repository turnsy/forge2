"use client";

import type { PlanWorkspaceState } from "@/lib/chat/adapters/plan/types";
import { type MouseEvent, type ReactNode } from "react";
import { ArtifactPreview } from "@/components/artifact/artifact-preview";
import { ArtifactToolbar } from "@/components/artifact/artifact-toolbar";
import { OverlayScrollChrome } from "@/components/ui/overlay-scroll-chrome";
import { MobileHeaderContent } from "@/components/ui/mobile-app-header";
import { XIcon } from "@/components/icons/x-icon";
import { FadeIn, PageBackLink } from "@/components/ui";
import {
  MOBILE_COMPOSER_INSET_CLASS,
} from "@/lib/coach/mobile-workspace-layout";
import { useScrollTopOnKey } from "@/lib/hooks/use-scroll-top-on-key";
import { PAGE_CONTENT_INSET_X_CLASS } from "@/lib/layout/page-layout";
import {
  hasOverlayScrollLane,
  OVERLAY_SCROLL_LANE_CLASS,
  overlayScrollLaneStyle,
} from "@/lib/layout/overlay-scroll-lane";
import { isChatRunning } from "@/lib/chat";
import { toArtifactPreviewModel } from "@/lib/chat/adapters/plan/artifact-preview";
import { useSavePlan } from "@/lib/plans/use-save-plan";
import type { WorkoutPlan } from "@forge/core/plans/workout-plan";

function ArtifactPanelScrollLane({
  scrollResetKey,
  scrollPaddingTop,
  scrollPaddingBottom,
  contentInsetClassName,
  children,
}: {
  scrollResetKey: string;
  scrollPaddingTop?: number;
  scrollPaddingBottom?: number;
  contentInsetClassName: string;
  children: ReactNode;
}) {
  const lanePadding = { scrollPaddingTop, scrollPaddingBottom };
  const lanePositioned = hasOverlayScrollLane(lanePadding);
  const chromeReady = !lanePositioned || scrollPaddingTop !== undefined;
  const scrollRef = useScrollTopOnKey(
    `${scrollResetKey}:${scrollPaddingTop ?? 0}:${scrollPaddingBottom ?? 0}`,
    chromeReady,
  );

  return (
    <div
      ref={scrollRef}
      className={`${lanePositioned ? OVERLAY_SCROLL_LANE_CLASS : "absolute inset-0 z-0 overflow-x-hidden overflow-y-auto"}${contentInsetClassName ? ` ${contentInsetClassName}` : ""}`}
      style={lanePositioned ? overlayScrollLaneStyle(lanePadding) : undefined}
    >
      {children}
    </div>
  );
}

export function CoachArtifactPanel({
  state,
  artifactFadeKey,
  artifactScrollResetKey,
  resolvedBackHref,
  saveStatus,
  saveError,
  onBackClick,
  onTitleChange,
  onSave,
  disabled,
  onPlanChange,
  mobileOverlay = false,
  onClose,
}: {
  state: PlanWorkspaceState;
  artifactFadeKey: string;
  artifactScrollResetKey: string;
  resolvedBackHref: string | undefined;
  saveStatus: ReturnType<typeof useSavePlan>["saveStatus"];
  saveError: string | null;
  onBackClick: (event: MouseEvent<HTMLAnchorElement>) => void;
  onTitleChange: (title: string) => void;
  onSave: () => void;
  disabled: boolean;
  onPlanChange: (plan: WorkoutPlan) => void;
  mobileOverlay?: boolean;
  onClose?: () => void;
}) {
  const toolbar = (
    <div className="flex flex-col gap-2">
      <div className="flex shrink-0 items-center gap-2">
        {resolvedBackHref ? (
          <PageBackLink
            href={resolvedBackHref}
            ariaLabel="Back to plan"
            onClick={onBackClick}
          />
        ) : null}
        <div className="min-w-0 flex-1">
          <ArtifactToolbar
            title={state.artifactTitle}
            saveDisabled={isChatRunning(state) || !state.currentArtifact}
            saveStatus={saveStatus}
            onTitleChange={onTitleChange}
            onSave={onSave}
          />
        </div>
      </div>
      {saveError ? (
        <p className="text-sm text-red-400" role="alert">
          {saveError}
        </p>
      ) : null}
    </div>
  );

  const preview = (
    <ArtifactPreview
      artifact={toArtifactPreviewModel(state.currentArtifact)}
      runStatus={state.runStatus}
      phase={state.phase}
      isAwaitingArtifact={false}
      disabled={disabled}
      onPlanChange={onPlanChange}
      embeddedScroll
    />
  );

  const contentInsetClassName = PAGE_CONTENT_INSET_X_CLASS;

  return (
    <FadeIn
      key={artifactFadeKey}
      className="flex h-full min-h-0 flex-1 flex-col overflow-hidden"
    >
      {mobileOverlay ? <MobileHeaderContent title={state.artifactTitle} actions={<button type="button" aria-label="Close artifact" onClick={onClose}><XIcon /></button>} /> : null}
      <OverlayScrollChrome
        topChrome={toolbar}
        footerInsetClassName={
          mobileOverlay ? MOBILE_COMPOSER_INSET_CLASS : undefined
        }
        contentInsetClassName={contentInsetClassName}
      >
        {({ scrollPaddingTop, scrollPaddingBottom }) => (
          <ArtifactPanelScrollLane
            scrollResetKey={artifactScrollResetKey}
            scrollPaddingTop={scrollPaddingTop}
            scrollPaddingBottom={scrollPaddingBottom}
            contentInsetClassName={contentInsetClassName}
          >
            {preview}
          </ArtifactPanelScrollLane>
        )}
      </OverlayScrollChrome>
    </FadeIn>
  );
}

