import fs from "node:fs/promises";
import openapiTS, { astToString } from "openapi-typescript";
import ts from "typescript";
const ast = await openapiTS(new URL("../../backend/api/openapi.json", import.meta.url), {
  transform(schema) { if (schema.format === "binary") return ts.factory.createTypeReferenceNode("Blob"); }
});
await fs.writeFile(new URL("../src/api/schema.d.ts", import.meta.url), astToString(ast));
