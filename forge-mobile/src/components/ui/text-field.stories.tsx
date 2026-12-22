import type { Meta, StoryObj } from "@storybook/react-native";
import { useState } from "react";
import { View } from "react-native";
import { SearchField } from "./search-field";
import { TextField } from "./text-field";
import { DateField, NumberField } from "./value-fields";

const meta = {
  title: "Primitives/Fields",
  component: TextField,
  args: { label: "Email", placeholder: "you@example.com" },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Text: Story = {
  render: (args) => (
    <View style={{ gap: 16 }}>
      <TextField {...args} />
      <TextField {...args} label="Password" placeholder="" secureTextEntry hint="At least 8 characters" />
      <TextField {...args} defaultValue="not-an-email" error="Enter a valid email." />
      <TextField {...args} label="Notes" placeholder="Cues for the athlete" multiline />
      <TextField {...args} label="Unavailable" editable={false} />
    </View>
  ),
};

function Search() {
  const [value, setValue] = useState("Squat");
  return <SearchField value={value} onChange={setValue} placeholder="Search exercises" />;
}

export const Searching: Story = { render: () => <Search /> };

function Values() {
  const [weight, setWeight] = useState<number | null>(63.4);
  const [date, setDate] = useState<string | null>("1998-04");
  return (
    <View style={{ gap: 16 }}>
      <NumberField label="Bodyweight (kg)" value={weight} onChange={setWeight} />
      <DateField label="Date of birth" value={date} onChange={setDate} />
    </View>
  );
}

export const NumbersAndDates: Story = { render: () => <Values /> };
