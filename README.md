# FileSure Resolve

[Open the live search](https://filesure-resolve.bronzebuckle32.chatgpt.site)

Find and distinguish companies in the supplied directory of 600 fictional registrations. Type a current name, old name, CIN, or the last few digits of a CIN. Press **/** to focus search and **Esc** to clear. Open a row to save a company on this device.

## Try the difficult cases

- **Manthna Logistcs Pvt Ltd** → five registrations with the same name. Choose Telangana and Active. Compare the two companies incorporated in 1997 and 2000.
- **Indrayani Healthcare Private Limited** → two current names and two former names. The India variant is separate.
- **Harbourly Trading Pvt Ltd U16488TG1997PTC100685** → the number belongs to one company and the former name to another. Replace the CIN with **U98736TG2000PTC157129** to see agreement.
- **Everline Foods** with Rajasthan selected → clear the filters without retyping the query.

## Run locally

Use Node 22.19 or later in the Node 22 line and npm.

```sh
npm ci
npm run dev
```

```sh
node filesure-audit.mjs companies.csv
npm test -- --reporter=verbose
npm run build
npm run e2e
npm run preview
```

The Playwright tests use installed Google Chrome and start their own preview server on port 4173. Run them before starting a manual preview. Deploy the contents of **dist/** to a static host. Assets use relative URLs.

## From input to result

1. Vite bundles the CSV as text. Papa Parse checks the header-based rows at startup. The index keeps original display values plus normalized current and former names. Each CIN is unique. Using a name as an ID would lose 176 rows.
2. [search.ts](src/search.ts) expands whole-word Pvt and Ltd and normalizes punctuation and spaces. Exact name matches outrank partial matches. Short prefixes help while typing. Longer words can also match one insertion, deletion, substitution or adjacent swap. If another distinctive word agrees exactly, one long word can have two edits. The fallback needs at least six input letters and eight in the indexed word. Relaxed matches rank below single edits. Only exact normalized names can confirm a CIN. More unmatched words lower a candidate’s rank. A CIN tie-break keeps results deterministic.
3. Number lookup separates exact, partial and possible numbers. With a pasted name and CIN, only an exact normalized name on a different record can trigger a conflict. A partial name is inconclusive.
4. State and status apply together before pagination. [main.tsx](src/main.tsx) controls filters, sorting and saved IDs. [Records.tsx](src/Records.tsx) presents the fields and comparison. When exactly two records share the leading registered name and rank first and second, the comparison shows both. Larger groups show state counts.

## Evidence

The unmodified [audit](filesure-audit.mjs) supplies repeatable local checks. The normalized substring baseline passed **1,100 / 2,606**. The application passed **2,606 / 2,606** before pagination with default relevance ordering.

| Group | Passed / total |
| --- | ---: |
| Exact CIN | 600 / 600 |
| One wrong digit | 600 / 600 |
| Current or former name | 481 / 481 |
| Missing letter | 452 / 452 |
| Adjacent swap | 452 / 452 |
| Same name, state and status | 8 / 8 |
| Everyday input | 7 / 7 |
| No results | 6 / 6 |

The separate ranking experiment scored 471/481 after removing India, Private and Limited. Prioritizing complete normalized names recovered all 481. In particular, Manthan Logistics India Private Limited moved from seventh to first.

An extra test initially assumed that **Quillno Agro India Pvt Ltd** must return the West Bengal registration first. The actual first hit was in Delhi. Checking the CSV revealed two equally valid registrations. The corrected test requires both and then checks West Bengal in isolation.

[Browser tests](tests/search.spec.ts) exercise 320, 360, 768 and 1366 px layouts, keyboard interaction, clipboard feedback, saved records, filter recovery, comparison, conflicts, long input and pagination.

## Additional experiments

After passing the original audit, the first build still struggled with labels copied from invoices and spelling mistakes outside the first word. [challenge.test.ts](src/challenge.test.ts) measures four fixed transformations. Run `npm test -- --reporter=verbose` to reproduce the revised column. The first implementation is commit `277bcf4`.

| Test by source record | First build | Revised |
| --- | ---: | ---: |
| Name with parenthesized CIN label, correct record without a warning | 0/600 | 600/600 |
| Swap the final letters of Ltd, find the expected record in the first five | 0/600 | 600/600 |
| Delete two letters in a long sector word, same cutoff | 0/349 | 349/349 |
| Replace the industry with Aerospace, require no hits | 600/600 | 600/600 |

These are record checks. Names repeat, and the negative set uses 25 distinct first words. The first version found the correct CIN on invoices but treated the literal label as part of the name. Removing a label immediately before a number fixed this. Tests separately guard against accepting a misspelt name as confirmation and silently ignoring a second CIN.

[results.ts](src/results.ts) keeps grouping, ordering and pagination separate from React. Tests check all eight pairs sharing a name, state and status. A browser regression checks that a shared word in an unrelated former name stays unhighlighted during a conflict.

## Boundaries

The audit checks inclusion within a cutoff for most cases. It cannot establish real-world precision or cover all typos. Inputs are limited to 160 characters. The mixed lookup expects one contiguous CIN separated from the name. Numeric input assumes a CIN because names in this dataset contain no digits. The parser expects exactly 600 records. Search runs locally in memory and saved CINs use browser storage. The sample provides no official verification.
