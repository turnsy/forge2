import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const accounts = JSON.parse(readFileSync(".visual-qa/accounts.json", "utf8"));
const browser = await chromium.launch();
const button = (page, name) => page.getByRole("button", { name, exact: true });
async function signIn(role, viewport) {
  const context = await browser.newContext({ baseURL: "http://127.0.0.1:3187", viewport });
  const page = await context.newPage();
  page.setDefaultTimeout(45000);
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.getByRole("textbox", {name: "Email"}).fill(accounts[role].email);
  await page.locator("input[type=password]:visible").fill(accounts[role].password);
  await button(page, "Continue").click();
  await page.waitForURL("/" + role);
  console.log("Signed in as " + role);
  return page;
}

try {
  const coach = await signIn("coach", { width: 1440, height: 900 });
  const athlete = await signIn("athlete", { width: 390, height: 844 });
  await athlete.getByRole("textbox", { name: "Invite code" }).fill("48261037");
  await button(athlete, "Link to coach").click();
  await athlete.getByText("Waiting for QA coach to accept").waitFor();
  await athlete.screenshot({ path: "visual-qa-evidence/athlete-pending-mobile.png" });
  await coach.goto("/coach/athletes/pending", { waitUntil: "networkidle" });
  await coach.getByText("QA athlete", { exact: true }).waitFor();
  await coach.screenshot({ path: "visual-qa-evidence/coach-pending-desktop.png" });
  await button(coach, "Accept").click();
  await coach.getByText("No pending invites").waitFor();
  await athlete.goto("/athlete/settings", { waitUntil: "networkidle" });
  await athlete.reload();
  await button(athlete, "Unlink coach").waitFor();
  await button(athlete, "Unlink coach").scrollIntoViewIfNeeded();
  await athlete.screenshot({ path: "visual-qa-evidence/athlete-linked-mobile.png" });
  console.log("PASS: both users signed in, athlete requested a coach, coach accepted, and the active link survived reload.");
} finally {
  await browser.close();
}
