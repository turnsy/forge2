import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { renderApp } from "@/testing/render";
import { SignInScreen } from "./sign-in-screen";

it("explains a failed sign-in", async () => {
  await renderApp(<SignInScreen />, null);
  expect(screen.getByLabelText("Sign in")).toBeDisabled();
  await fireEvent.changeText(screen.getByLabelText("Email"), "nobody@demo.forge");
  await fireEvent.changeText(screen.getByLabelText("Password"), "password1");
  await fireEvent.press(screen.getByLabelText("Sign in"));
  expect(await screen.findByText(/No demo account uses that email/)).toBeOnTheScreen();
});

it("creates an account with the chosen role", async () => {
  const { data } = await renderApp(<SignInScreen />, null);
  await fireEvent.press(screen.getByLabelText("Create an account"));
  await fireEvent.press(screen.getByLabelText("Coach"));
  await fireEvent.changeText(screen.getByLabelText("Full name"), "Alex Doe");
  await fireEvent.changeText(screen.getByLabelText("Email"), "alex@demo.forge");
  await fireEvent.changeText(screen.getByLabelText("Password"), "short");
  expect(screen.getByLabelText("Create account")).toBeDisabled();
  await fireEvent.changeText(screen.getByLabelText("Password"), "long enough");
  await fireEvent.press(screen.getByLabelText("Create account"));
  await waitFor(() => expect(data.users.at(-1)).toMatchObject({ email: "alex@demo.forge", role: "coach" }));
});
