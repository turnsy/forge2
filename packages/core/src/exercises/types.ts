export type LibraryExercise = {
  id: string;
  name: string;
  video_url?: string | null;
};

export type ExerciseUsage = { templates: number; assignments: number };

export type ExerciseSearchOption = { id: string; name: string };

export type ExerciseManagementInput = {
  name?: string;
  archive?: boolean;
  replacementId?: string;
};
