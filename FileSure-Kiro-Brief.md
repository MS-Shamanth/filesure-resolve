# FileSure Company Search

**Product idea — Same name, different company**

A CA has an old invoice and needs to copy the right company number. The search should handle a misspelling, explain why a current or former name matched, and surface the smallest useful difference between plausible records.

## The moment to design around

Type `Manthna Logistcs Pvt Ltd`. Aim to put all five **Manthan Logistics Private Limited** records first. Keep the query visible. Give the spelling suggestion as an option. Separate related names containing “India” or a different legal form.

Choose **Telangana** and **Active**. Two records still match. Show one compact comparison automatically, with the common details once and the differences aligned.

**Manthan Logistics Private Limited**  
Telangana · Active · 2 companies share this name

| How to tell them apart | 1997 company | 2000 company |
|---|---|---|
| Incorporated | 23 Oct 1997 | 5 Dec 2000 |
| Formerly | Harbourly Electricals Private Limited | Harbourly Trading Pvt Ltd |
| Paid-up capital | ₹4,29,00,000 | ₹3,28,00,000 |
| Company number | U16488TG1997PTC100685 | U98736TG2000PTC157129 |

Put a **Copy number** action beside each full number. Visually emphasize the final six characters. On a phone, stack the records with the same field order. Never preselect one because it is newer, active or better capitalized.

**Why this works on the supplied CSV** — 600 unique company numbers correspond to 424 distinct current names. Of those names, 132 repeat across 308 rows. Eight pairs have identical current name, state and status. Incorporation year distinguishes every one of those eight pairs in this file. Use the full date and company number as fallbacks if future rows share a year.

## The extra feature worth building if time permits

Let the user paste a name and number into the same box. Support one exact 21-character number from this dataset and a complete name, separated by whitespace. Compare the name against both the current and former names on that record after normalizing abbreviations.

| Try pasting | Expected response |
|---|---|
| `Harbourly Trading Pvt Ltd U98736TG2000PTC157129` | “Company number and former name match.” Show the current Manthan record from 2000. |
| `Harbourly Trading Pvt Ltd U16488TG1997PTC100685` | “The name and number point to different records.” Label the 1997 result **Number match** and the 2000 result **Former name match**. |
| `Manthan Logistics Pvt Ltd U16488TG1997PTC100686` | “No exact number match. Check the last digits.” Show a possible number separately. Never silently replace the input. |

Only report a conflict if an exact number exists and the complete normalized name matches other records exclusively. If the name is partial, unknown or misspelt, say the name could not be confirmed. If filters hide a match, explain that and offer to clear them. Never claim official verification. These are fictional records.

## Build in Kiro

Place the original `companies.csv`, this brief and `filesure-audit.mjs` in your project folder. The audit is an offline development tool for the supplied CSV. Keep it out of the browser bundle. Reproduce the two experiments with Node before building.

```bash
node filesure-audit.mjs companies.csv
```

Use the prompts in sequence. Review the evidence after each step and use your own observations for the next prompt. The suggested time boxes cover a three-hour build. Reserve time separately for recording and checking the submission.

### 1. Inspect and challenge the idea · 15 minutes

> Read FileSure-Kiro-Brief.md, inspect companies.csv and run the audit command. Do not write application code yet. Independently check the counts and show one case where a former name is also someone else's current name. Explain why indexing one record per name loses data. Trace the two ranking experiments and tell me what they cannot prove. Propose the smallest design I could change in a live interview. Identify one risk and give me a query to reproduce it.

Verify the rows yourself. A good test is `Indrayani Healthcare Private Limited`. Two companies have that current name. Two others, **Jaldhara Trading Private Limited** and **Rangoliya Chemicals Private Limited**, have it as a former name. The “India” variant is another, related record.

### 2. Build and test retrieval · 55 minutes

> Use Vite, React and TypeScript, with one static CSV and a proper CSV parser. Keep the search logic in plain TypeScript, independent of React. Build a small in-memory index once. Keep the untouched display fields and one record per company_number. Search both name fields and the company number. Return each row with a reason for matching. Follow the rules below. Add focused tests, wire in the offline audit and run it. Show me representative misses, unexpected extra results and any filter leaks before styling the page. Never branch on the sample names or expected answers in the audit.

- Normalize case, dots, parentheses, whitespace and whole-word Pvt/Ltd abbreviations. Retain “India” and legal form in the full key. Allow a relaxed key for candidate discovery.
- Prefer exact number, then full current and former name matches, then strong token or prefix matches, then spelling suggestions. Label former names on the result that owns them. Break ties consistently by company number. Never collapse different numbers.
- For spelling mistakes, compare distinctive words separately. Start with one insertion, deletion, substitution or adjacent swap per word of four or more letters. Require evidence for each meaningful query word. Avoid fuzzy matching very short inputs. Test thresholds against both misses and false positives.
- Treat exact numbers, partial numbers and possible typos differently. A nearly complete number one edit away gets a **Possible number** label. A suffix alone is a **Partial number** match.
- Apply state and status together before limiting results. If they hide all matches, offer **Clear filters** while retaining the query. Avoid promoting unrelated records to fill an empty list.

### 3. Build the customer view · 55 minutes

> Create one mobile-first search page for CAs, lawyers and business owners. Use the comparison above as the key interaction. Make it work for any repeated full name. Keep state and status filters available, preserve keyboard focus and make all controls keyboard accessible. Render the actual CSV fields and matching reason. Keep the original query visible. Check 360 px and laptop layouts. Report what you actually tested.

- Use a restrained FileSure wordmark, dark ink, a single deep-blue action colour, generous spacing and clear text labels. Emphasize the company name and the field that distinguishes close matches. Use fixed-width numerals for company numbers.
- Show a visible **Search companies** label, “Company name, former name or company number” placeholder, filter controls and result count. On an empty query show the record count, a few clickable examples and browsable rows. Let filters work without a query.
- Keep all candidates accessible. For two identical names show their differences inline. For larger groups show aligned rows and state counts. Keep similar but distinct legal names separate. Show **Formerly** with the original CSV text for an old-name hit.
- For nonsense, suggest a shorter spelling or a company number. For a very long paste, give a visible limit message and a clear action. Keep a data-load failure distinct from no matches. Include “Sample data · 600 fictional companies.” No login, fake confidence percentages, AI chat panel or dashboard.

### 4. Test the weak points and improve one thing · 30 minutes

> Use the actual results to find the most consequential error. Give me the query, expected numbers, observed numbers and the rule responsible. Propose a minimal patch and a regression test. Preserve the original audit. Show the before/after by test group and any new false positives. Separately try a fresh typo and a plausible wrong company that the audit does not contain. If the core flow already works, implement the pasted name-and-number check and test agreement, disagreement and uncertainty.

If time is tight, skip the paste feature. Keep the comparison, filters, number handling and old-name behaviour intact.

### 5. Release and rehearse · 25 minutes

> Run the production build and tests. Check keyboard use, 360 px width, a long paste, empty results, filter reset and the deployed data path. Summarize the search in a short README with commands, design decisions, actual measured results and remaining limitations. List any checks you couldn't run. Do not generate a chat transcript or video script.

Deploy the static build to a free host. Open the live page in a signed-out window and confirm the CSV loads. Practice changing one ranking rule or comparison field without touching the rest of the page.

## How to use the audit

The command above runs a simple baseline and a separate ranking experiment. For the real application, call the exported function from a development test with all parsed CSV rows and an adapter that returns ranked company numbers before pagination. Adjust the adapter to the actual return type.

```js
import { audit } from './filesure-audit.mjs'

const report = audit(rows, (query, filters) =>
  search(index, query, filters).map(hit => hit.company_number)
)
console.table(report.summary)
console.log(report.failures.slice(0, 5))
```

**Results measured on the supplied CSV**

| Experiment | Result | What it measures |
|---|---|---|
| Normalized substring search in CSV order | 1,100 / 2,606 | Simple baseline across all groups, including deliberately difficult typos |
| Strip “India”, “Private” and “Limited” and keep CSV order | 471 / 481 | All expected current and former records appear in the top five for each distinct original name |
| Same candidates, prioritize complete normalized names | 481 / 481 | Same exact-name check. Manthan Logistics India Private Limited moves from seventh to first |

The audit checks 600 exact numbers, 600 one-digit alterations, 481 distinct name strings, 904 generated name typos, eight filtered pairs, seven everyday queries and six no-result cases. It also checks for repeated IDs, unknown IDs and filter leaks. Generated typos follow fixed patterns. These local experiments have a narrower scope than real user searches. FileSure’s automated checks are unknown. Manually inspect match labels, spurious suggestions, mobile layout, clipboard behaviour and pasted conflicts.

## Submission checklist

- Public live link and public GitHub repository with all code. Keep credentials out of the code and chats from the start.
- Original, unedited Markdown exports of every AI conversation, including this planning chat and Kiro history, in `ai-chats/`. Check that your prompts appear in full. Use Share links for chats that support them, one per line, up to ten. This brief cannot substitute for a chat export.
- About five minutes of screen, face and voice, ten minutes maximum. Use your own words. Memory cues only — customer search, one input-to-result trace, trade-off, real AI mistake, evidence, correction and retest.
- Test every link without signing in. Submit once by **Friday, 1 January 2027, 11:59 pm IST** via [FileSure Careers](https://careers.filesure.in/project/send).
