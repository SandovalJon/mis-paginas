import fs from "node:fs";
import { execFileSync } from "node:child_process";
const catalog = JSON.parse(fs.readFileSync("catalog.json"));
const saved = fs.existsSync("revisions.json")
  ? JSON.parse(fs.readFileSync("revisions.json"))
  : {};
const result = {};
for (const { name, pushed_at, hidden } of catalog) {
  if (hidden || !/^[-a-z0-9_.]+$/i.test(name)) continue;
  const last = saved[name];
  if (
    last?.updated === pushed_at ||
    (name === "mis-paginas" && last && process.env.CI)
  ) {
    result[name] = last;
    continue;
  }
  try {
    const data = JSON.parse(
      execFileSync(
        "gh",
        [
          "api",
          "repos/SandovalJon/" + name + "/commits?per_page=20",
          "--jq",
          "map({sha,date:.commit.author.date})",
        ],
        { encoding: "utf8" },
      ),
    );
    result[name] = { updated: pushed_at, commits: data };
  } catch {
    if (last) result[name] = last;
  }
}
fs.writeFileSync("revisions.json", JSON.stringify(result, null, 2) + "\n");
