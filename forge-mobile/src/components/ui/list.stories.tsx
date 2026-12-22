import type { Meta, StoryObj } from "@storybook/react-native";
import { LogOut, Pencil } from "lucide-react-native";
import { Avatar } from "./avatar";
import { Badge } from "./badge";
import { IconButton } from "./icon-button";
import { ListGroup, ListRow } from "./list";

const press = () => {};

function Rows() {
  return (
    <ListGroup title="Athletes">
      <ListRow
        leading={<Avatar name="Maya Chen" />}
        title="Maya Chen"
        subtitle="Spring Strength Block"
        value="25%"
        onPress={press}
      />
      <ListRow title="Hypertrophy Base" trailing={<Badge label="Completed" tone="success" />} onPress={press} />
      <ListRow
        title="With its own button"
        actions={<IconButton icon={Pencil} label="Rename" tone="muted" onPress={press} />}
        onPress={press}
      />
      <ListRow title="Sign out" icon={LogOut} tone="danger" trailing={null} onPress={press} />
      <ListRow title="Unavailable" disabled onPress={press} />
    </ListGroup>
  );
}

function Choices() {
  return (
    <ListGroup>
      <ListRow title="Maya Chen" selected onPress={press} />
      <ListRow title="Jonas Weber" selected={false} onPress={press} />
    </ListGroup>
  );
}

const meta = { title: "Patterns/List", component: Rows } satisfies Meta<typeof Rows>;

export default meta;

export const Mixed: StoryObj<typeof meta> = {};
export const Selection: StoryObj<typeof meta> = { render: () => <Choices /> };
