import type { WeightUnit } from "@forge/core/maxes/units";
import type { WorkoutPlan } from "@forge/core/plans/workout-plan";

/** What the assistant is doing while there is nothing to read yet. */
export type AssistantActivity = "parsing" | "generating" | "building" | "validating";

export type ChoiceQuestion = {
  id: string;
  kind: "single" | "multiple";
  prompt: string;
  options: { id: string; label: string; description?: string }[];
};
export type MaxesQuestion = {
  id: string;
  kind: "maxes";
  prompt: string;
  fields: { id: string; label: string; unit: WeightUnit }[];
};
/** Sends the coach to edit something that saves on its own, then waits for them to continue. */
export type ProfileQuestion = {
  id: string;
  kind: "profile";
  prompt: string;
  /** Whose profile to fill in, or null to set up the profile fields themselves. */
  athlete: { id: string; name: string } | null;
};
export type AssistantQuestion = ChoiceQuestion | MaxesQuestion | ProfileQuestion;

export type AssistantAnswer = {
  questionId: string;
  optionIds: string[];
  maxes: { id: string; value: number; unit: WeightUnit }[];
  /** The coach chose to move on without answering. */
  skipped: boolean;
};

export type Mention = { kind: "athlete" | "plan"; id: string; name: string };

export type Attachment = { id: string; name: string; uri: string; mimeType?: string };

export type AssistantInput = {
  conversationId: string;
  text: string;
  answer?: AssistantAnswer;
  mentions: Mention[];
  attachments: Attachment[];
  /** The plan as it stands now, including the coach's own edits. */
  plan: WorkoutPlan | null;
};

export type AssistantEvent =
  | { type: "activity"; activity: AssistantActivity }
  | { type: "text"; delta: string }
  | { type: "plan"; plan: WorkoutPlan }
  | { type: "question"; question: AssistantQuestion };

/**
 * The seam between the chat and whatever answers it. The app ships a scripted
 * one; connecting the real agent means implementing this over its event stream.
 */
export type Assistant = {
  /** Shown in the chat when replies aren't real. */
  notice: string | null;
  send(input: AssistantInput, signal: AbortSignal): AsyncIterable<AssistantEvent>;
};
