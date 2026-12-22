import { firstName } from "@forge/core/auth/first-name";
import { ChevronRight, ClipboardList, History, SquarePen } from "lucide-react-native";
import { useRef, useState, type ComponentRef } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, EdgeFade, ForgeMark, ForgeWorking, IconButton, Text, TopBar, usePageFrame } from "@/components/ui";
import { useServices } from "@/lib/services/context";
import { useMe } from "@/lib/services/session";
import { makeStyles, useTheme } from "@/theme/theme";
import { CONTENT_WIDTH, radius, space, TOP_BAR_HEIGHT } from "@/theme/tokens";
import { weeksLabel } from "../plans/labels";
import { useAssistant } from "./assistant-store";
import { Composer } from "./composer";
import { latestPlanEntryId, type Conversation, type Entry } from "./conversation";
import { HistorySheet } from "./history-sheet";
import { QuestionCard } from "./question-card";
import type { AssistantActivity } from "./types";

const ACTIVITY_LABELS: Record<AssistantActivity, string> = {
  parsing: "Reading files",
  generating: "Writing the plan",
  building: "Building the plan",
  validating: "Checking the plan",
};

const SUGGESTIONS = ["Build a 4-week strength block", "Write a plan for a new athlete"];

export function AssistantScreen({ onOpenPlan }: { onOpenPlan: () => void }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { assistant } = useServices();
  const store = useAssistant();
  const { conversation } = store;
  const frame = usePageFrame();
  const [composerHeight, setComposerHeight] = useState(0);
  const [historyOpen, setHistoryOpen] = useState(false);
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  // Reading back shouldn't be interrupted by a reply that is still arriving.
  const followsEnd = useRef(true);
  const started = conversation.entries.length > 0;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.screen}
    >
      <View style={styles.fill}>
      <ScrollView
        key={conversation.id}
        ref={scroller}
        style={styles.fill}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + TOP_BAR_HEIGHT + space.md, paddingBottom: composerHeight + space.lg },
          !started && styles.welcome,
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        scrollEventThrottle={64}
        onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
          followsEnd.current = contentOffset.y + layoutMeasurement.height > contentSize.height - 80;
        }}
        onContentSizeChange={() => {
          if (started && followsEnd.current) scroller.current?.scrollToEnd({ animated: true });
        }}
      >
        {started ? (
          <Messages conversation={conversation} onAnswer={store.answer} onOpenPlan={onOpenPlan} />
        ) : (
          <Welcome onPick={(text) => store.send({ text, mentions: [], attachments: [] })} />
        )}
      </ScrollView>

      <TopBar
        leading={frame.leading}
        title={started ? (conversation.title ?? "New chat") : null}
        actions={
          <>
            <IconButton icon={History} label="Chat history" onPress={() => setHistoryOpen(true)} />
            {started ? <IconButton icon={SquarePen} label="New chat" onPress={store.startNew} /> : null}
          </>
        }
      />

      <View
        pointerEvents="box-none"
        onLayout={(event) => setComposerHeight(event.nativeEvent.layout.height)}
        style={[styles.composer, { paddingBottom: frame.bottom || space.sm }]}
      >
        <EdgeFade edge="bottom" height={composerHeight} />
        <View style={styles.composerContent}>
        <Composer
          key={conversation.id}
          running={conversation.running}
          onSend={(message) => {
            followsEnd.current = true;
            store.send(message);
          }}
          onStop={store.stop}
        />
        {assistant.notice ? (
          <Text variant="caption" tone="faint" align="center">
            {assistant.notice}
          </Text>
        ) : null}
        </View>
      </View>
      </View>
      <HistorySheet open={historyOpen} onClose={() => setHistoryOpen(false)} />
    </KeyboardAvoidingView>
  );
}

function Welcome({ onPick }: { onPick: (text: string) => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { fullName } = useMe();
  return (
    <>
      <View style={styles.mark}>
        <ForgeMark size={44} color={colors.accent} />
      </View>
      <Text variant="display" align="center">
        What are we building, {firstName(fullName)}?
      </Text>
      <View style={styles.suggestions}>
        {SUGGESTIONS.map((suggestion) => (
          <Button key={suggestion} label={suggestion} variant="secondary" size="sm" onPress={() => onPick(suggestion)} />
        ))}
      </View>
    </>
  );
}

function Messages({
  conversation,
  onAnswer,
  onOpenPlan,
}: {
  conversation: Conversation;
  onAnswer: ReturnType<typeof useAssistant>["answer"];
  onOpenPlan: () => void;
}) {
  const { entries, running, activity } = conversation;
  const latestPlanId = latestPlanEntryId(entries);
  const isWaiting = running && (activity !== null || entries.at(-1)?.kind !== "assistant");
  return (
    <>
      {entries.map((entry) => (
        <EntryView
          key={entry.id}
          entry={entry}
          plan={entry.id === latestPlanId ? conversation.plan : null}
          running={running}
          onAnswer={onAnswer}
          onOpenPlan={onOpenPlan}
        />
      ))}
      {isWaiting ? <Activity label={activity ? ACTIVITY_LABELS[activity] : "Thinking"} /> : null}
    </>
  );
}

function EntryView({
  entry,
  plan,
  running,
  onAnswer,
  onOpenPlan,
}: {
  entry: Entry;
  /** The current plan, when this entry is the one that shows it. */
  plan: Conversation["plan"];
  running: boolean;
  onAnswer: ReturnType<typeof useAssistant>["answer"];
  onOpenPlan: () => void;
}) {
  const styles = useStyles();
  switch (entry.kind) {
    case "user":
      return (
        <View style={styles.user}>
          {entry.text ? <Text>{entry.text}</Text> : null}
          {entry.attachments.map((name, index) => (
            <Text key={index} variant="caption" tone="muted" numberOfLines={1}>
              {name}
            </Text>
          ))}
        </View>
      );
    case "assistant":
      return <Text selectable>{entry.text}</Text>;
    case "plan":
      return plan ? (
        <PlanCard name={plan.name} detail={weeksLabel(plan.weeks.length)} onPress={onOpenPlan} />
      ) : (
        <PlanCard name={entry.name} detail="Replaced by a newer version" />
      );
    case "question":
      return (
        <QuestionCard question={entry.question} answer={entry.answer} disabled={running} onAnswer={onAnswer} />
      );
    case "note":
      return (
        <Text variant="caption" tone={entry.tone === "danger" ? "danger" : "faint"}>
          {entry.text}
        </Text>
      );
  }
}

function PlanCard({ name, detail, onPress }: { name: string; detail: string; onPress?: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      role="button"
      accessibilityLabel={`Open ${name}`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.plan, pressed && styles.pressed, !onPress && styles.replaced]}
    >
      <View style={styles.planIcon}>
        <ClipboardList size={20} color={colors.accent} />
      </View>
      <View style={styles.planText}>
        <Text variant="label" numberOfLines={1}>
          {name}
        </Text>
        <Text variant="caption" tone="muted">
          {detail}
        </Text>
      </View>
      {onPress ? <ChevronRight size={18} color={colors.faint} /> : null}
    </Pressable>
  );
}

function Activity({ label }: { label: string }) {
  const styles = useStyles();
  return (
    <View style={styles.activity} role="status" aria-live="polite">
      <ForgeWorking />
      <Text variant="label" tone="muted">
        {label}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  fill: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    gap: space.lg,
    width: "100%",
    maxWidth: CONTENT_WIDTH,
    alignSelf: "center",
    paddingHorizontal: space.xl - 4,
  },
  welcome: { flexGrow: 1, justifyContent: "center" },
  mark: { alignItems: "center", paddingBottom: space.sm },
  suggestions: { alignItems: "center", gap: space.sm },
  user: {
    alignSelf: "flex-end",
    maxWidth: "85%",
    paddingHorizontal: space.lg,
    paddingVertical: space.sm + 2,
    borderRadius: radius.lg,
    backgroundColor: colors.raised,
  },
  plan: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    padding: space.md,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
  },
  planIcon: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
  },
  planText: { flex: 1, minWidth: 0 },
  pressed: { backgroundColor: colors.raised },
  replaced: { opacity: 0.55 },
  activity: { flexDirection: "row", alignItems: "center", gap: space.md },
  composer: { position: "absolute", left: 0, right: 0, bottom: 0 },
  composerContent: {
    gap: space.sm,
    width: "100%",
    maxWidth: CONTENT_WIDTH,
    alignSelf: "center",
    paddingHorizontal: space.lg,
    paddingTop: space.xl,
  },
}));
