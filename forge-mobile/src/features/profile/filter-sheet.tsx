import type { Field, Value } from "@forge/core/metadata/domain";
import type { MetadataFilter } from "@forge/core/metadata/filters";
import { useState } from "react";
import { View } from "react-native";
import { Button, DateField, ListGroup, ListRow, NumberField, OptionPills, Sheet, TextField } from "@/components/ui";
import { makeStyles } from "@/theme/theme";
import { space } from "@/theme/tokens";
import { TYPE_LABELS } from "./definition";
import { buildFilter, needsUpper, needsValue, operationLabel, operationsFor, type FilterOperation } from "./roster-filters";
import { YES_NO } from "./values";

/** Narrows the roster by one profile field at a time. */
export function FilterSheet({
  open,
  fields,
  onAdd,
  onClose,
}: {
  open: boolean;
  fields: Field[];
  onAdd: (filter: MetadataFilter) => void;
  onClose: () => void;
}) {
  return (
    <Sheet open={open} title="Filter athletes" onClose={onClose}>
      {open ? (
        <FilterForm
          fields={fields}
          onAdd={(filter) => {
            onAdd(filter);
            onClose();
          }}
        />
      ) : null}
    </Sheet>
  );
}

export function FilterForm({ fields, onAdd }: { fields: Field[]; onAdd: (filter: MetadataFilter) => void }) {
  const [field, setField] = useState<Field | null>(null);
  if (!field) {
    return (
      <ListGroup>
        {fields.map((option) => (
          <ListRow key={option.id} title={option.label} value={TYPE_LABELS[option.type]} onPress={() => setField(option)} />
        ))}
      </ListGroup>
    );
  }
  return <Condition field={field} onAdd={onAdd} onBack={() => setField(null)} />;
}

function Condition({
  field,
  onAdd,
  onBack,
}: {
  field: Field;
  onAdd: (filter: MetadataFilter) => void;
  onBack: () => void;
}) {
  const operations = operationsFor(field);
  const [op, setOp] = useState<FilterOperation>(operations[0]);
  const [value, setValue] = useState<Value>(null);
  const [upper, setUpper] = useState<Value>(null);
  const filter = buildFilter(field, op, value, upper);
  return (
    <>
      <OptionPills
        required
        label={field.label}
        options={operations.map((operation) => ({ value: operation, label: operationLabel(field, operation) }))}
        value={[op]}
        onChange={([next]) => {
          setOp(next as FilterOperation);
          setValue(null);
          setUpper(null);
        }}
      />
      {needsValue(op) ? (
        <FilterValue key={op} field={field} op={op} value={value} upper={upper} onValue={setValue} onUpper={setUpper} />
      ) : null}
      <Button
        label="Add filter"
        disabled={!filter}
        onPress={() => {
          if (filter) onAdd(filter);
        }}
      />
      <Button label="Choose another field" variant="ghost" size="sm" onPress={onBack} />
    </>
  );
}

function FilterValue({
  field,
  op,
  value,
  upper,
  onValue,
  onUpper,
}: {
  field: Field;
  op: FilterOperation;
  value: Value;
  upper: Value;
  onValue: (value: Value) => void;
  onUpper: (value: Value) => void;
}) {
  const styles = useStyles();
  if (field.type === "text") {
    return (
      <TextField
        label="Text"
        autoCapitalize="none"
        value={typeof value === "string" ? value : ""}
        onChangeText={(text) => onValue(text || null)}
      />
    );
  }
  if (field.type === "boolean") {
    return (
      <OptionPills
        label="Answer"
        options={YES_NO}
        value={value === null ? [] : [String(value)]}
        onChange={([chosen]) => onValue(chosen === undefined ? null : chosen === "true")}
      />
    );
  }
  if (field.type === "single_select" || field.type === "multi_select") {
    return (
      <OptionPills
        multiple
        label="Options"
        options={field.options.map((option) => ({ value: option.id, label: option.label }))}
        value={Array.isArray(value) ? value : []}
        onChange={(chosen) => onValue(chosen.length > 0 ? chosen : null)}
      />
    );
  }
  const asNumber = field.type === "number" || op === "age_between";
  const input = (label: string, current: Value, onChange: (value: Value) => void) => (
    <View style={styles.column}>
      {asNumber ? (
        <NumberField
          label={label}
          negative={field.type === "number" && (field.min === undefined || field.min < 0)}
          value={typeof current === "number" ? current : null}
          onChange={onChange}
        />
      ) : (
        <DateField label={label} value={typeof current === "string" ? current : null} onChange={onChange} />
      )}
    </View>
  );
  const unit = field.unit ? ` (${field.unit})` : "";
  return (
    <View style={styles.columns}>
      {input(needsUpper(op) ? `From${unit}` : `${field.label}${unit}`, value, onValue)}
      {needsUpper(op) ? input(`To${unit}`, upper, onUpper) : null}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  columns: { flexDirection: "row", gap: space.md },
  column: { flex: 1, minWidth: 0 },
}));
