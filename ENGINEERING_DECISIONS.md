# FileSure Resolve · Engineering Decision Log

[Original project context](ai-chats/02-codex-pasted-text.md) · [Planning discussion](ai-chats/01-filesure-search-strategy.md) · [Design brief](FileSure-Kiro-Brief.md) · [Implementation discussion](ai-chats/02-codex.md)

**How do you help someone find a company with a misspelt name without giving them confidence in the wrong registration?** Resolve uses two standards. A close spelling can put a company on the shortlist. Confirming a name against a Corporate Identity Number (CIN) requires a complete match to the current or former name on that registration.

The most useful failure was an invoice that returned no results even after the first build passed 2,606 checks. [Try the failing input in the fixed app](https://filesure-resolve.bronzebuckle32.chatgpt.site/?review&case=conflict).

## Starting brief and division of work

The first implementation request included [the original planning request and FileSure assignment](ai-chats/02-codex-pasted-text.md). The planning conversation turned the supplied CSV and assignment into a [specific interaction design](FileSure-Kiro-Brief.md) and a [repeatable search audit](filesure-audit.mjs).

The design centred on an accountant working from an old invoice. Keep the original query visible. Let the accountant narrow the list by state and status. When two registrations still look identical, put their dates, former names, capital and full numbers together. Keep the copy action beside each number, highlight the final six characters and preserve the same reading order on a phone. Leave the choice to the person with the invoice.

| Stage | Direction from the applicant | Work delegated to AI |
| --- | --- | --- |
| Planning | Supplied the assignment and data, requested a build idea for Kiro. | Examined repeated names, proposed the comparison flow and prepared the brief and audit. |
| First build | Provided the planning context and delegated implementation. | Codex chose the browser architecture, implemented search and comparison, and ran checks. |
| Review | Supplied the weighted rubric, asked for a first-use and mobile review, and called out empty, wrong and very long input. | Codex assessed the build, generated harder cases, identified failures and revised the code. |
| Next iteration | Set a 95+ goal and prioritised AI steering and presentation. | Codex recorded a failing test before the fix, compared two identification rules and built five interactive demonstrations. |

## What the scores mean

Codex estimated **74 and 86 in the same review**, looking back at the first build and its revision. The later review proposed a path to **95**. These are self-assessments against the supplied rubric. FileSure's assessment of the conversations and personal video remains open.

| Criterion | Weight | First build | Revised | Target | What a reviewer can inspect |
| --- | ---: | ---: | ---: | ---: | --- |
| AI steering | 35 | 23 | 28 | 33 | Original instructions, a mistaken test assumption, failing cases and a rejected alternative |
| System architecture | 20 | 16 | 18 | 19 | Search, identity checks, result ordering and display have distinct responsibilities |
| Functionality | 20 | 17 | 19 | 20 | Typo recovery, formatted invoices and warnings that survive filtering |
| Presentation | 15 | 10 | 12 | 14 | Five live examples with inputs the reviewer can change |
| Design | 10 | 8 | 9 | 9 | Comparison on small screens, touch controls and ways to recover from input errors |
| **Total** | **100** | **74** | **86** | **95** | **12 points of estimated improvement, then 9 more targeted** |

[First review and scoring](https://github.com/MS-Shamanth/filesure-resolve/blob/46393c7/ai-chats/02-codex.md?plain=1#L103-L181) · [95+ direction and target breakdown](https://github.com/MS-Shamanth/filesure-resolve/blob/46393c7/ai-chats/02-codex.md?plain=1#L225-L276)

## First build · 74

### 1. Keep every registration

The [600 fictional records](companies.csv) contain 424 distinct current names. Using a name as a unique key would lose 176 registrations. Even after matching name, state and status, eight pairs remain indistinguishable on those fields.

**Decision.** Use the CIN as the record key. Index current and former names in the browser. A scan of 600 rows is simple to inspect and needs no server or AI call. For a much larger directory, measure search latency and memory before choosing an index.

[Search for `Manthna Logistcs Pvt Ltd`](https://filesure-resolve.bronzebuckle32.chatgpt.site/?review&case=typo). Five companies share the leading name. Choosing Telangana and Active still leaves two.

| Evidence | Registration ending 100685 | Registration ending 157129 |
| --- | --- | --- |
| Incorporated | 23 Oct 1997 | 5 Dec 2000 |
| Former name | Harbourly Electricals Private Limited | Harbourly Trading Pvt Ltd |

The old invoice may contain the one detail that resolves the choice. Automatically picking the newest record would discard that evidence.

### 2. Test the ranking rule and the test itself

The basic substring search passed 1,100 of 2,606 audit checks. It missed every one-digit error, missing letter and adjacent swap in that audit. The first implementation added spelling recovery and ranked complete normalized names first. It passed all 2,606 checks.

In a separate experiment, dropping **India**, **Private** and **Limited** produced 471 passes across 481 name checks. Preferring complete names produced 481. *Manthan Logistics India Private Limited* moved from seventh to first. The search expands common abbreviations while preserving the meaning of those words.

**AI mistake.** A test assumed the West Bengal registration of *Quillno Agro India Pvt Ltd* had to come first. Delhi came first. The CSV supported both. The correction was to require both records and then check West Bengal with its filter applied. Changing the ranking to satisfy the original assertion would have introduced an arbitrary preference.

[First implementation](https://github.com/MS-Shamanth/filesure-resolve/commit/277bcf4) · [Search tests](src/search.test.ts)

## Revision · 74 to 86

### 3. Test mistakes outside the supplied audit

The first audit mostly measured whether a relevant record appeared near the top. It could pass while an invoice showed the wrong warning. The next [four checks](src/challenge.test.ts) changed one part of the input at a time and tested the expected outcome for each source row.

| Input change | First build | Revised | What changed |
| --- | ---: | ---: | --- |
| Append a labelled, continuous CIN in parentheses | 0/600 | 600/600 | The lookup found the number but read the label as part of the name. Remove the label next to the number. |
| Type `Ldt` for `Ltd` | 0/600 | 600/600 | Allow specific abbreviation swaps when another distinctive word matches exactly. |
| Remove two letters from a long industry word | 0/349 | 349/349 | Allow a second edit in one long word only with that same supporting evidence. |
| Replace the industry with Aerospace | 600/600 | 600/600 | Keep rejecting unrelated companies even when their first word matches. |

For the two spelling checks, the expected record must be in the first five. For the invoice check, it must be the only hit with no warning. The Aerospace check requires zero hits. Those 600 negative checks reuse 25 distinct first words.

**Trade-off.** The rule may miss a badly damaged name with no reliable word left. That is preferable to suggesting unrelated companies on the strength of a common suffix. A spelling correction alone cannot confirm an invoice.

### 4. Make recovery part of the interface

An empty query lets the user browse. If a filter hides a match, the interface explains which state and status to check. If the text exceeds 160 characters, it shows the count and editing controls. Larger mobile controls and aligned comparison fields reduce the effort of checking the last six digits before copying.

Ordering, grouping and pagination moved into [results.ts](src/results.ts). This made it possible to test all eight ambiguous pairs independently of the [React display](src/Records.tsx) and check that showing a comparison preserves other results.

[Revision](https://github.com/MS-Shamanth/filesure-resolve/commit/1f8532e) · [Browser checks for recovery and comparison](tests/search.spec.ts)

## Next iteration · 86 toward 95+

Seven of the nine targeted points came from AI steering and presentation. The next iteration focused on making a failure reproducible and letting a reviewer challenge the fix.

### 5. Capture the broken invoice before changing the parser

```text
Harbourly Trading Pvt Ltd (CIN: U16488 TG 1997 PTC 100685)
```

The earlier label fix worked for a continuous number. Here the spaces broke the number into pieces. The parser consumed the name along with the number and returned nothing. That hid a real disagreement within the directory. The CIN belongs to the 1997 company and the former name belongs to the 2000 company.

1. [Commit the failing tests](https://github.com/MS-Shamanth/filesure-resolve/commit/6962bda). The old search passed **0 of 3,062** grouped-input checks.
2. [Change the parser and filter order](https://github.com/MS-Shamanth/filesure-resolve/commit/627d82d). Join recognized CIN groups, separate the name and look up both against the whole directory. Apply Saved, state and status to the displayed results afterwards. Saving only one record had previously hidden the other side of a conflict.
3. **Replay the same tests.** All 3,062 passed. They cover 600 spaced numbers with current names, 90 hyphenated numbers with former names, 572 conflicts, 600 partial names, 600 wrong digits and 600 double-number inputs.

The response depends on the evidence. A complete matching name confirms agreement within this CSV. A partial name leaves the question open. A wrong digit earns a possible match. Two numbers require the user to choose one. A conflict identifies both registrations.

### 6. Try to disprove the confirmation rule

Would removing common legal words make confirmation more forgiving? The [identity experiment](src/identity.test.ts) selected 1,321 name and number pairs whose names shared their first two words. A separate lookup of current and former names established 690 agreements and 631 conflicts.

| Rule | Conflicts incorrectly confirmed | Valid agreements missed |
| --- | ---: | ---: |
| Strip India, Private and Limited | 631 of 631 | 0 of 690 |
| Compare complete normalized names | 0 of 631 | 0 of 690 |

Both rules found all the agreements. Only the conflict cases exposed the cost of dropping words. This was a deliberately difficult sample. Its error rates cannot predict what proportion of real invoices would be affected.

### 7. Let the reviewer change one fact at a time

The [five examples](src/examples.ts) run the [same search](src/search.ts) as the directory. Each one gives the presenter a short question and a visible answer.

| Live example | Action | What to look for |
| --- | --- | --- |
| [Invoice](https://filesure-resolve.bronzebuckle32.chatgpt.site/?review&case=conflict) | Select **Change the CIN**, then **Only part of the name**. | The correct number resolves the conflict. The partial name leaves the original number unconfirmed. |
| [Misspelling](https://filesure-resolve.bronzebuckle32.chatgpt.site/?review&case=typo) | Narrow the five leading records to Telangana and Active. | Dates and former names separate the remaining two. |
| [History](https://filesure-resolve.bronzebuckle32.chatgpt.site/?review&case=history) | Search Indrayani Healthcare and check the match labels. | Two current names and two former names match. |
| [Wrong digit](https://filesure-resolve.bronzebuckle32.chatgpt.site/?review&case=digit) | Change the last digit from 6 to 5. | The highlighted possible number becomes an exact match. |
| [Legal name](https://filesure-resolve.bronzebuckle32.chatgpt.site/?review&case=qualifier) | Toggle India while holding the number fixed. | A single word changes the identity decision. |

## Reproduce the evidence

From the repository root with Node 22.19 or a later Node 22 release and Google Chrome installed, run the following commands.

```sh
npm ci
node filesure-audit.mjs companies.csv
npm test -- --reporter=verbose
npm run build
npm run e2e
```

The standalone audit reports the baseline and ranking comparison. Vitest exercises the application. Playwright checks Chrome at widths of 320, 360, 390, 768, 1280 and 1366 pixels. See [the evaluation](EVALUATION.md) for the earlier failing revision and instructions to reproduce it separately.

**Remaining uncertainty.** Several suites reuse the same records. Adding their totals would overstate the number of independent searches. The app assumes a fixed directory and treats digits as evidence of a CIN. A company with digits in its name would challenge that assumption. The next useful test is to give practitioners unfamiliar invoices on physical phones and measure how often they copy the right number, flag a conflict or ask for more information.
