import type { Meta, StoryObj } from "@storybook/react-native";
import { useState } from "react";
import type { DraftValues, Value } from "@forge/core/metadata/domain";
import { createDemoData, DEMO_ATHLETE_ID, DEMO_FIELDS } from "@/lib/demo/seed";
import { FilterForm } from "./filter-sheet";
import { ProfileInputs } from "./profile-inputs";
import { ProfileSummary } from "./profile-summary";

const { profileFields } = createDemoData();

function Inputs({ problems }: { problems?: Record<string, string> }) {
  const [values, setValues] = useState<DraftValues>({});
  const change = (id: string, value: Value) => setValues((current) => ({ ...current, [id]: value }));
  return <ProfileInputs fields={profileFields} values={values} problems={problems} onChange={change} />;
}

const meta = { title: "Profiles/Athlete profile", component: Inputs } satisfies Meta<typeof Inputs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EveryType: Story = {};
export const Problems: Story = {
  args: {
    problems: {
      [DEMO_FIELDS.sport]: "Choose from the current options.",
      [DEMO_FIELDS.weight]: "Enter a number from 30 to 250 with up to 1 decimal place.",
    },
  },
};
export const Summary: Story = { render: () => <ProfileSummary athleteId={DEMO_ATHLETE_ID} onEdit={() => {}} /> };
export const Filter: Story = { render: () => <FilterForm fields={profileFields} onAdd={() => {}} /> };
