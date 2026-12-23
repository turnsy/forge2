import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { DEMO_COACH_ID } from "@/lib/demo/seed";
import { renderApp } from "@/testing/render";
import { AssistantProvider } from "./assistant-store";
import { AssistantScreen } from "./assistant-screen";

it("asks questions, writes a plan and opens it", async () => {
  const onOpenPlan = jest.fn();
  await renderApp(
    <AssistantProvider>
      <AssistantScreen onOpenPlan={onOpenPlan} onOpenProfile={() => {}} />
    </AssistantProvider>,
    DEMO_COACH_ID,
  );
  await fireEvent.changeText(await screen.findByLabelText("Message"), "Build a 4-week strength block");
  await fireEvent.press(screen.getByLabelText("Send"));
  await fireEvent.press(await screen.findByText("3 days"));
  await fireEvent.press(screen.getByText("Confirm"));
  await screen.findByText("Which lifts should the block focus on?");
  await waitFor(() => expect(screen.getByLabelText("Skip")).toBeEnabled());
  await fireEvent.press(screen.getByLabelText("Skip"));
  await screen.findByText(/training maxes/);
  await waitFor(() => expect(screen.getByLabelText("Skip")).toBeEnabled());
  await fireEvent.press(screen.getByLabelText("Skip"));
  await fireEvent.press(await screen.findByLabelText("Open 3-Day Strength Block"));
  expect(onOpenPlan).toHaveBeenCalled();
});
