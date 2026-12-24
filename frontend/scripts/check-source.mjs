import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

async function checkDirectory(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await checkDirectory(path);
    else if (/\.(jsx?|mjs)$/.test(entry.name)) {
      const lines = (await readFile(path, "utf8")).split(/\r?\n/);
      lines.forEach((line, index) => {
        if (/^\s*debugger\s*;?\s*$/.test(line) || /console\.log\s*\(/.test(line)) {
          console.error(`${path}:${index + 1}: debug statement`);
          process.exitCode = 1;
        }
      });
      if (!entry.name.endsWith(".jsx")) {
        const result = spawnSync(process.execPath, ["--check", path], { stdio: "inherit" });
        if (result.status !== 0) process.exitCode = 1;
      }
    }
  }
}

await checkDirectory("src");
