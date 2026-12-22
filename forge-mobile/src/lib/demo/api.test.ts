import { createDemoApi } from "./api";
import { createDemoData, DEMO_ATHLETE_ID, DEMO_COACH_ID } from "./seed";

const setup = () => {
  const data = createDemoData();
  const as = (id: string) => createDemoApi({ data, currentUserId: () => id, delayMs: 0 });
  return { coach: as(DEMO_COACH_ID), athlete: as(DEMO_ATHLETE_ID) };
};

it("shows an athlete the plan their coach assigns, and moves the old one to history", async () => {
  const { coach, athlete } = setup();
  const before = await athlete.athlete.home();
  const plan = (await coach.coach.plans({})).items.find((item) => item.title === "Hypertrophy Base")!;
  await coach.coach.assignPlan(plan.id, [DEMO_ATHLETE_ID]);
  expect((await athlete.athlete.home()).assignment?.plan.name).toBe("Hypertrophy Base");
  expect((await athlete.athlete.history()).map((item) => item.id)).toContain(before.assignment!.id);
});

it("adds exercises a saved plan names for the first time to the library", async () => {
  const { coach } = setup();
  const [first] = (await coach.coach.plans({})).items;
  const { plan } = await coach.coach.plan(first.id);
  const draft = structuredClone(plan);
  Object.assign(draft.weeks[0].days[0].blocks[0].exercises[0], { name: "Zercher Squat", resolvedExerciseId: undefined });
  const { planId } = await coach.coach.createPlan({ plan: draft, title: "New block" });
  const saved = await coach.coach.plan(planId);
  const found = await coach.coach.exercises({ q: "zercher", page: 1 });
  expect(found.exercises).toHaveLength(1);
  expect(saved.plan.weeks[0].days[0].blocks[0].exercises[0].resolvedExerciseId).toBe(found.exercises[0].id);
});
