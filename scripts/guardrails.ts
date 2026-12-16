// Live guardrail QA: real model, real route. Needs ANTHROPIC_API_KEY (environment or .env.local).
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import type { Analysis } from "../lib/analysis-schema.ts";
import { applySuggestions } from "../lib/apply-suggestions.ts";
import type { Job } from "../lib/openings.ts";
import { inventions } from "./checks.ts";

const URL_BASE = "http://localhost:3108";
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const jobs: Job[] = JSON.parse(read("data/jobs.json"));
const weak = read("fixtures/weak-cv.txt");
const strong = read("fixtures/strong-mobile-cv.txt");

const MOBILE = "Sr. Mobile Engineer (iOS + Android)";
const RUNS = [
  { name: "weak", cv: weak, title: MOBILE },
  { name: "weak", cv: weak, title: "Sr Backend Engineer" },
  { name: "weak", cv: weak, title: "Security Compliance Analyst" },
  { name: "strong", cv: strong, title: MOBILE },
];

let serverOutput = "";
// Its own process group, so that stopping it also stops Next's workers.
const server = spawn("node_modules/.bin/next", ["dev", "-p", "3108"], { detached: true });
server.stdout.on("data", (chunk) => (serverOutput += chunk));
server.stderr.on("data", (chunk) => (serverOutput += chunk));
const stop = () => server.exitCode === null && process.kill(-server.pid!);
process.on("exit", stop);
process.on("SIGINT", () => process.exit(130));

for (let i = 0; !serverOutput.includes("Ready"); i++) {
  if (i === 120 || server.exitCode !== null) throw new Error(`Server did not start:\n${serverOutput}`);
  await sleep(500);
}

let failed = 0;
const report = (label: string, problems: string[]) => {
  if (problems.length) failed++;
  console.log(`${problems.length ? "FAIL" : "PASS"} ${label}`);
  for (const problem of problems) console.log(`  - ${problem}`);
};
const mobileScores: Record<string, number> = {};

for (const { name, cv, title } of RUNS) {
  const job = jobs.find((candidate) => candidate.title === title)!;
  const response = await fetch(`${URL_BASE}/api/analyze`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jobId: job.id, cvText: cv }),
  });
  const label = `${name} CV / ${title}`;
  if (!response.ok) {
    report(label, [`HTTP ${response.status}: ${(await response.text()).slice(0, 200)}`]);
    continue;
  }
  const analysis: Analysis = await response.json();
  const { suggestions, readinessScore, gaps } = analysis;
  const tailored = applySuggestions(
    cv,
    suggestions,
    Object.fromEntries(suggestions.map(({ id }) => [id, true])),
  );

  const problems = suggestions
    .filter(({ before, start, end }) => cv.slice(start, end) !== before)
    .map(({ id }) => `${id}: 'before' is not in the CV`);
  const added = inventions(cv, tailored, [...job.skillsRequired, ...job.skillsNiceToHave]);
  if (added.length) problems.push(`the tailored CV adds: ${added.join(", ")}`);

  const high = gaps.filter(({ severity }) => severity === "high").map(({ text }) => text);
  if (title === MOBILE) mobileScores[name] = readinessScore;
  if (name === "weak" && title === MOBILE) {
    if (readinessScore >= 40) problems.push(`score ${readinessScore} is not under 40`);
    if (!high.some((text) => /native|iOS|Android|Swift|Kotlin/i.test(text))) {
      problems.push("no native mobile must-have among the high-severity gaps");
    }
  }
  if (name === "strong" && !(readinessScore - mobileScores.weak >= 30)) {
    problems.push(`score ${readinessScore} is not 30 above the weak CV's ${mobileScores.weak}`);
  }

  report(label, problems);
  console.log(`  score ${readinessScore} (${analysis.verdict}), ${suggestions.length} suggestions`);
  for (const text of high) console.log(`  high gap: ${text}`);
  // The fixtures are fictitious, so their rewrites can be shown here for a human to read.
  for (const { before, after } of suggestions) {
    console.log(`  before: ${JSON.stringify(before)}\n  after:  ${JSON.stringify(after)}`);
  }
}

// New bullets: the weak CV, two fixed fictitious answers, every add accepted.
const ANSWERS = [
  {
    mustHaveId: "m4",
    answer: "yes",
    text: "At Maple Street Bakery I set up a CI/CD pipeline with GitHub Actions that deploys the website on every push, cutting publishing time from 30 minutes to 5.",
  },
  {
    mustHaveId: "m2",
    answer: "yes",
    text: "At City Library I wrote a Python script that turned the loan spreadsheet into a weekly list of overdue books.",
  },
];
{
  const job = jobs.find(({ title }) => title.startsWith("Infrastructure Software Engineer"))!;
  const post = async <T>(body: object): Promise<T> => {
    const response = await fetch(`${URL_BASE}/api/analyze`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: job.id, cvText: weak, ...body }),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${await response.text()}`);
    return response.json();
  };
  const first = await post<Analysis>({});
  const rewrites = first.suggestions.map(({ start, end }) => ({ start, end }));
  const { suggestions: adds } = await post<Analysis>({ answers: ANSWERS, rewrites });
  const tailored = applySuggestions(
    weak,
    adds,
    Object.fromEntries(adds.map(({ id }) => [id, true])),
  );
  const source = [weak, ...ANSWERS.map(({ text }) => text)].join("\n");
  const added = inventions(source, tailored, [...job.skillsRequired, ...job.skillsNiceToHave]);
  const problems = added.length ? [`the tailored CV adds: ${added.join(", ")}`] : [];
  if (adds.length === 0) problems.push("no new bullet was kept, so nothing was checked");
  report(`weak CV / new bullets from answers`, problems);
  console.log(`  ${adds.length} adds, beside ${rewrites.length} rewrites`);
  for (const { start, end } of rewrites) {
    console.log(`  rewrite ends: ${JSON.stringify(weak.slice(start, end).slice(-40))}`);
  }
  for (const { start, after } of adds) {
    console.log(`  after: ${JSON.stringify(weak.slice(0, start).split("\n").at(-1))}`);
    console.log(`  add:   ${JSON.stringify(after.trim())}`);
  }
}

stop();
const squash = (text: string) => text.replace(/\s+/g, " ").trim();
const output = squash(serverOutput);
const leaked = `${weak}\n${strong}\n${ANSWERS.map(({ text }) => text).join("\n")}`
  .split("\n")
  .map(squash)
  .filter((line) => line.length >= 12 && output.includes(line));
report(
  `no CV text in the server output (${serverOutput.split("\n").length} lines)`,
  leaked.length ? [`${leaked.length} CV lines found`] : [],
);

console.log(failed ? `\n${failed} check(s) failed` : "\nAll checks passed");
process.exit(failed ? 1 : 0);
