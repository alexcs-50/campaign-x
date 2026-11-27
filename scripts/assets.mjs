import ts from "typescript";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";

// Compile the same modules used by Vitest for native ES-module Web Workers.
await mkdir("public/engine", { recursive: true });
for (const name of await readdir("lib")) {
  if (!name.endsWith(".ts")) continue;
  const source = await readFile("lib/" + name, "utf8");
  const { outputText } = ts.transpileModule(source, {
    fileName: name,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      rewriteRelativeImportExtensions: true,
    },
  });
  await writeFile("public/engine/" + name.replace(/\.ts$/, ".js"), outputText);
}
