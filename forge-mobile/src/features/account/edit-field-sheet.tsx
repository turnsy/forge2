import { errorMessage } from "@forge/core/api/errors";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Button, Message, Sheet, TextField, type TextFieldProps } from "@/components/ui";

/** Changes one text value. */
export function EditFieldSheet({
  open,
  title,
  label,
  initialValue,
  inputProps,
  onSave,
  onClose,
}: {
  open: boolean;
  title: string;
  label: string;
  initialValue: string;
  inputProps?: Partial<TextFieldProps>;
  onSave: (value: string) => Promise<unknown>;
  onClose: () => void;
}) {
  return (
    <Sheet open={open} title={title} onClose={onClose}>
      {open ? (
        <EditField label={label} initialValue={initialValue} inputProps={inputProps} onSave={onSave} onSaved={onClose} />
      ) : null}
    </Sheet>
  );
}

function EditField({
  label,
  initialValue,
  inputProps,
  onSave,
  onSaved,
}: {
  label: string;
  initialValue: string;
  inputProps?: Partial<TextFieldProps>;
  onSave: (value: string) => Promise<unknown>;
  onSaved: () => void;
}) {
  const [value, setValue] = useState(initialValue);
  const save = useMutation({ mutationFn: () => onSave(value.trim()), onSuccess: onSaved });
  const ready = value.trim() !== "" && value.trim() !== initialValue;
  return (
    <>
      <TextField
        autoFocus
        {...inputProps}
        label={label}
        value={value}
        onChangeText={setValue}
        onSubmitEditing={() => {
          if (ready) save.mutate();
        }}
      />
      <Message>{save.error ? errorMessage(save.error) : null}</Message>
      <Button label="Save" disabled={!ready} loading={save.isPending} onPress={() => save.mutate()} />
    </>
  );
}
