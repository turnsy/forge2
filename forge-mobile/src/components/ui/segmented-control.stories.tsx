import type { Meta, StoryObj } from "@storybook/react-native";
import { ListFilter, X } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import { ActionChip, Chip, ChipRow } from "./chip";
import { SegmentedControl } from "./segmented-control";

const OPTIONS = ["Plan", "History", "Maxes", "Profile"].map((label) => ({ value: label, label }));

function Segments() {
  const [value, setValue] = useState("Plan");
  return <SegmentedControl label="Section" options={OPTIONS} value={value} onChange={setValue} />;
}

function Chips() {
  const [selected, setSelected] = useState(1);
  return (
    <View style={{ marginHorizontal: 4 }}>
      <ChipRow label="Days">
        {["Lower", "Upper", "Full body", "Conditioning"].map((label, index) => (
          <Chip
            key={label}
            label={label}
            selected={index === selected}
            dot={index === 0 ? "success" : index === 1 ? "warning" : undefined}
            onPress={() => setSelected(index)}
          />
        ))}
      </ChipRow>
    </View>
  );
}

const meta = { title: "Primitives/Choices", component: Segments } satisfies Meta<typeof Segments>;

export default meta;

export const Segmented: StoryObj<typeof meta> = {};
export const DayChips: StoryObj<typeof meta> = { render: () => <Chips /> };
export const Filters: StoryObj<typeof meta> = {
  render: () => (
    <ChipRow label="Filters" role="toolbar">
      <ActionChip label="Filter" icon={ListFilter} onPress={() => {}} />
      <ActionChip label="Main sport: Football" icon={X} accessibilityLabel="Remove filter" onPress={() => {}} />
    </ChipRow>
  ),
};
