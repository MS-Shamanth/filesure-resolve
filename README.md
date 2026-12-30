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
2. [search.ts](src/search.ts) expands whole-word Pvt and Ltd and normalizes punctuation and spaces. Exact name matches outrank partial matches. Short prefixes help while typing. Longer words can also match one insertion, deletion, substitution or adjacent swap. More unmatched words lower a candidate’s rank. A CIN tie-break keeps results deterministic.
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

## Boundaries

The audit checks inclusion within a cutoff for most cases. It cannot establish real-world precision or cover all typos. Inputs are limited to 160 characters. The mixed lookup expects one contiguous CIN separated from the name. Numeric input assumes a CIN because names in this dataset contain no digits. The parser expects exactly 600 records. Search runs locally in memory and saved CINs use browser storage. The sample provides no official verification.
