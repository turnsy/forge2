import type { Meta, StoryObj } from "@storybook/react-native";
import { useState } from "react";
import { View } from "react-native";
import { Composer } from "./composer";
import { QuestionCard } from "./question-card";
import type { AssistantAnswer, AssistantQuestion } from "./types";

const single: AssistantQuestion = {
  id: "days",
  kind: "single",
  prompt: "How many days a week should they train?",
  options: [
    { id: "3", label: "3 days", description: "Full recovery between sessions" },
    { id: "4", label: "4 days", description: "One main lift a day" },
  ],
};
const multiple: AssistantQuestion = { ...single, id: "focus", kind: "multiple", prompt: "Which lifts matter most?" };
const maxes: AssistantQuestion = {
  id: "maxes",
  kind: "maxes",
  prompt: "Do you know their training maxes?",
  fields: [
    { id: "squat", label: "Back Squat", unit: "kg" },
    { id: "bench", label: "Bench Press", unit: "kg" },
  ],
};

function Card({ question }: { question: AssistantQuestion }) {
  const [answer, setAnswer] = useState<AssistantAnswer | null>(null);
  return <QuestionCard question={question} answer={answer} disabled={false} onAnswer={setAnswer} onOpenProfile={() => {}} />;
}

const meta = { title: "Assistant/Chat", component: Card, args: { question: single } } satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SingleChoice: Story = {};
export const MultipleChoice: Story = { args: { question: multiple } };
export const TrainingMaxes: Story = { args: { question: maxes } };
export const AthleteProfile: Story = {
  args: {
    question: {
      id: "profile",
      kind: "profile",
      prompt: "Add what you know, then continue.",
      athlete: { id: "demo-priya", name: "Priya Nair" },
    },
  },
};
export const MessageBox: Story = {
  render: () => (
    <View style={{ gap: 16 }}>
      <Composer running={false} onSend={() => {}} onStop={() => {}} />
      <Composer running onSend={() => {}} onStop={() => {}} />
    </View>
  ),
};
