import type { AssignedPlan } from "../athlete/plan/types";
import type { CoachAthleteListItem } from "../athletes/types";
import type { UserRole } from "../auth/types";
import type {
  ExerciseManagementInput,
  ExerciseSearchOption,
  ExerciseUsage,
  LibraryExercise,
} from "../exercises/types";
import type {
  AthleteCoachLink,
  CoachAthleteRelationship,
  PendingInvite,
} from "../links/types";
import type { PaginatedResult } from "../lists/types";
import type {
  AnswerInput,
  Definition,
  Field,
  MetadataAthlete,
  ProfileHistory,
  Snapshot,
} from "../metadata/domain";
import type { MetadataFilter } from "../metadata/filters";
import type { MaxValue } from "../maxes/compute-weight";
import type { AthleteMaxEntry } from "../maxes/group-by-exercise";
import type { WeightUnit } from "../maxes/units";
import type {
  CoachPlanDeleteInfo,
  CoachPlanDetail,
  CoachPlanListItem,
  CoachPlanVersionListItem,
} from "../plans/types";
import type { ActualSet, WorkoutPlan } from "../plans/workout-plan";

/** Everything the signed-in user needs to boot the app. */
export type Me = {
  id: string;
  email: string | null;
  fullName: string | null;
  /** Null until an OAuth sign-up picks coach or athlete. */
  role: UserRole | null;
  inviteCode: string | null;
};

export type AthleteHome = {
  link: AthleteCoachLink | null;
  assignment: AssignedPlan | null;
  maxesByExerciseId: Record<string, MaxValue>;
};

export type CoachAthleteDetail = {
  relationship: CoachAthleteRelationship;
  activePlan: AssignedPlan | null;
  previousPlans: AssignedPlan[];
};

export type SaveSetInput = {
  weekPos: number;
  dayPos: number;
  exercisePos: number;
  setPos: number;
  actual: ActualSet | null;
  /** Guards against writing to a set that moved since the plan was loaded. */
  identity: { exerciseId: string; setId: string; catalogId: string | null };
};

export type CompleteDayResult = {
  plan: WorkoutPlan;
  allDaysDone: boolean;
  nextDayPos: number | null;
};

export type SaveMaxInput = {
  exerciseId: string;
  value: number;
  unit: WeightUnit;
};

export type SavePlanInput = { plan: WorkoutPlan; title: string };

export type ListParams = { q?: string; page?: number; limit?: number };

/** A new profile field, or a change to the version of one the coach last saw. */
export type SaveProfileFieldInput = {
  definition: Definition;
  id?: string;
  version?: number;
};

export type RosterParams = ListParams & {
  filters?: MetadataFilter[];
  /** Only athletes missing a required profile answer. */
  incomplete?: boolean;
};

export type LinkAction = "accept" | "reject" | "cancel" | "unlink";

/**
 * The server operations both apps rely on. `createForgeApi` implements it over
 * HTTP; the mobile app also has an in-memory version for demos and tests.
 */
export type ForgeApi = {
  me(): Promise<Me>;
  updateFullName(fullName: string): Promise<void>;
  selectRole(role: UserRole): Promise<void>;
  updateLink(relationshipId: string, action: LinkAction): Promise<void>;
  exerciseVideos(ids: string[]): Promise<Record<string, string | null>>;

  /** Answers to the coach's profile fields. Athletes can only read and change their own. */
  profile(athleteId: string): Promise<Snapshot>;
  saveProfile(athleteId: string, answers: AnswerInput[]): Promise<Snapshot>;
  /** Newest first. Pass the last event's id as `before` for the next page. */
  profileHistory(athleteId: string, before?: number): Promise<ProfileHistory>;

  athlete: {
    home(): Promise<AthleteHome>;
    history(): Promise<AssignedPlan[]>;
    /** The profile fields a coach asks about, before linking to them. */
    inviteFields(inviteCode: string): Promise<Field[]>;
    requestLink(inviteCode: string, answers: AnswerInput[]): Promise<void>;
    saveSet(assignmentId: string, input: SaveSetInput): Promise<void>;
    completeDay(
      assignmentId: string,
      day: { weekPos: number; dayPos: number },
    ): Promise<CompleteDayResult>;
    maxes(): Promise<AthleteMaxEntry[]>;
    saveMax(input: SaveMaxInput): Promise<void>;
    searchExercises(query: string): Promise<ExerciseSearchOption[]>;
    confirmExercise(input: { exerciseId: string }): Promise<ExerciseSearchOption>;
  };

  coach: {
    athletes(params?: ListParams): Promise<PaginatedResult<CoachAthleteListItem>>;
    /** Active athletes with their profile completion, filtered by their answers. */
    roster(params?: RosterParams): Promise<PaginatedResult<MetadataAthlete>>;
    athlete(athleteId: string): Promise<CoachAthleteDetail>;
    invites(): Promise<PendingInvite[]>;
    /** Includes archived fields. */
    profileFields(): Promise<Field[]>;
    saveProfileField(
      input: SaveProfileFieldInput,
    ): Promise<{ field: Field; missingAthleteCount: number }>;
    athleteMaxes(athleteId: string): Promise<AthleteMaxEntry[]>;
    saveAthleteMax(athleteId: string, input: SaveMaxInput): Promise<void>;
    saveAssignment(assignmentId: string, plan: WorkoutPlan): Promise<void>;

    plans(params?: ListParams): Promise<PaginatedResult<CoachPlanListItem>>;
    plan(planId: string): Promise<CoachPlanDetail>;
    planVersions(planId: string): Promise<CoachPlanVersionListItem[]>;
    createPlan(input: SavePlanInput): Promise<{ planId: string }>;
    savePlan(planId: string, input: SavePlanInput): Promise<void>;
    assignPlan(planId: string, athleteIds: string[]): Promise<void>;
    planDeleteInfo(planId: string): Promise<CoachPlanDeleteInfo>;
    deletePlan(planId: string): Promise<void>;

    exercises(params?: {
      q?: string;
      page?: number;
    }): Promise<{ exercises: LibraryExercise[]; hasMore: boolean }>;
    exerciseUsage(exerciseId: string): Promise<ExerciseUsage>;
    manageExercise(exerciseId: string, input: ExerciseManagementInput): Promise<void>;
    setExerciseVideo(exerciseId: string, videoUrl: string): Promise<string | null>;
    searchExercises(query: string): Promise<ExerciseSearchOption[]>;
    confirmExercise(input: {
      exerciseId?: string;
      name?: string;
    }): Promise<ExerciseSearchOption>;
  };
};
