import { errorMessage } from "@forge/core/api/errors";
import { exerciseVideoInput } from "@forge/core/exercises/video-url";
import type { ExerciseSearchOption } from "@forge/core/exercises/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button, Message, Sheet, Text, TextField } from "@/components/ui";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";

export type VideoTarget = ExerciseSearchOption & { videoUrl: string | null };

export function VideoSheet({ target, onClose }: { target: VideoTarget | null; onClose: () => void }) {
  return (
    <Sheet open={target !== null} title="Exercise video" onClose={onClose}>
      {target ? <VideoForm target={target} onSaved={onClose} /> : null}
    </Sheet>
  );
}

function VideoForm({ target, onSaved }: { target: VideoTarget; onSaved: () => void }) {
  const api = useApi();
  const queryClient = useQueryClient();
  const [url, setUrl] = useState(target.videoUrl ?? "");
  const save = useMutation({
    mutationFn: (videoUrl: string) => {
      const parsed = exerciseVideoInput.safeParse({ videoUrl });
      if (!parsed.success) throw new Error("Enter a valid http or https video URL.");
      return api.coach.setExerciseVideo(target.id, parsed.data.videoUrl);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.allExercises }),
        queryClient.invalidateQueries({ queryKey: queryKeys.allExerciseVideos }),
      ]);
      onSaved();
    },
  });
  return (
    <>
      <Text tone="muted">
        This link is saved to your library and shows everywhere {target.name} appears.
      </Text>
      <TextField
        label="Video URL"
        placeholder="https://"
        keyboardType="url"
        autoCapitalize="none"
        autoCorrect={false}
        value={url}
        onChangeText={setUrl}
      />
      <Message>{save.error ? errorMessage(save.error) : null}</Message>
      <Button
        label="Save video"
        disabled={!url.trim() || save.isPending}
        loading={save.isPending && save.variables !== ""}
        onPress={() => save.mutate(url)}
      />
      {target.videoUrl ? (
        <Button
          label="Remove video"
          variant="danger"
          disabled={save.isPending}
          loading={save.isPending && save.variables === ""}
          onPress={() => save.mutate("")}
        />
      ) : null}
    </>
  );
}
