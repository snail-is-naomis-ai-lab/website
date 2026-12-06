import { cp } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const project = new URL("../", import.meta.url);

await build({
  absWorkingDir: fileURLToPath(project),
  entryPoints: {
    aquarium: "src/ocean/aquarium.js",
    people: "src/people/people.js",
    quiz: "src/quiz/quiz.js",
  },
  outdir: "dist/assets/scripts",
  bundle: true,
  format: "iife",
  minify: true,
  legalComments: "eof",
});

await cp(new URL("src/site/", project), new URL("dist/", project), { recursive: true });
