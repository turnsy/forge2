import { createDemoApi } from "./api";
import { createDemoData, DEMO_ATHLETE_ID, DEMO_COACH_ID, DEMO_FIELDS } from "./seed";

const setup = () => {
  const data = createDemoData();
  const as = (id: string) => createDemoApi({ data, currentUserId: () => id, delayMs: 0 });
  return { data, as, coach: as(DEMO_COACH_ID), athlete: as(DEMO_ATHLETE_ID) };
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

const names = (page: { items: { name: string }[] }) => page.items.map((item) => item.name);

it("links with answers in one step, or not at all", async () => {
  const { as, coach } = setup();
  const athlete = as("demo-theo");
  const [pending] = await coach.coach.invites();
  await athlete.updateLink(pending.relationshipId, "cancel");
  const fields = await athlete.athlete.inviteFields("forge-7k2m");
  const weight = fields.find((field) => field.id === DEMO_FIELDS.weight)!;
  const answer = { fieldId: weight.id, version: weight.version };

  await expect(athlete.athlete.requestLink("FORGE-7K2M", [{ ...answer, value: 900 }])).rejects.toThrow("Bodyweight");
  expect((await athlete.athlete.home()).link).toBeNull();

  await athlete.athlete.requestLink("FORGE-7K2M", [{ ...answer, value: 81.5 }]);
  const profile = await coach.profile("demo-theo");
  expect(profile.values).toContainEqual(expect.objectContaining({ field_id: weight.id, value: 81.5 }));
  await expect(athlete.athlete.inviteFields("nope")).rejects.toThrow("invite code is not valid");
});

it("keeps athletes out of each other’s profiles", async () => {
  const { athlete } = setup();
  await expect(athlete.profile("demo-jonas")).rejects.toThrow("access denied");
});

it("filters the roster by age, choice and missing answers", async () => {
  const { coach } = setup();
  const { sport, birthDate, weight } = DEMO_FIELDS;
  const roster = async (params: Parameters<typeof coach.coach.roster>[0]) => names(await coach.coach.roster(params));
  expect(await roster({ filters: [{ fieldId: birthDate, op: "age_between", value: 20, upper: 60 }] })).toEqual(["Maya Chen"]);
  expect(await roster({ filters: [{ fieldId: sport, op: "any", value: ["football", "running"] }] })).toEqual([
    "Jonas Weber",
    "Priya Nair",
  ]);
  expect(await roster({ filters: [{ fieldId: weight, op: "missing" }] })).toEqual(["Priya Nair"]);
  expect(await roster({ incomplete: true })).toEqual(["Priya Nair"]);
});

it("converts answers with a field’s unit, refuses stale edits and records both", async () => {
  const { coach } = setup();
  const field = (await coach.coach.profileFields()).find((item) => item.id === DEMO_FIELDS.weight)!;
  const { id, coach_id: _, version, ...definition } = field;
  await coach.coach.saveProfileField({ id, version, definition: { ...definition, unit: "lb", max: 600 } });
  const { values } = await coach.profile(DEMO_ATHLETE_ID);
  expect(values.find((answer) => answer.field_id === id)?.value).toBe(139.8);
  const [latest] = (await coach.profileHistory(DEMO_ATHLETE_ID)).events;
  expect(latest).toMatchObject({ value: 139.8, definition: { unit: "lb" }, actor: { role: "coach" } });

  await expect(coach.saveProfile(DEMO_ATHLETE_ID, [{ fieldId: id, version, value: 60 }])).rejects.toThrow("Field changed");
  await expect(
    coach.coach.saveProfileField({ id, version: version + 1, definition: { ...definition, type: "text" } }),
  ).rejects.toThrow("Archive this field");
});

it("reports who still has to answer a new required field", async () => {
  const { coach } = setup();
  const { missingAthleteCount } = await coach.coach.saveProfileField({
    definition: { label: "Shoe size", type: "number", required: true, archived: false, options: [], position: 9 },
  });
  expect(missingAthleteCount).toBe(3);
});
