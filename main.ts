// HomeLedger submission runner.
// Copies the static site and its screenshots to the output directory, then
// creates dossier.json with the make.fun library supplied in vendor/.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const entryRoot = fileURLToPath(new URL(".", import.meta.url));
const outputRoot = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const screenshotSource = join(entryRoot, "screenshots");
const screenshotOutput = join(outputRoot, "screenshots");

mkdirSync(outputRoot, { recursive: true });
cpSync(join(entryRoot, "app"), join(outputRoot, "app"), { recursive: true });
mkdirSync(screenshotOutput, { recursive: true });

if (existsSync(screenshotSource)) {
  cpSync(screenshotSource, screenshotOutput, { recursive: true });
}

const dossier = buildDossier(outputRoot, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});

writeFileSync(join(outputRoot, "dossier.json"), dossier);
