import type { Meta, StoryObj } from "@storybook/react-native";
import { useState } from "react";
import { OptionPills } from "./option-pills";

const options = ["Barbell", "Dumbbells", "Cables", "Bike"].map((label) => ({ value: label, label }));

function Pills({ multiple = false, error }: { multiple?: boolean; error?: string }) {
  const [value, setValue] = useState(["Barbell"]);
  return (
    <OptionPills
      label="Equipment"
      hint="Pick everything you can train with."
      error={error}
      multiple={multiple}
      options={[...options, { value: "old", label: "Rings (retired)", retired: true }]}
      value={value}
      onChange={setValue}
    />
  );
}

const meta = { title: "Primitives/Option pills", component: Pills } satisfies Meta<typeof Pills>;

export default meta;
type Story = StoryObj<typeof meta>;

export const One: Story = {};
export const Several: Story = { args: { multiple: true } };
export const Invalid: Story = { args: { error: "Choose from the current options." } };
