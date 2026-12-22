import type { Meta, StoryObj } from "@storybook/react-native";
import { ListFilter, X } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import { ActionChip, ChipRow, MenuChip } from "./chip";
import { ChipTabs } from "./chip-tabs";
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
      <ChipTabs
        label="Days"
        leading={<MenuChip label="Week 2" onPress={() => {}} />}
        items={[
          { label: "Lower", dot: "success" },
          { label: "Upper", dot: "warning" },
          { label: "Full body" },
          { label: "Conditioning" },
        ]}
        index={selected}
        onSelect={setSelected}
      />
    </View>
  );
}

const meta = { title: "Primitives/Choices", component: Segments } satisfies Meta<typeof Segments>;

export default meta;

export const Segmented: StoryObj<typeof meta> = {};
export const DayChips: StoryObj<typeof meta> = { render: () => <Chips /> };
export const Filters: StoryObj<typeof meta> = {
  render: () => (
    <ChipRow label="Filters">
      <ActionChip label="Filter" icon={ListFilter} onPress={() => {}} />
      <ActionChip label="Main sport: Football" icon={X} accessibilityLabel="Remove filter" onPress={() => {}} />
    </ChipRow>
  ),
};
