import { mkdir, writeFile } from "node:fs/promises";

await import("./index.ts");

await mkdir(new URL("../dist/", import.meta.url), { recursive: true });
await writeFile(
  new URL("../dist/.build-stamp", import.meta.url),
  `${new Date().toISOString()}\n`,
);
