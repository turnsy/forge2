import { MessageSquare, Pencil, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { ConfirmSheet, EmptyState, IconButton, ListGroup, ListRow, Sheet } from "@/components/ui";
import { EditFieldSheet } from "../account/edit-field-sheet";
import { useAssistant } from "./assistant-store";
import type { Conversation } from "./conversation";

export function HistorySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { history, conversation, open: openChat, rename, remove } = useAssistant();
  const [renaming, setRenaming] = useState<Conversation | null>(null);
  const [removing, setRemoving] = useState<Conversation | null>(null);
  return (
    <Sheet open={open} title="Chats" onClose={onClose}>
      {history.length === 0 ? (
        <EmptyState icon={MessageSquare} title="No chats yet" description="Your conversations will appear here." />
      ) : (
        <ListGroup>
          {history.map((chat) => (
            <ListRow
              key={chat.id}
              title={chat.title ?? "New chat"}
              subtitle={chat.id === conversation.id ? "Open now" : undefined}
              onPress={() => {
                openChat(chat.id);
                onClose();
              }}
              actions={
                <>
                  <IconButton icon={Pencil} label={`Rename ${chat.title}`} tone="muted" onPress={() => setRenaming(chat)} />
                  <IconButton icon={Trash2} label={`Delete ${chat.title}`} tone="muted" onPress={() => setRemoving(chat)} />
                </>
              }
            />
          ))}
        </ListGroup>
      )}
      <EditFieldSheet
        open={renaming !== null}
        title="Rename chat"
        label="Name"
        initialValue={renaming?.title ?? ""}
        onSave={async (title) => rename(renaming!.id, title)}
        onClose={() => setRenaming(null)}
      />
      <ConfirmSheet
        destructive
        open={removing !== null}
        title="Delete this chat?"
        description="Plans you saved from it will be kept."
        confirmLabel="Delete chat"
        onConfirm={() => {
          remove(removing!.id);
          setRemoving(null);
        }}
        onClose={() => setRemoving(null)}
      />
    </Sheet>
  );
}
