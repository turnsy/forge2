import { addDeloadWeek, draftPlan, MAIN_LIFTS, scaleLoads } from "./sample-plan";
import type { Assistant, AssistantEvent, AssistantInput, AssistantQuestion, ProfileQuestion } from "./types";

const DAYS: AssistantQuestion = {
  id: "days",
  kind: "single",
  prompt: "How many days a week should they train?",
  options: [
    { id: "3", label: "3 days", description: "Full recovery between sessions" },
    { id: "4", label: "4 days", description: "One main lift a day" },
    { id: "5", label: "5 days", description: "Extra volume on the first lift" },
  ],
};

const FOCUS: AssistantQuestion = {
  id: "focus",
  kind: "multiple",
  prompt: "Which lifts should the block focus on?",
  options: MAIN_LIFTS.map((name) => ({ id: name, label: name })),
};

const maxesQuestion = (lifts: readonly string[]): AssistantQuestion => ({
  id: "maxes",
  kind: "maxes",
  prompt: "Do you know their training maxes? Leave any blank to use percentages only.",
  fields: lifts.map((label) => ({ id: label, label, unit: "kg" })),
});

const profileQuestion = (athlete: ProfileQuestion["athlete"]): AssistantQuestion => ({
  id: "profile",
  kind: "profile",
  prompt: athlete
    ? "Add what you know, then continue. Anything you leave blank can wait."
    : "Set up what you want to know about every athlete, then continue.",
  athlete,
});

type Draft = { daysPerWeek: number; lifts: readonly string[] };

type Script = AsyncGenerator<AssistantEvent, void>;

/** Follows a script instead of a model, so the whole chat can be tried offline. */
export function createMockAssistant({ paceMs = 1 }: { paceMs?: number } = {}): Assistant {
  const drafts = new Map<string, Draft>();

  async function* say(text: string, signal: AbortSignal): Script {
    for (const delta of text.match(/\S+\s*/g) ?? []) {
      yield { type: "text", delta };
      await wait(28 * paceMs, signal);
    }
  }
  async function* work(signal: AbortSignal, activities: ("parsing" | "generating" | "building" | "validating")[]): Script {
    for (const activity of activities) {
      yield { type: "activity", activity };
      await wait(750 * paceMs, signal);
    }
  }

  async function* interview(input: AssistantInput, signal: AbortSignal): Script {
    const { answer, conversationId } = input;
    const draft = drafts.get(conversationId) ?? { daysPerWeek: 4, lifts: MAIN_LIFTS };
    if (answer?.questionId === "profile") {
      yield* say(
        answer.skipped
          ? "No problem. You can do that any time from the athlete’s page or Settings."
          : "Thanks. I’ll use the saved answers when I plan and when you ask me to find athletes.",
        signal,
      );
      return;
    }
    if (answer?.questionId === "days") {
      drafts.set(conversationId, { ...draft, daysPerWeek: Number(answer.optionIds[0] ?? draft.daysPerWeek) });
      yield { type: "question", question: FOCUS };
      return;
    }
    if (answer?.questionId === "focus") {
      const chosen = MAIN_LIFTS.filter((name) => answer.optionIds.includes(name));
      const lifts = chosen.length > 0 ? chosen : MAIN_LIFTS;
      drafts.set(conversationId, { ...draft, lifts });
      yield { type: "question", question: maxesQuestion(lifts) };
      return;
    }
    yield* work(signal, ["generating", "building", "validating"]);
    yield { type: "plan", plan: draftPlan(draft) };
    const known = answer?.maxes.map((max) => `${max.id} ${max.value} ${max.unit}`) ?? [];
    yield* say(
      `Here’s a four-week block with ${draft.daysPerWeek} days a week. Intensity climbs from 70% to 85%, with accessories after each main lift.${
        known.length > 0 ? ` I noted these maxes: ${known.join(", ")}.` : ""
      } Open it to edit anything, or ask me for a change.`,
      signal,
    );
  }

  async function* revise(plan: NonNullable<AssistantInput["plan"]>, text: string, signal: AbortSignal): Script {
    yield* work(signal, ["generating", "building", "validating"]);
    if (/deload|week/i.test(text)) {
      yield { type: "plan", plan: addDeloadWeek(plan) };
      yield* say("I added a deload week at the end, with loads at about 70% of the final week.", signal);
      return;
    }
    const lighter = /light|easier|reduce|lower|less/i.test(text);
    yield { type: "plan", plan: scaleLoads(plan, lighter ? 0.95 : 1.05) };
    yield* say(`I ${lighter ? "lowered" : "raised"} every unfinished set by about 5%.`, signal);
  }

  return {
    notice: "Demo assistant. Replies are scripted.",
    async *send(input, signal) {
      const { text, mentions, attachments, plan, answer } = input;
      if (attachments.length > 0) yield* work(signal, ["parsing"]);
      else await wait(400 * paceMs, signal);

      if (answer) {
        yield* interview(input, signal);
        return;
      }
      if (/\bprofiles?\b|\bfields?\b/i.test(text)) {
        const about = mentions.find((mention) => mention.kind === "athlete");
        yield { type: "question", question: profileQuestion(about ? { id: about.id, name: about.name } : null) };
        return;
      }
      if (plan && /deload|week|heav|hard|light|easier|reduce|lower|less|more|increase|raise/i.test(text)) {
        yield* revise(plan, text, signal);
        return;
      }
      if (attachments.length > 0 || /plan|program|block|build|create|write/i.test(text)) {
        const about = mentions.find((mention) => mention.kind === "athlete");
        yield* say(
          attachments.length > 0
            ? `I’ll use ${attachments[0].name} as a starting point. A few questions first.`
            : `Happy to${about ? ` write something for ${about.name}` : ""}. A few questions first.`,
          signal,
        );
        yield { type: "question", question: DAYS };
        return;
      }
      if (mentions.length > 0) {
        yield* say(
          `Once I’m connected, I’ll be able to look up ${mentions.map((mention) => mention.name).join(" and ")} and answer from real training data. For now, try asking me to build a plan.`,
          signal,
        );
        return;
      }
      yield* say(
        "I’m a demo for now, so I only know a few tricks. Ask me to build a strength block, then to make it heavier or add a deload week.",
        signal,
      );
    },
  };
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer);
      reject(new Error("Stopped"));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", stop);
      resolve();
    }, ms);
    if (signal.aborted) stop();
    else signal.addEventListener("abort", stop, { once: true });
  });
}
