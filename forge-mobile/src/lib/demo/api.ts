import type { ForgeApi } from "@forge/core/api/contract";
import { ForgeApiError } from "@forge/core/api/errors";
import {
  applySetActuals,
  areAllDaysComplete,
  completeDayInPlan,
  computePlanCompletionPercent,
  findNextDayAfter,
} from "@forge/core/athlete/plan/domain";
import { exerciseVideoInput } from "@forge/core/exercises/video-url";
import { normalizeLinkError } from "@forge/core/links/errors";
import { DEFAULT_LIST_LIMIT, type PaginatedResult } from "@forge/core/lists/types";
import { groupMaxesByExercise, type AthleteMaxEntry } from "@forge/core/maxes/group-by-exercise";
import type { WorkoutPlan } from "@forge/core/plans/workout-plan";
import { createDemoProfiles } from "./profiles";
import type { DemoData, DemoLink, DemoPlan, DemoUser } from "./seed";

const EXERCISES_PER_PAGE = 20;

const matches = (text: string, query = "") =>
  text.toLowerCase().includes(query.trim().toLowerCase());

const notFound = (what: string) => new ForgeApiError(`${what} not found`, 404);

function paginate<T>(items: T[], page = 1, limit = DEFAULT_LIST_LIMIT): PaginatedResult<T> {
  const start = (page - 1) * limit;
  return {
    items: items.slice(start, start + limit),
    total: items.length,
    page,
    limit,
    hasMore: start + limit < items.length,
  };
}

/** The Forge API over in-memory data. Follows the server's rules closely enough to try every flow. */
export function createDemoApi({
  data,
  currentUserId,
  delayMs = 250,
}: {
  data: DemoData;
  currentUserId: () => string | null;
  delayMs?: number;
}): ForgeApi {
  let sequence = 0;
  const nextId = (prefix: string) => `${prefix}-new-${(sequence += 1)}`;
  const now = () => new Date().toISOString();

  function me(): DemoUser {
    const user = data.users.find((candidate) => candidate.id === currentUserId());
    if (!user) throw new ForgeApiError("Unauthorized", 401);
    return user;
  }
  const userById = (id: string) => data.users.find((user) => user.id === id);

  /** Answers later, with a copy, so nothing on screen can change the stored data. */
  async function reply<T>(work: () => T): Promise<T> {
    if (delayMs > 0) await new Promise((resolve) => setTimeout(resolve, delayMs));
    const result = work();
    return result === undefined ? result : structuredClone(result);
  }

  function myLink(): DemoLink | undefined {
    return data.links.find((link) => link.athleteId === me().id);
  }
  function linkToAthlete(athleteId: string): DemoLink {
    const link = data.links.find(
      (candidate) =>
        candidate.athleteId === athleteId &&
        candidate.coachId === me().id &&
        candidate.status === "active",
    );
    if (!link) throw notFound("Athlete");
    return link;
  }
  const activeAssignment = (athleteId: string) =>
    data.assignments.find((item) => item.athleteId === athleteId && item.status === "active");
  const maxesFor = (athleteId: string) =>
    data.maxes
      .filter((max) => max.athleteId === athleteId)
      .sort((a, b) => b.logged_at.localeCompare(a.logged_at));

  /** Athletes use their coach's library. */
  function library() {
    const user = me();
    const coachId = user.role === "coach" ? user.id : myLink()?.coachId;
    return data.exercises
      .filter((exercise) => exercise.coachId === coachId)
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  function exerciseById(id: string) {
    const exercise = library().find((candidate) => candidate.id === id);
    if (!exercise) throw notFound("Exercise");
    return exercise;
  }
  const search = (query: string) =>
    library()
      .filter((exercise) => matches(exercise.name, query))
      .slice(0, 8)
      .map(({ id, name }) => ({ id, name }));

  function planById(id: string): DemoPlan {
    const plan = data.plans.find((candidate) => candidate.id === id && candidate.coachId === me().id);
    if (!plan) throw notFound("Plan");
    return plan;
  }
  /** Assignments don't record their template, so count the ones that still share its name. */
  const activeCopies = (plan: DemoPlan) =>
    data.assignments.filter(
      (item) =>
        item.status === "active" &&
        item.coachId === plan.coachId &&
        plan.versions.some((version) => version.id === item.planVersionId || version.plan.name === item.plan.name),
    );

  function saveMax(athleteId: string, input: { exerciseId: string; value: number; unit: string }, source: string) {
    const exercise = exerciseById(input.exerciseId);
    const entry: AthleteMaxEntry & { athleteId: string } = {
      id: nextId("max"),
      athleteId,
      exercise_id: exercise.id,
      exercise_name: exercise.name,
      value: input.value,
      unit: input.unit,
      logged_at: now(),
      source,
      voided_at: null,
    };
    data.maxes.push(entry);
  }

  const usesExercise = (plan: WorkoutPlan, id: string, unfinishedOnly = false) =>
    plan.weeks.some((week) =>
      week.days.some((day) =>
        day.blocks.some((block) =>
          block.exercises.some(
            (exercise) =>
              exercise.resolvedExerciseId === id &&
              (!unfinishedOnly || exercise.sets.some((set) => set.status === "planned")),
          ),
        ),
      ),
    );
  function relabel(plan: WorkoutPlan, id: string, next: { id: string; name: string }) {
    for (const week of plan.weeks)
      for (const day of week.days)
        for (const block of day.blocks)
          for (const exercise of block.exercises)
            if (exercise.resolvedExerciseId === id && exercise.sets.every((set) => set.status === "planned")) {
              exercise.name = next.name;
              exercise.resolvedExerciseId = next.id;
            }
  }
  /** As on the server: exercises that arrive with only a name are matched, or added to the library. */
  function store(plan: WorkoutPlan, name: string): WorkoutPlan {
    const next = structuredClone({ ...plan, name });
    for (const week of next.weeks)
      for (const day of week.days)
        for (const block of day.blocks)
          for (const exercise of block.exercises) exercise.resolvedExerciseId ??= confirmByName(exercise.name).id;
    return next;
  }
  function confirmByName(name: string) {
    const existing = library().find((exercise) => exercise.name.toLowerCase() === name.trim().toLowerCase());
    if (existing) return existing;
    const created = { id: nextId("exercise"), name: name.trim(), coachId: me().id, video_url: null };
    data.exercises.push(created);
    return created;
  }
  const usage = (id: string) => ({
    templates: data.plans.filter((plan) => plan.coachId === me().id && usesExercise(plan.versions[0].plan, id)).length,
    assignments: data.assignments.filter(
      (item) => item.coachId === me().id && item.status === "active" && usesExercise(item.plan, id, true),
    ).length,
  });

  /** Anyone with a link, including one still waiting to be accepted, has a profile with that coach. */
  function profileLink(athleteId: string): DemoLink {
    const user = me();
    const link = data.links.find(
      (item) => item.athleteId === athleteId && (item.coachId === user.id || item.athleteId === user.id),
    );
    if (!link) throw new ForgeApiError("Athlete not linked or access denied.", 400);
    return link;
  }
  const profiles = createDemoProfiles({ data, now, actorId: () => me().id });
  function coachFor(inviteCode: string): DemoUser {
    const code = inviteCode.trim().toLowerCase();
    const coach = data.users.find((user) => user.inviteCode?.toLowerCase() === code);
    if (!coach) throw new ForgeApiError(normalizeLinkError("Invalid invite code"), 400);
    return coach;
  }

  return {
    me: () =>
      reply(() => {
        const { id, email, fullName, role, inviteCode } = me();
        return { id, email, fullName, role, inviteCode };
      }),
    updateFullName: (fullName) =>
      reply(() => {
        if (!fullName.trim()) throw new ForgeApiError("Name is required", 400);
        me().fullName = fullName.trim();
      }),
    selectRole: (role) =>
      reply(() => {
        me().role = role;
      }),
    updateLink: (relationshipId, action) =>
      reply(() => {
        const user = me();
        const link = data.links.find(
          (item) => item.id === relationshipId && (item.coachId === user.id || item.athleteId === user.id),
        );
        if (!link) throw notFound("Link");
        if (action === "accept") {
          link.status = "active";
          link.linkedAt = now();
          return;
        }
        data.links.splice(data.links.indexOf(link), 1);
        const assignment = activeAssignment(link.athleteId);
        if (assignment) Object.assign(assignment, { status: "unassigned", unassignedAt: now() });
      }),
    exerciseVideos: (ids) =>
      reply(() =>
        Object.fromEntries(
          library()
            .filter((exercise) => ids.includes(exercise.id))
            .map((exercise) => [exercise.id, exercise.video_url ?? null]),
        ),
      ),

    profile: (athleteId) => reply(() => profiles.snapshot(profileLink(athleteId))),
    saveProfile: (athleteId, answers) =>
      reply(() => {
        const link = profileLink(athleteId);
        profiles.save(link, answers);
        return profiles.snapshot(link);
      }),
    profileHistory: (athleteId, before) => reply(() => profiles.history(profileLink(athleteId), before)),

    athlete: {
      home: () =>
        reply(() => {
          const user = me();
          const link = myLink();
          const summaries = groupMaxesByExercise(maxesFor(user.id));
          return {
            link: link
              ? {
                  relationshipId: link.id,
                  status: link.status,
                  coachId: link.coachId,
                  coachName: userById(link.coachId)?.fullName ?? "Your coach",
                  requestedAt: link.requestedAt,
                  linkedAt: link.linkedAt,
                }
              : null,
            assignment: activeAssignment(user.id) ?? null,
            maxesByExerciseId: Object.fromEntries(
              summaries.flatMap((summary) =>
                summary.currentValue === null
                  ? []
                  : [[summary.exerciseId, { value: summary.currentValue, unit: summary.currentUnit }]],
              ),
            ),
          };
        }),
      history: () =>
        reply(() => data.assignments.filter((item) => item.athleteId === me().id && item.status !== "active")),
      inviteFields: (inviteCode) => reply(() => profiles.fields(coachFor(inviteCode).id)),
      requestLink: (inviteCode, answers) =>
        reply(() => {
          const coach = coachFor(inviteCode);
          if (myLink()) throw new ForgeApiError(normalizeLinkError("Already linked to a coach"), 400);
          const link: DemoLink = {
            id: nextId("link"),
            coachId: coach.id,
            athleteId: me().id,
            status: "pending",
            requestedAt: now(),
            linkedAt: null,
          };
          // Invalid answers stop the link too, as they share a transaction on the server.
          profiles.save(link, answers);
          data.links.push(link);
        }),
      saveSet: (assignmentId, input) =>
        reply(() => {
          const assignment = activeAssignment(me().id);
          if (assignment?.id !== assignmentId) throw notFound("Plan");
          assignment.plan = applySetActuals(
            assignment.plan,
            input.weekPos,
            input.dayPos,
            input.exercisePos,
            input.setPos,
            input.actual,
          );
        }),
      completeDay: (assignmentId, { weekPos, dayPos }) =>
        reply(() => {
          const assignment = activeAssignment(me().id);
          if (assignment?.id !== assignmentId) throw notFound("Plan");
          assignment.plan = completeDayInPlan(assignment.plan, weekPos, dayPos).plan;
          const allDaysDone = areAllDaysComplete(assignment.plan);
          if (allDaysDone) Object.assign(assignment, { status: "completed", completedAt: now() });
          return {
            plan: assignment.plan,
            allDaysDone,
            nextDayPos: findNextDayAfter(assignment.plan, weekPos, dayPos)?.dayPos ?? null,
          };
        }),
      maxes: () => reply(() => maxesFor(me().id)),
      saveMax: (input) => reply(() => saveMax(me().id, input, "athlete_entered")),
      searchExercises: (query) => reply(() => search(query)),
      confirmExercise: ({ exerciseId }) =>
        reply(() => {
          const { id, name } = exerciseById(exerciseId);
          return { id, name };
        }),
    },

    coach: {
      athletes: ({ q, page, limit } = {}) =>
        reply(() => {
          const rows = data.links
            .filter((link) => link.coachId === me().id && link.status === "active")
            .flatMap((link) => {
              const athlete = userById(link.athleteId);
              if (!athlete || !(matches(athlete.fullName, q) || matches(athlete.email, q))) return [];
              const current = activeAssignment(athlete.id);
              return {
                id: athlete.id,
                name: athlete.fullName,
                email: athlete.email,
                currentPlanId: current?.id ?? null,
                currentPlanName: current?.plan.name ?? null,
                completionPercent: current ? computePlanCompletionPercent(current.plan) : null,
                joinedAt: link.linkedAt ?? link.requestedAt,
              };
            });
          return paginate(rows, page, limit);
        }),
      roster: ({ q, page, limit, filters = [], incomplete = false } = {}) =>
        reply(() => {
          const matching = profiles.filter(me().id, filters);
          const rows = data.links
            .filter((link) => link.coachId === me().id && link.status === "active")
            .flatMap((link) => {
              const athlete = userById(link.athleteId);
              const missing = profiles.snapshot(link).missing.map((field) => field.id);
              if (!athlete || !matches(athlete.fullName, q) || !matching(link)) return [];
              if (incomplete && missing.length === 0) return [];
              const current = activeAssignment(athlete.id);
              return {
                id: athlete.id,
                relationship_id: link.id,
                name: athlete.fullName,
                status: link.status,
                linked_at: link.linkedAt,
                requested_at: link.requestedAt,
                missing,
                metadata: null,
                email: athlete.email,
                completionPercent: current ? computePlanCompletionPercent(current.plan) : null,
                currentPlanId: current?.id ?? null,
                currentPlanName: current?.plan.name ?? null,
              };
            })
            .sort((a, b) => a.name.localeCompare(b.name));
          return paginate(rows, page, limit);
        }),
      profileFields: () => reply(() => profiles.fields(me().id, true)),
      saveProfileField: (input) =>
        reply(() => {
          const field = profiles.saveField(me().id, input);
          const missingAthleteCount = data.links.filter(
            (link) =>
              link.coachId === me().id &&
              link.status === "active" &&
              profiles.snapshot(link).missing.some((missing) => missing.id === field.id),
          ).length;
          return { field, missingAthleteCount };
        }),
      athlete: (athleteId) =>
        reply(() => {
          const link = linkToAthlete(athleteId);
          const athlete = userById(athleteId)!;
          const activePlan = activeAssignment(athleteId) ?? null;
          return {
            relationship: {
              relationshipId: link.id,
              status: link.status,
              athleteId,
              athleteName: athlete.fullName,
              athleteEmail: athlete.email,
              linkedAt: link.linkedAt,
              currentPlanId: activePlan?.id ?? null,
              currentPlanName: activePlan?.plan.name ?? null,
            },
            activePlan,
            previousPlans: data.assignments.filter(
              (item) => item.athleteId === athleteId && item.coachId === me().id && item.status !== "active",
            ),
          };
        }),
      invites: () =>
        reply(() =>
          data.links
            .filter((link) => link.coachId === me().id && link.status === "pending")
            .map((link) => ({
              relationshipId: link.id,
              athleteId: link.athleteId,
              athleteName: userById(link.athleteId)?.fullName ?? "Athlete",
              athleteEmail: userById(link.athleteId)?.email ?? "",
              requestedAt: link.requestedAt,
            })),
        ),
      athleteMaxes: (athleteId) =>
        reply(() => {
          linkToAthlete(athleteId);
          return maxesFor(athleteId);
        }),
      saveAthleteMax: (athleteId, input) =>
        reply(() => {
          linkToAthlete(athleteId);
          saveMax(athleteId, input, "coach_entered");
        }),
      saveAssignment: (assignmentId, plan) =>
        reply(() => {
          const assignment = data.assignments.find(
            (item) => item.id === assignmentId && item.coachId === me().id && item.status === "active",
          );
          if (!assignment) throw notFound("Plan");
          assignment.plan = structuredClone(plan);
        }),

      plans: ({ q, page, limit } = {}) =>
        reply(() =>
          paginate(
            data.plans
              .filter((plan) => plan.coachId === me().id && matches(plan.versions[0].plan.name, q))
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
              .map((plan) => ({
                id: plan.id,
                title: plan.versions[0].plan.name,
                weekCount: plan.versions[0].plan.weeks.length,
                createdAt: plan.createdAt,
              })),
            page,
            limit,
          ),
        ),
      plan: (planId) =>
        reply(() => {
          const plan = planById(planId);
          return { id: plan.id, createdAt: plan.createdAt, plan: plan.versions[0].plan };
        }),
      planVersions: (planId) =>
        reply(() =>
          planById(planId).versions.map((version, index) => ({
            id: version.id,
            changeSummary: version.changeSummary,
            createdAt: version.createdAt,
            createdBy: me().id,
            isActive: index === 0,
          })),
        ),
      createPlan: ({ plan, title }) =>
        reply(() => {
          const id = nextId("plan");
          data.plans.push({
            id,
            coachId: me().id,
            createdAt: now(),
            versions: [
              { id: nextId("version"), plan: store(plan, title), createdAt: now(), changeSummary: null },
            ],
          });
          return { planId: id };
        }),
      savePlan: (planId, { plan, title }) =>
        reply(() => {
          planById(planId).versions.unshift({
            id: nextId("version"),
            plan: store(plan, title),
            createdAt: now(),
            changeSummary: null,
          });
        }),
      assignPlan: (planId, athleteIds) =>
        reply(() => {
          const [version] = planById(planId).versions;
          for (const athleteId of athleteIds) {
            linkToAthlete(athleteId);
            const current = activeAssignment(athleteId);
            if (current) Object.assign(current, { status: "unassigned", unassignedAt: now() });
            data.assignments.unshift({
              id: nextId("assign"),
              athleteId,
              coachId: me().id,
              status: "active",
              assignedAt: now(),
              completedAt: null,
              unassignedAt: null,
              planVersionId: version.id,
              plan: structuredClone(version.plan),
            });
          }
        }),
      planDeleteInfo: (planId) =>
        reply(() => {
          const plan = planById(planId);
          return { planTitle: plan.versions[0].plan.name, activeAssignmentCount: activeCopies(plan).length };
        }),
      deletePlan: (planId) =>
        reply(() => {
          const plan = planById(planId);
          for (const item of activeCopies(plan)) Object.assign(item, { status: "unassigned", unassignedAt: now() });
          data.plans.splice(data.plans.indexOf(plan), 1);
        }),

      exercises: ({ q, page = 1 } = {}) =>
        reply(() => {
          const found = library().filter((exercise) => matches(exercise.name, q));
          const start = (page - 1) * EXERCISES_PER_PAGE;
          return {
            exercises: found
              .slice(start, start + EXERCISES_PER_PAGE)
              .map(({ id, name, video_url }) => ({ id, name, video_url })),
            hasMore: start + EXERCISES_PER_PAGE < found.length,
          };
        }),
      exerciseUsage: (exerciseId) => reply(() => usage(exerciseId)),
      manageExercise: (exerciseId, input) =>
        reply(() => {
          const exercise = exerciseById(exerciseId);
          const templates = data.plans.filter((plan) => plan.coachId === me().id).map((plan) => plan.versions[0].plan);
          const assigned = data.assignments
            .filter((item) => item.coachId === me().id && item.status === "active")
            .map((item) => item.plan);
          if (input.name) {
            const name = input.name.trim();
            if (library().some((other) => other.id !== exerciseId && other.name.toLowerCase() === name.toLowerCase())) {
              throw new ForgeApiError("An exercise with that name already exists.", 409);
            }
            exercise.name = name;
            for (const plan of [...templates, ...assigned]) relabel(plan, exerciseId, exercise);
          }
          if (input.archive) {
            const { templates: inTemplates, assignments } = usage(exerciseId);
            const replacement = input.replacementId ? exerciseById(input.replacementId) : null;
            if (inTemplates + assignments > 0 && !replacement) {
              throw new ForgeApiError("Choose a replacement exercise.", 400);
            }
            if (replacement) for (const plan of [...templates, ...assigned]) relabel(plan, exerciseId, replacement);
            data.exercises.splice(data.exercises.indexOf(exercise), 1);
          }
        }),
      setExerciseVideo: (exerciseId, videoUrl) =>
        reply(() => {
          const parsed = exerciseVideoInput.safeParse({ videoUrl });
          if (!parsed.success) throw new ForgeApiError("Enter a valid http or https video URL.", 400);
          const exercise = exerciseById(exerciseId);
          exercise.video_url = parsed.data.videoUrl || null;
          return exercise.video_url;
        }),
      searchExercises: (query) => reply(() => search(query)),
      confirmExercise: ({ exerciseId, name }) =>
        reply(() => {
          if (!exerciseId && !name?.trim()) throw notFound("Exercise");
          const exercise = exerciseId ? exerciseById(exerciseId) : confirmByName(name!);
          return { id: exercise.id, name: exercise.name };
        }),
    },
  };
}
