import type { Meta, StoryObj } from "@storybook/react-native";
import { useState } from "react";
import { View } from "react-native";
import { SearchField } from "./search-field";
import { TextField } from "./text-field";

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
