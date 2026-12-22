import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { createDemoData, DEMO_COACH_ID } from "@/lib/demo/seed";
import { renderApp } from "@/testing/render";
import { PlanEditorScreen } from "./plan-editor-screen";

const plan = createDemoData().plans[0].versions[0].plan;

async function open() {
  const onSave = jest.fn().mockResolvedValue(undefined);
  const onClose = jest.fn();
  await renderApp(<PlanEditorScreen title="Edit" initialPlan={plan} onSave={onSave} onClose={onClose} />, DEMO_COACH_ID);
  return { onSave, onClose };
}

it("saves an edited set, then closes", async () => {
  const { onSave, onClose } = await open();
  expect(screen.getByLabelText("Save")).toBeDisabled();
  await fireEvent.press(screen.getByLabelText(/^Edit Back Squat/));
  await fireEvent.changeText(await screen.findByLabelText("Set 1 reps"), "3");
  await fireEvent.press(screen.getByLabelText("Done"));
  await fireEvent.press(screen.getByLabelText("Save"));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(onSave.mock.calls[0][0].weeks[0].days[0].blocks[0].exercises[0].sets[0].planned.reps).toBe(3);
});

it("asks before discarding changes", async () => {
  const { onClose } = await open();
  await fireEvent.changeText(screen.getByLabelText("Plan name"), "Renamed");
  await fireEvent.press(screen.getByLabelText("Back"));
  expect(onClose).not.toHaveBeenCalled();
  await fireEvent.press(await screen.findByLabelText("Discard changes"));
  expect(onClose).toHaveBeenCalled();
});

it("won’t save an exercise nobody has chosen", async () => {
  await open();
  await fireEvent.press(screen.getByLabelText("Add exercise"));
  expect(await screen.findByText("Choose an exercise for every entry before saving.")).toBeOnTheScreen();
  expect(screen.getByLabelText("Save")).toBeDisabled();
});
