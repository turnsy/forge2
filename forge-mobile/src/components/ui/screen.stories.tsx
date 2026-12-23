import type { Meta, StoryObj } from "@storybook/react-native";
import { Plus } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import { Button } from "./button";
import { IconButton } from "./icon-button";
import { ListRow } from "./list";
import { PagedList } from "./paged-list";
import { Screen } from "./screen";
import { EmptyState } from "./state-view";

const EXERCISES = ["Back Squat", "Bench Press", "Deadlift", "Overhead Press", "Barbell Row", "Pull-up"];

function Example() {
  const [search, setSearch] = useState("");
  const [count, setCount] = useState(4);
  const found = EXERCISES.filter((name) => name.toLowerCase().includes(search.toLowerCase()));
  return (
    <View style={{ height: 600, marginHorizontal: -16 }}>
      <Screen
        title="Exercises"
        subtitle="Page frame, search and paging together"
        onBack={() => {}}
        actions={<IconButton icon={Plus} label="Add" onPress={() => {}} />}
        footer={<Button label="Save" onPress={() => {}} />}
      >
        <PagedList
          query={{
            data: found.slice(0, count),
            error: null,
            refetch: () => {},
            hasNextPage: found.length > count,
            isFetchingNextPage: false,
            fetchNextPage: () => setCount(EXERCISES.length),
          }}
          search={search}
          onSearch={setSearch}
          placeholder="Search exercises"
          empty={<EmptyState title="No exercises yet" />}
        >
          {(name) => <ListRow key={name} title={name} onPress={() => {}} />}
        </PagedList>
      </Screen>
    </View>
  );
}

const meta = { title: "Patterns/Screen", component: Example } satisfies Meta<typeof Example>;

export default meta;

export const Default: StoryObj<typeof meta> = {};
