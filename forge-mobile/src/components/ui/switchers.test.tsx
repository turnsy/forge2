import { fireEvent, render, screen } from "@testing-library/react-native";
import { ChipTabs } from "./chip-tabs";
import { SegmentedControl } from "./segmented-control";

const at = (pageX: number) => ({ nativeEvent: { pageX } });
const layout = (x: number, width: number) => ({ nativeEvent: { layout: { x, y: 0, width, height: 40 } } });
const UNITS = [
  { value: "kg", label: "Kilograms" },
  { value: "lb", label: "Pounds" },
];

test("a segment can be reached by dragging, and only reports a change", async () => {
  const onChange = jest.fn();
  await render(<SegmentedControl label="Unit" options={UNITS} value="kg" onChange={onChange} />);
  const track = screen.getByLabelText("Unit");
  // 206 less the inset on both sides leaves 100 for each segment.
  await fireEvent(track, "layout", layout(0, 206));
  track.props.onStartShouldSetResponderCapture(at(50));
  expect(track.props.onMoveShouldSetResponderCapture(at(70))).toBe(true);
  await fireEvent(track, "responderRelease", at(80));
  expect(onChange).not.toHaveBeenCalled();
  await fireEvent(track, "responderRelease", at(120));
  expect(onChange).toHaveBeenCalledWith("lb");
});

test("a disabled control can’t be dragged", async () => {
  await render(<SegmentedControl disabled label="Unit" options={UNITS} value="kg" onChange={() => {}} />);
  const track = screen.getByLabelText("Unit");
  await fireEvent(track, "layout", layout(0, 206));
  track.props.onStartShouldSetResponderCapture(at(50));
  expect(track.props.onMoveShouldSetResponderCapture(at(120))).toBe(false);
});

test("chips of different widths drag to the nearest one, but a full row scrolls instead", async () => {
  const onSelect = jest.fn();
  const items = [{ label: "Lower" }, { label: "Full body", dot: "success" as const }, { label: "Upper" }];
  await render(<ChipTabs label="Days" items={items} index={0} onSelect={onSelect} />);
  const row = screen.getByLabelText("Days");
  const first = screen.getByLabelText("Lower");
  const track = first.parent!;
  await fireEvent(first, "layout", layout(0, 60));
  await fireEvent(screen.getByLabelText("Full body, completed"), "layout", layout(64, 120));
  await fireEvent(screen.getByLabelText("Upper"), "layout", layout(188, 60));
  await fireEvent(row, "layout", layout(0, 300));

  track.props.onStartShouldSetResponderCapture(at(20));
  expect(track.props.onMoveShouldSetResponderCapture(at(60))).toBe(true);
  await fireEvent(track, "responderRelease", at(100));
  expect(onSelect).toHaveBeenLastCalledWith(1);
  await fireEvent(track, "responderRelease", at(900));
  expect(onSelect).toHaveBeenLastCalledWith(2);

  await fireEvent(row, "contentSizeChange", 500, 40);
  expect(track.props.onMoveShouldSetResponderCapture(at(60))).toBe(false);
  // Unless it is the highlight that is being held.
  await fireEvent(first, "touchStart");
  expect(track.props.onMoveShouldSetResponderCapture(at(60))).toBe(true);
});
