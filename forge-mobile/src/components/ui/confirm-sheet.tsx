import { Button } from "./button";
import { Message } from "./message";
import { Sheet } from "./sheet";
import { Text } from "./text";

export function ConfirmSheet({
  open,
  title,
  description,
  confirmLabel,
  destructive = false,
  pending = false,
  error,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  pending?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const close = () => {
    if (!pending) onClose();
  };
  return (
    <Sheet
      open={open}
      title={title}
      onClose={close}
      footer={
        <>
          <Button
            label={confirmLabel}
            variant={destructive ? "danger" : "primary"}
            loading={pending}
            onPress={onConfirm}
          />
          <Button label="Cancel" variant="secondary" disabled={pending} onPress={close} />
        </>
      }
    >
      <Text tone="muted">{description}</Text>
      <Message>{error}</Message>
    </Sheet>
  );
}
