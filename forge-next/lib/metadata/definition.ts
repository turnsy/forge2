import Ajv from "ajv";
import { checkDefinition, type Definition } from "@forge/core/metadata/domain";
import schema from "@/schemas/athlete-metadata.schema.json";
const validate = new Ajv().compile<Definition>(schema);
export function validateDefinition(input: unknown): Definition {
  if (!validate(input))
    throw new Error(
      "Invalid field definition: " + new Ajv().errorsText(validate.errors),
    );
  return checkDefinition(input);
}
