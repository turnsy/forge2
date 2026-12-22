import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { DEMO_ATHLETE_ID } from "@/lib/demo/seed";
import { renderApp } from "@/testing/render";
import { TodayScreen } from "./today-screen";

const lower = (data: Awaited<ReturnType<typeof renderApp>>["data"]) => data.assignments[0].plan.weeks[1].days[0];

it("saves a set as prescribed with one tap, and typed sets with a comma", async () => {
  const { data } = await renderApp(<TodayScreen onOpenProfile={() => {}} />, DEMO_ATHLETE_ID);
  await fireEvent.press(await screen.findByLabelText("Back Squat, set 1 done"));
  await fireEvent.changeText(screen.getByLabelText("Back Squat, set 2 reps"), "4");
  await fireEvent.changeText(screen.getByLabelText("Back Squat, set 2 kg"), "77,5");
  await waitFor(() => expect(lower(data).blocks[0].exercises[0].sets[1].actual).toMatchObject({ reps: 4 }), {
    timeout: 3000,
  });
  const [first, second] = lower(data).blocks[0].exercises[0].sets;
  expect(first.actual).toMatchObject({ reps: 5 });
  expect(second.actual).toMatchObject({ target: { value: 77.5 } });
});

it("warns before skipping unfinished sets", async () => {
  const { data } = await renderApp(<TodayScreen onOpenProfile={() => {}} />, DEMO_ATHLETE_ID);
  await fireEvent.press(await screen.findByLabelText("Complete day"));
  await fireEvent.press(await screen.findByText("Skip and complete"));
  await waitFor(() => expect(lower(data).blocks[0].exercises[0].sets[0].status).toBe("skipped"));
});
