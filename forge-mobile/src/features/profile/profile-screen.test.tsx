import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { DEMO_ATHLETE_ID, DEMO_COACH_ID, DEMO_FIELDS, type DemoData } from "@/lib/demo/seed";
import { renderApp } from "@/testing/render";
import { AthletesScreen } from "../athletes/athletes-screen";
import { TodayScreen } from "../workout/today-screen";
import { FieldEditorScreen } from "./field-editor-screen";
import { ProfileScreen } from "./profile-screen";

const answerOf = (data: DemoData, athleteId: string, fieldId: string) =>
  data.profileAnswers.find((answer) => answer.athleteId === athleteId && answer.field_id === fieldId)?.value;

it("points out invalid answers, then saves only what changed", async () => {
  const { data } = await renderApp(<ProfileScreen athleteId={DEMO_ATHLETE_ID} onBack={() => {}} />, DEMO_ATHLETE_ID);
  const weight = await screen.findByLabelText("Bodyweight (kg)");
  expect(weight).toHaveDisplayValue("63.4");
  expect(screen.getByLabelText("Save profile")).toBeDisabled();

  await fireEvent.changeText(weight, "900");
  await fireEvent.press(screen.getByLabelText("Save profile"));
  await screen.findByText("Enter a number from 30 to 250 with up to 1 decimal place.");
  await screen.findByText("Fix the highlighted answers first.");
  expect(answerOf(data, DEMO_ATHLETE_ID, DEMO_FIELDS.weight)).toBe(63.4);

  await fireEvent.changeText(weight, "64,1");
  await fireEvent.press(screen.getByLabelText("Barbell"));
  const events = data.profileEvents.length;
  await fireEvent.press(screen.getByLabelText("Save profile"));
  await waitFor(() => expect(answerOf(data, DEMO_ATHLETE_ID, DEMO_FIELDS.weight)).toBe(64.1));
  expect(answerOf(data, DEMO_ATHLETE_ID, DEMO_FIELDS.equipment)).toEqual(["dumbbells"]);
  expect(data.profileEvents).toHaveLength(events + 2);
});

it("asks before leaving unsaved answers behind", async () => {
  const onBack = jest.fn();
  await renderApp(<ProfileScreen athleteId="demo-priya" name="Priya Nair" onBack={onBack} />, DEMO_COACH_ID);
  await screen.findByText(/1 required answer missing/);
  await fireEvent.changeText(screen.getByLabelText("Date of birth · Required"), "20010203");
  expect(screen.getByLabelText("Date of birth · Required")).toHaveDisplayValue("2001-02-03");
  await fireEvent.press(screen.getByLabelText("Back"));
  expect(onBack).not.toHaveBeenCalled();
  await fireEvent.press(await screen.findByLabelText("Discard changes"));
  expect(onBack).toHaveBeenCalled();
});

it("asks the coach’s questions before linking, and lets them be skipped", async () => {
  const { data } = await renderApp(<TodayScreen onOpenProfile={() => {}} />, "demo-theo");
  await fireEvent.press(await screen.findByLabelText("Cancel request"));
  await fireEvent.changeText(await screen.findByLabelText("Invite code"), "FORGE-7K2M");
  await fireEvent.press(screen.getByLabelText("Continue"));
  await fireEvent.press(await screen.findByLabelText("Football"));
  await fireEvent.press(screen.getByLabelText("Send request"));
  await screen.findByText("Waiting for Sam Rivera to accept");
  await screen.findByText("1 required answer missing");
  expect(data.links.at(-1)).toMatchObject({ athleteId: "demo-theo", status: "pending" });
  expect(answerOf(data, "demo-theo", DEMO_FIELDS.sport)).toBe("football");
});

it("narrows the roster to unfinished profiles and by answer", async () => {
  await renderApp(<AthletesScreen onOpen={() => {}} onOpenInvites={() => {}} />, DEMO_COACH_ID);
  await screen.findByText("Maya Chen");
  await fireEvent.press(await screen.findByText("1 profile is missing answers"));
  await waitFor(() => expect(screen.queryByText("Maya Chen")).toBeNull());
  await screen.findByText("Priya Nair");
  await fireEvent.press(screen.getByLabelText("Remove filter Missing answers"));
  await fireEvent.press(await screen.findByLabelText("Filter"));
  await fireEvent.press(await screen.findByText("Main sport"));
  await fireEvent.press(await screen.findByLabelText("Football"));
  await fireEvent.press(screen.getByLabelText("Add filter"));
  await screen.findByLabelText("Remove filter Main sport: Football");
  await waitFor(() => expect(screen.queryByText("Priya Nair")).toBeNull());
  await screen.findByText("Jonas Weber");
});

it("adds a field with options", async () => {
  const onClose = jest.fn();
  const { data } = await renderApp(<FieldEditorScreen fieldId={null} onClose={onClose} />, DEMO_COACH_ID);
  await fireEvent.changeText(await screen.findByLabelText("Name"), "Dominant hand");
  await fireEvent.press(screen.getByLabelText("One choice"));
  await screen.findByText("Add at least one option.");
  for (const [index, name] of ["Left", "Right"].entries()) {
    await fireEvent.press(screen.getByLabelText("Add option"));
    await fireEvent.changeText(screen.getByLabelText(`Option ${index + 1}`), name);
  }
  await fireEvent.press(screen.getByLabelText("Save field"));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(data.profileFields.at(-1)).toMatchObject({
    label: "Dominant hand",
    type: "single_select",
    position: 6,
    options: [{ label: "Left" }, { label: "Right" }],
  });
});

it("retires a saved option instead of deleting it", async () => {
  const onClose = jest.fn();
  const { data } = await renderApp(<FieldEditorScreen fieldId={DEMO_FIELDS.sport} onClose={onClose} />, DEMO_COACH_ID);
  await fireEvent.press(await screen.findByLabelText("Remove Running"));
  await fireEvent.press(screen.getByLabelText("Save field"));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(data.profileFields[0].options.at(-1)).toMatchObject({ id: "running", archived: true });
});
