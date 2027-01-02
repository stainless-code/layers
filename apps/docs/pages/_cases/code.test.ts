import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

import { SHARED, YOURS } from "./code";

const folder = join(import.meta.dirname, "shown");

test("every file that a shown one imports is shown too, or named as yours", () => {
  const known = new Set<string>([...Object.keys(SHARED), ...YOURS]);
  const callers = ["cancel-booking.ts", "export-invoices.ts", "delete-file.ts"];
  const faces = readdirSync(join(folder, "faces")).map(
    (name) => `faces/${name}`,
  );
  const shown = [...Object.keys(SHARED), ...callers, ...faces];
  const missing = shown.flatMap((file) =>
    [...readFileSync(join(folder, file), "utf8").matchAll(/from "(\.[^"]+)"/gu)]
      .map(([, path]) => `${basename(path!)}.ts`)
      .filter((name) => !known.has(name) && !callers.includes(name))
      .map((name) => `${file} needs ${name}`),
  );
  expect(missing).toEqual([]);
});
