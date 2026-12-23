import { completeDayInPlan } from "@forge/core/athlete/plan/domain";
import type { AssignedPlan } from "@forge/core/athlete/plan/types";
import type { UserRole } from "@forge/core/auth/types";
import type { LibraryExercise } from "@forge/core/exercises/types";
import type { AthleteMaxEntry } from "@forge/core/maxes/group-by-exercise";
import type { Answer, Definition, Field, HistoryEvent } from "@forge/core/metadata/domain";
import type { WorkoutPlan } from "@forge/core/plans/workout-plan";
import { day, instruction, kg, lift, percent, plan, sets } from "./build-plan";

export type DemoUser = {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  inviteCode: string | null;
};

export type DemoLink = {
  id: string;
  coachId: string;
  athleteId: string;
  status: "pending" | "active";
  requestedAt: string;
  linkedAt: string | null;
};

export type DemoPlan = {
  id: string;
  coachId: string;
  createdAt: string;
  /** Newest first. */
  versions: { id: string; plan: WorkoutPlan; createdAt: string; changeSummary: string | null }[];
};

export type DemoData = {
  users: DemoUser[];
  links: DemoLink[];
  exercises: (LibraryExercise & { coachId: string })[];
  plans: DemoPlan[];
  assignments: AssignedPlan[];
  maxes: (AthleteMaxEntry & { athleteId: string })[];
  profileFields: Field[];
  profileAnswers: (Answer & { athleteId: string })[];
  /** Oldest first. */
  profileEvents: (HistoryEvent & { athleteId: string })[];
};

export const DEMO_COACH_ID = "demo-coach";
export const DEMO_ATHLETE_ID = "demo-maya";

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

export const LIFTS = {
  squat: { id: "ex-squat", name: "Back Squat" },
  bench: { id: "ex-bench", name: "Bench Press" },
  deadlift: { id: "ex-deadlift", name: "Deadlift" },
  press: { id: "ex-press", name: "Overhead Press" },
  closeGrip: { id: "ex-close-grip", name: "Close-grip Bench Press" },
  row: { id: "ex-row", name: "Barbell Row" },
  rdl: { id: "ex-rdl", name: "Romanian Deadlift" },
  splitSquat: { id: "ex-split-squat", name: "Bulgarian Split Squat" },
  pullUp: { id: "ex-pull-up", name: "Pull-up" },
  curl: { id: "ex-curl", name: "Dumbbell Curl" },
  extension: { id: "ex-extension", name: "Triceps Extension" },
  plank: { id: "ex-plank", name: "Plank" },
} as const;

const VIDEOS: Record<string, string> = {
  [LIFTS.squat.id]: "https://example.com/videos/back-squat",
  [LIFTS.rdl.id]: "https://example.com/videos/romanian-deadlift",
};

function strengthBlock(): WorkoutPlan {
  return plan(
    "Spring Strength Block",
    [72.5, 75, 80, 65].map((load, week) => ({
      name: week === 3 ? "Deload" : `Week ${week + 1}`,
      days: [
        day("Lower", [
          lift(LIFTS.squat, [...sets(3, 5, percent(load)), ...sets(1, "5+", percent(load))], {
            notes: "Pause one second in the hole on the first rep.",
          }),
          lift(LIFTS.rdl, sets(3, 8, kg(70 + week * 2.5))),
          lift(LIFTS.plank, instruction("3 rounds of 45 seconds, 30 seconds rest")),
        ]),
        day("Upper", [
          lift(LIFTS.bench, sets(4, 5, percent(load))),
          lift(LIFTS.closeGrip, sets(3, 8, percent(load - 12.5)), {
            basisRaw: LIFTS.bench.name,
            resolvedBasisExerciseId: LIFTS.bench.id,
          }),
          [lift(LIFTS.curl, sets(3, 12, kg(12.5))), lift(LIFTS.extension, sets(3, 12, kg(17.5)))],
        ]),
        day("Full body", [
          lift(LIFTS.deadlift, sets(3, 3, percent(load + 5))),
          lift(LIFTS.press, sets(4, 6, kg(35))),
          lift(LIFTS.row, sets(3, 10, kg(50))),
        ]),
      ],
    })),
  );
}

function hypertrophyPlan(): WorkoutPlan {
  return plan(
    "Hypertrophy Base",
    [1, 2, 3].map((week) => ({
      name: `Week ${week}`,
      days: [
        day("Push", [
          lift(LIFTS.bench, sets(4, 10, kg(55 + week * 2.5))),
          lift(LIFTS.press, sets(3, 12, kg(27.5))),
        ]),
        day("Pull", [
          lift(LIFTS.row, sets(4, 10, kg(45 + week * 2.5))),
          lift(LIFTS.pullUp, sets(3, 8, kg(0))),
        ]),
      ],
    })),
  );
}

function returnToTraining(): WorkoutPlan {
  return plan("Return to Training", [
    {
      days: [
        day("Easy full body", [
          lift(LIFTS.splitSquat, sets(3, 10, kg(10))),
          lift(LIFTS.row, sets(3, 12, kg(30))),
          lift(LIFTS.plank, instruction("Hold for quality, stop before you shake")),
        ]),
      ],
    },
  ]);
}

/** Logs a day as if the athlete hit the prescription, missing `skip` sets at the end. */
function trained(
  source: WorkoutPlan,
  weekPos: number,
  dayPos: number,
  maxes: Record<string, number>,
  skip = 0,
): WorkoutPlan {
  const next = structuredClone(source);
  const loggable = next.weeks[weekPos].days[dayPos].blocks.flatMap((block) =>
    block.exercises.flatMap((exercise) =>
      exercise.sets.map((set) => ({
        set,
        max: maxes[exercise.resolvedBasisExerciseId ?? exercise.resolvedExerciseId ?? ""] ?? 100,
      })),
    ),
  );
  for (const { set, max } of loggable.slice(0, loggable.length - skip)) {
    if (set.planned.type !== "exact") continue;
    const { reps, target } = set.planned;
    set.actual = {
      reps: typeof reps === "string" ? Number.parseInt(reps, 10) + 2 : reps,
      target:
        target.type === "percentage"
          ? kg(Math.round((max * target.value) / 100 / 2.5) * 2.5)
          : target,
    };
  }
  return completeDayInPlan(next, weekPos, dayPos).plan;
}

/** Filters only accept UUIDs, as on the server. */
const fieldId = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;

export const DEMO_FIELDS = {
  sport: fieldId(1),
  birthDate: fieldId(2),
  weight: fieldId(3),
  equipment: fieldId(4),
  injuries: fieldId(5),
  competing: fieldId(6),
};

function profileFields(): Field[] {
  const field = (id: string, position: number, definition: Partial<Definition> & Pick<Definition, "label" | "type">): Field => ({
    id,
    coach_id: DEMO_COACH_ID,
    version: 1,
    required: false,
    archived: false,
    options: [],
    position,
    ...definition,
  });
  const options = (...labels: string[]) => labels.map((label) => ({ id: label.toLowerCase(), label }));
  return [
    field(DEMO_FIELDS.sport, 0, {
      label: "Main sport",
      type: "single_select",
      required: true,
      options: options("Powerlifting", "Weightlifting", "Football", "Running"),
    }),
    field(DEMO_FIELDS.birthDate, 1, { label: "Date of birth", type: "date", required: true, semantic: "birth_date" }),
    field(DEMO_FIELDS.weight, 2, { label: "Bodyweight", type: "number", unit: "kg", min: 30, max: 250, precision: 1 }),
    field(DEMO_FIELDS.equipment, 3, {
      label: "Equipment",
      description: "Pick everything you can train with.",
      type: "multi_select",
      options: options("Barbell", "Dumbbells", "Cables", "Bike"),
    }),
    field(DEMO_FIELDS.injuries, 4, {
      label: "Injuries",
      description: "Anything your coach should plan around.",
      type: "text",
      maxLength: 500,
    }),
    field(DEMO_FIELDS.competing, 5, { label: "Competing this year?", type: "boolean" }),
  ];
}

export function createDemoData(): DemoData {
  const strength = strengthBlock();
  const hypertrophy = hypertrophyPlan();
  const comeback = returnToTraining();
  const mayaMaxes = { [LIFTS.squat.id]: 105, [LIFTS.bench.id]: 62.5, [LIFTS.deadlift.id]: 130 };

  let mayaPlan = structuredClone(strength);
  mayaPlan = trained(mayaPlan, 0, 0, mayaMaxes);
  mayaPlan = trained(mayaPlan, 0, 1, mayaMaxes, 2);
  mayaPlan = trained(mayaPlan, 0, 2, mayaMaxes);

  let mayaPrevious = structuredClone(hypertrophy);
  mayaPrevious.weeks.forEach((week, weekPos) =>
    week.days.forEach((_, dayPos) => {
      mayaPrevious = trained(mayaPrevious, weekPos, dayPos, mayaMaxes);
    }),
  );
  const jonasPlan = trained(structuredClone(hypertrophy), 0, 0, {});

  const user = (id: string, fullName: string, email: string): DemoUser => ({
    id,
    fullName,
    email,
    role: "athlete",
    inviteCode: null,
  });
  const link = (athleteId: string, days: number, status: DemoLink["status"] = "active"): DemoLink => ({
    id: `link-${athleteId}`,
    coachId: DEMO_COACH_ID,
    athleteId,
    status,
    requestedAt: daysAgo(days + 1),
    linkedAt: status === "active" ? daysAgo(days) : null,
  });
  const template = (id: string, source: WorkoutPlan, days: number, summary: string | null): DemoPlan => ({
    id,
    coachId: DEMO_COACH_ID,
    createdAt: daysAgo(days),
    versions: [{ id: `${id}-v1`, plan: source, createdAt: daysAgo(days), changeSummary: summary }],
  });
  const assignment = (
    id: string,
    athleteId: string,
    assigned: WorkoutPlan,
    days: number,
    status: AssignedPlan["status"] = "active",
    endedDaysAgo = 0,
  ): AssignedPlan => ({
    id,
    athleteId,
    coachId: DEMO_COACH_ID,
    status,
    assignedAt: daysAgo(days),
    completedAt: status === "completed" ? daysAgo(endedDaysAgo) : null,
    unassignedAt: status === "unassigned" ? daysAgo(endedDaysAgo) : null,
    planVersionId: null,
    plan: assigned,
  });
  const max = (
    athleteId: string,
    exercise: { id: string; name: string },
    value: number,
    days: number,
    source: string,
  ) => ({
    id: `max-${athleteId}-${exercise.id}-${days}`,
    athleteId,
    exercise_id: exercise.id,
    exercise_name: exercise.name,
    value,
    unit: "kg",
    logged_at: daysAgo(days),
    source,
    voided_at: null,
  });

  const fields = profileFields();
  const answers = (
    [
      [DEMO_ATHLETE_ID, DEMO_FIELDS.sport, "powerlifting", 119],
      [DEMO_ATHLETE_ID, DEMO_FIELDS.birthDate, "1998-04-12", 119],
      [DEMO_ATHLETE_ID, DEMO_FIELDS.weight, 63.4, 8],
      [DEMO_ATHLETE_ID, DEMO_FIELDS.equipment, ["barbell", "dumbbells"], 119],
      [DEMO_ATHLETE_ID, DEMO_FIELDS.competing, true, 30],
      ["demo-jonas", DEMO_FIELDS.sport, "football", 44],
      ["demo-jonas", DEMO_FIELDS.birthDate, "2009-09-02", 44],
      ["demo-jonas", DEMO_FIELDS.weight, 78, 44],
      ["demo-priya", DEMO_FIELDS.sport, "running", 5],
      ["demo-theo", DEMO_FIELDS.sport, "weightlifting", 0],
    ] as const
  ).map(([athleteId, field_id, value, days]) => ({
    athleteId,
    field_id,
    value: typeof value === "object" ? [...value] : value,
    updated_at: daysAgo(days),
    updated_by: athleteId,
  }));

  return {
    profileFields: fields,
    profileAnswers: answers,
    profileEvents: [...answers]
      .sort((a, b) => a.updated_at.localeCompare(b.updated_at))
      .map((answer, index) => ({
        id: index + 1,
        athleteId: answer.athleteId,
        field_id: answer.field_id,
        value: answer.value,
        definition: fields.find((field) => field.id === answer.field_id),
        actor_id: answer.athleteId,
        created_at: answer.updated_at,
      })),
    users: [
      {
        id: DEMO_COACH_ID,
        fullName: "Sam Rivera",
        email: "coach@demo.forge",
        role: "coach",
        inviteCode: "FORGE-7K2M",
      },
      user(DEMO_ATHLETE_ID, "Maya Chen", "athlete@demo.forge"),
      user("demo-jonas", "Jonas Weber", "jonas@demo.forge"),
      user("demo-priya", "Priya Nair", "priya@demo.forge"),
      user("demo-theo", "Theo Martin", "theo@demo.forge"),
    ],
    links: [
      link(DEMO_ATHLETE_ID, 120),
      link("demo-jonas", 45),
      link("demo-priya", 6),
      link("demo-theo", 0, "pending"),
    ],
    exercises: Object.values(LIFTS).map((exercise) => ({
      ...exercise,
      coachId: DEMO_COACH_ID,
      video_url: VIDEOS[exercise.id] ?? null,
    })),
    plans: [
      template("plan-strength", strength, 12, null),
      template("plan-hypertrophy", hypertrophy, 60, null),
      template("plan-return", comeback, 90, null),
    ],
    assignments: [
      assignment("assign-maya", DEMO_ATHLETE_ID, mayaPlan, 7),
      assignment("assign-maya-old", DEMO_ATHLETE_ID, mayaPrevious, 60, "completed", 14),
      assignment("assign-maya-first", DEMO_ATHLETE_ID, comeback, 90, "unassigned", 62),
      assignment("assign-jonas", "demo-jonas", jonasPlan, 5),
    ],
    maxes: [
      max(DEMO_ATHLETE_ID, LIFTS.squat, 105, 9, "coach_entered"),
      max(DEMO_ATHLETE_ID, LIFTS.squat, 100, 48, "logged_single"),
      max(DEMO_ATHLETE_ID, LIFTS.squat, 92.5, 118, "tested"),
      max(DEMO_ATHLETE_ID, LIFTS.bench, 62.5, 9, "athlete_entered"),
      max(DEMO_ATHLETE_ID, LIFTS.bench, 60, 70, "tested"),
      max(DEMO_ATHLETE_ID, LIFTS.deadlift, 130, 22, "logged_single"),
      max("demo-jonas", LIFTS.bench, 95, 30, "tested"),
    ],
  };
}
