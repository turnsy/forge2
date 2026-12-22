import { MENTION_LIST_LIMIT } from "@forge/core/lists/types";
import { useQuery } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import { ArrowUp, AtSign, ClipboardList, Paperclip, Square, User, X } from "lucide-react-native";
import { useRef, useState, type ComponentRef } from "react";
import { Pressable, TextInput, View } from "react-native";
import { IconButton, ListGroup, ListRow, Text } from "@/components/ui";
import { useApi } from "@/lib/services/context";
import { useDebounced } from "@/lib/use-debounced";
import { makeStyles, useTheme } from "@/theme/theme";
import { NO_FOCUS_RING, fonts, radius, space } from "@/theme/tokens";
import { insertMention, keepMentioned, mentionQuery } from "./mentions";
import type { Attachment, Mention } from "./types";

/** Message box with files and @ mentions of athletes and plans. */
export function Composer({
  running,
  onSend,
  onStop,
}: {
  running: boolean;
  onSend: (message: { text: string; mentions: Mention[]; attachments: Attachment[] }) => void;
  onStop: () => void;
}) {
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState("");
  const [mentions, setMentions] = useState<Mention[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const query = mentionQuery(text);
  const canSend = !running && (text.trim() !== "" || attachments.length > 0);

  function send() {
    if (!canSend) return;
    onSend({ text: text.trim(), mentions: keepMentioned(text, mentions), attachments });
    setText("");
    setMentions([]);
    setAttachments([]);
  }

  async function attach() {
    const result = await DocumentPicker.getDocumentAsync({ multiple: true, copyToCacheDirectory: true });
    if (result.canceled) return;
    setAttachments((current) => [
      ...current,
      ...result.assets.map(({ uri, name, mimeType }) => ({ id: crypto.randomUUID(), uri, name, mimeType })),
    ]);
  }

  function mention(chosen: Mention) {
    setText(insertMention(text, chosen));
    setMentions([...mentions, chosen]);
    input.current?.focus();
  }

  return (
    <View style={styles.wrap}>
      {query !== null ? <MentionSuggestions query={query} onPick={mention} /> : null}
      <View style={styles.box}>
        {attachments.length > 0 ? (
          <View style={styles.files}>
            {attachments.map((file) => (
              <Pressable
                key={file.id}
                role="button"
                accessibilityLabel={`Remove ${file.name}`}
                onPress={() => setAttachments(attachments.filter((other) => other.id !== file.id))}
                style={styles.file}
              >
                <Text variant="caption" numberOfLines={1} style={styles.fileName}>
                  {file.name}
                </Text>
                <X size={14} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        ) : null}
        <TextInput
          ref={input}
          accessibilityLabel="Message"
          multiline
          placeholder="Ask for a plan, or a change to one"
          placeholderTextColor={colors.faint}
          selectionColor={colors.accent}
          keyboardAppearance={scheme}
          value={text}
          onChangeText={setText}
          style={styles.input}
        />
        <View style={styles.toolbar}>
          <IconButton icon={Paperclip} label="Attach files" tone="muted" onPress={() => void attach()} />
          <IconButton
            icon={AtSign}
            label="Mention an athlete or plan"
            tone="muted"
            onPress={() => {
              setText(text === "" || /\s$/.test(text) ? `${text}@` : `${text} @`);
              input.current?.focus();
            }}
          />
          <View style={styles.spacer} />
          <Pressable
            role="button"
            accessibilityLabel={running ? "Stop" : "Send"}
            disabled={!running && !canSend}
            onPress={running ? onStop : send}
            style={({ pressed }) => [styles.send, !running && !canSend && styles.sendIdle, pressed && styles.pressed]}
          >
            {running ? (
              <Square size={14} fill={colors.onAccent} color={colors.onAccent} />
            ) : (
              <ArrowUp size={20} color={canSend ? colors.onAccent : colors.faint} />
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function MentionSuggestions({ query, onPick }: { query: string; onPick: (mention: Mention) => void }) {
  const api = useApi();
  const q = useDebounced(query.trim());
  const { data } = useQuery({
    queryKey: ["coach", "mentions", q],
    queryFn: async (): Promise<Mention[]> => {
      const params = { q, limit: MENTION_LIST_LIMIT };
      const [athletes, plans] = await Promise.all([api.coach.athletes(params), api.coach.plans(params)]);
      return [
        ...athletes.items.map(({ id, name }) => ({ kind: "athlete" as const, id, name })),
        ...plans.items.map(({ id, title }) => ({ kind: "plan" as const, id, name: title })),
      ];
    },
    placeholderData: (previous) => previous,
  });
  if (!data?.length) return null;
  return (
    <ListGroup>
      {data.slice(0, MENTION_LIST_LIMIT).map((mention) => (
        <ListRow
          key={`${mention.kind}-${mention.id}`}
          icon={mention.kind === "athlete" ? User : ClipboardList}
          title={mention.name}
          trailing={null}
          onPress={() => onPick(mention)}
        />
      ))}
    </ListGroup>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: { gap: space.sm },
  box: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  files: { flexDirection: "row", flexWrap: "wrap", gap: space.sm, paddingHorizontal: space.md, paddingTop: space.md },
  file: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs,
    maxWidth: "100%",
    minHeight: 32,
    paddingHorizontal: space.md,
    borderRadius: radius.full,
    backgroundColor: colors.raised,
  },
  fileName: { flexShrink: 1 },
  input: {
    minHeight: 48,
    maxHeight: 140,
    paddingHorizontal: space.lg,
    paddingTop: space.md + 2,
    paddingBottom: space.xs,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 22,
    textAlignVertical: "top",
    ...NO_FOCUS_RING,
  },
  toolbar: { flexDirection: "row", alignItems: "center", padding: space.xs + 2, paddingTop: 0 },
  spacer: { flex: 1 },
  send: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
    backgroundColor: colors.accent,
  },
  sendIdle: { backgroundColor: colors.raised },
  pressed: { opacity: 0.7 },
}));
