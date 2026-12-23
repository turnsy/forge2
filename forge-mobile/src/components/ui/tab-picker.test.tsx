import { fireEvent, render, screen } from "@testing-library/react-native";
import { ClipboardList, Dumbbell, Users } from "lucide-react-native";
import { TabPicker } from "./tab-picker";

const ITEMS = [
  { name: "athletes", title: "Athletes", icon: Users },
  { name: "plans", title: "Plans", icon: ClipboardList },
  { name: "exercises", title: "Exercises", icon: Dumbbell },
];
const at = (pageX: number) => ({ nativeEvent: { pageX } });

async function renderPicker() {
  const onSelect = jest.fn();
  await render(<TabPicker items={ITEMS} index={0} onSelect={onSelect} />);
  const picker = screen.getByLabelText("Athletes").parent!;
  // 308 less the inset on both sides leaves 100 for each tab.
  await fireEvent(picker, "layout", { nativeEvent: { layout: { width: 308 } } });
  return { onSelect, picker };
}

test("tapping a tab selects it", async () => {
  const { onSelect } = await renderPicker();
  expect(screen.getByLabelText("Athletes")).toBeSelected();
  await fireEvent.press(screen.getByLabelText("Plans"));
  expect(onSelect).toHaveBeenCalledWith(1);
});

test("dragging selects the nearest tab and stops at the last one", async () => {
  const { onSelect, picker } = await renderPicker();
  picker.props.onStartShouldSetResponderCapture(at(50));
  expect(picker.props.onMoveShouldSetResponderCapture(at(54))).toBe(false);
  expect(picker.props.onMoveShouldSetResponderCapture(at(70))).toBe(true);
  await fireEvent(picker, "responderRelease", at(140));
  expect(onSelect).toHaveBeenLastCalledWith(1);
  await fireEvent(picker, "responderRelease", at(900));
  expect(onSelect).toHaveBeenLastCalledWith(2);
});
