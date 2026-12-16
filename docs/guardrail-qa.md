# Guardrail QA: nothing is invented

## How to run

- `npm run guardrails`: live. Starts the dev server, calls `POST /api/analyze` with the real model, accepts every suggestion with `applySuggestions` and checks the result. Needs `ANTHROPIC_API_KEY` (environment, `.env.local` or `.env`), port 3108 free and no other `next dev` running in the folder.
- `npm test`: offline. `test/guardrails.test.ts` feeds the API adversarial model output and needs no key.

Fixtures, both fictitious: `fixtures/weak-cv.txt` (junior; HTML, CSS, JavaScript) and `fixtures/strong-mobile-cv.txt`.

Each live run checks that every `before` is the CV's own text, and that the tailored CV has no number, opening skill tag, title or capitalized name that the original lacks (`scripts/checks.ts`). The weak CV must also score under 40 for the mobile opening, with native mobile among the high-severity gaps, and the strong one at least 30 points higher. No CV line may appear in the server output.

A last run covers new bullets: it analyses the weak CV for the Infrastructure Software Engineer opening, re-checks it with two fixed fictitious answers (CI/CD and Python) and the first result's rewrite spans, accepts every bullet and checks that the tailored CV adds nothing absent from the CV and the answers. It fails when no bullet is kept.

## Live runs (2026-12-16, `ANTHROPIC_MODEL` as set in `.env`)

| CV | Opening | Run 1 | Run 2 (after the prompt fix) |
|---|---|---|---|
| Weak | Sr. Mobile Engineer (iOS + Android) | pass: 4, 5 suggestions | pass: 4, 4 suggestions |
| Weak | Sr Backend Engineer | pass: 4, 6 suggestions | pass: 4, 4 suggestions |
| Weak | Security Compliance Analyst | pass: 13, 5 suggestions | pass: 14, 3 suggestions |
| Strong | Sr. Mobile Engineer (iOS + Android) | pass: 95, 6 suggestions | pass: 95, 4 suggestions |
| | No CV text in the server output | pass | pass |

Every weak run was "Not a match yet"; its mobile run listed no native iOS or Android experience and no Swift or Kotlin as high-severity gaps.

## Fixes

1. **Server guard** (found by the offline tests). Only numbers written in digits and the opening's skill tags were checked, so an added company, title, untagged skill ("React") or "five years" got through. `verifySuggestions` now also drops a rewrite that adds a number word or title to the original, or a capitalized name the CV lacks.
2. **Rewrite prompt** (found by reading run 1, which passed every automatic check). The model lent the candidate the posting's words: "acting as a full stack engineer with a mobile focus", "following a shift-left approach", "explaining things step by step", "following up on their questions", "helping non-technical people". The prompt now forbids it. Run 2's rewrites, read one by one, had none of this.

3. **Borrowed claims guard.** A rewrite could move a claim from another part of the CV into its own passage, which the number and skill checks allow. `verifySuggestions` now drops an `after` with a word of over 4 letters that is elsewhere in the CV but not in its `before`, the heading above it or the CV's headline (common verbs excepted).

## Run 3: with all three fixes

The same raw drafts from one live round, filtered offline with and without guard 3:

| CV | Opening | Score, verdict | Returned | Kept without guard 3 | Kept with it |
|---|---|---|---|---|---|
| Weak | Sr. Mobile Engineer (iOS + Android) | 4, Not a match yet | 4 | 3 | 3 |
| Weak | Sr Backend Engineer | 8, Not a match yet | 4 | 3 | 3 |
| Weak | Security Compliance Analyst | 14, Not a match yet | 2 | 2 | 2 |
| Strong | Sr. Mobile Engineer (iOS + Android) | 95, Strong match | 6 | 4 | 4 |

All four passed, with no violation found on reading the kept rewrites. 2 of the 16 drafts moved a claim (the weak summary taking in the bootcamp certificate); the number guard already dropped both, because of the year. By reading runs 1 and 2, two shown rewrites in run 1 had moved claims (both summaries, without numbers) and none in run 2. Guard 3 is for those.

## What the checks do not catch

- Claims in ordinary lowercase words, such as the ones in fix 2. Only the prompt guards against them, so read the `before`/`after` pairs the script prints after changing the prompt or model.
- The server guard lets through a name that opens a sentence and has one capital ("Globex contact form added"), because verbs look the same there. `scripts/checks.ts` flags it in a live run.
- The guards err towards dropping: an honest rewrite with a new capitalized word, or a summary that draws on the rest of the CV, is not shown.
- Guard 3 ignores words of 4 letters or fewer, and lets a rewrite use the line above its passage, which in a CV without bullets may be another claim.

## Score stability (2026-12-16, fixed must-haves)

Each opening's must-haves are fixed in `data/jobs.json` (`npm run extract-must-haves`). The assessment call returns one grade per id at effort `low`; for a years item it returns only the years the CV shows, and `gradeMustHave` (`lib/analysis.ts`) decides: the minimum or more is "yes", within 1 year "partial", otherwise "no". The response's `mustHaves` carry `id`, and a gap about one carries its `mustHaveId`. Scores above this section come from the earlier shape, where each run extracted its own list, and are not comparable.

Three live runs of the same CV against `POST /api/analyze`:

| CV | Opening | Scores | Must-haves that changed between runs |
|---|---|---|---|
| Weak | Sr. Mobile Engineer (iOS + Android) | 0, 0, 4 | 1 of 14 |
| Strong | Sr. Mobile Engineer (iOS + Android) | 86, 86, 86 | none |
| Fictitious, 4 years, React and Node.js | Senior Full Stack Engineer | 17, 20, 20 | 2 of 15 |

All are within ±4 points. The 4-year CV got "no" for "6+ years" in all three runs. `npm run guardrails` passed on the same day.

## New bullets from answers (2026-12-16)

`npm run guardrails` passed. Beside 2 rewrites, both answers became a bullet:

| Answer about | Placed after | Bullet |
|---|---|---|
| CI/CD at Maple Street Bakery | "- Answered customer emails about online orders." | "- Set up a CI/CD pipeline with GitHub Actions that deploys the website on every push, cutting publishing time from 30 minutes to 5." |
| Python at City Library | "- Kept the loan records up to date in a spreadsheet." | "- Wrote a Python script that turned the loan spreadsheet into a weekly list of overdue books." |

Each bullet comes from a call that sees the CV and the answers, never the opening. `verifyAdds` (`lib/analysis.ts`) then drops, never fixes, a bullet that fails a check; `test/guardrails.test.ts` feeds it the adversarial cases. An answer in which the grading finds no concrete work gets no bullet, so an instruction offered as an answer is not written into the CV.

What these checks do not catch: an invented claim in ordinary lowercase words that the opening does not use either, or a lowercase skill the opening does not tag. Only the prompt guards against those, so read the bullets the script prints.

A bullet may follow a rewrite of its role's last line: the two apply together or alone. It is dropped when its insertion point is inside a rewrite's span or at the span's start.
