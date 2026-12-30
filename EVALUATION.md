# How a passing search missed an invoice conflict

[Replay the case](https://filesure-resolve.bronzebuckle32.chatgpt.site/?review&case=conflict) · [Run the search](https://filesure-resolve.bronzebuckle32.chatgpt.site/?case=conflict) · [See the test](src/invoice.test.ts)

```text
Harbourly Trading Pvt Ltd (CIN: U16488 TG 1997 PTC 100685)
```

The first 2,606 supplied checks passed. This paste still returned an empty list. The old parser looked for a contiguous number token. When the number contained spaces, it treated the entire line including the name as one identifier.

The revised parser joins the recognized CIN groups before separating the name. The CIN belongs to the 1997 company. The former name belongs to the 2000 company with CIN ending **157129**. Saving only one company used to remove the other from consideration. Saved now filters the visible results after both identities have been checked.

| Formatted input | Expected behavior | Before | After |
| --- | --- | ---: | ---: |
| Current name with spaced CIN | Confirm the owner | 0/600 | 600/600 |
| Hyphenated CIN followed by old name | Confirm the former name | 0/90 | 90/90 |
| Name plus another registration’s number | Flag a conflict and return both identities | 0/572 | 572/572 |
| First word plus a number | Find the number and leave the name unconfirmed | 0/600 | 600/600 |
| Wrong final digit | Label the original company as a possibility | 0/600 | 600/600 |
| Two numbers | Ask for one number | 0/600 | 600/600 |

These are targeted regression cases for grouped identifiers. The mismatch test pairs adjacent rows, skipping those where either name on the second row starts with the same word. The 3,062 cases cover six fixed transformations of the CSV. They do not estimate production accuracy.

**Reproduce the failure.** Commit `6962bda` contains the failing tests. Commit `627d82d` contains the fix. Run `npm run evidence` for the current checks. With the full Git history, use a separate worktree for the previous behavior. The last command below is expected to fail.

```sh
git diff 6962bda 627d82d -- src/search.ts
git worktree add --detach ../filesure-before 6962bda
cd ../filesure-before
npm ci
npx vitest run --dir src invoice --reporter=verbose
```

## Should a similar name confirm a CIN?

[Toggle India with a fixed CIN](https://filesure-resolve.bronzebuckle32.chatgpt.site/?review&case=qualifier) · [Inspect the policy comparison](src/identity.test.ts)

For each CIN, the test collects distinct names that share the first two words with its registered or former name. An independent lookup built from the CSV establishes which companies actually own each normalized name. This selects 1,321 deliberately difficult name and CIN pairs, including 690 agreements and 631 conflicts.

| Policy | False confirmations among 631 conflicts | Missed agreements among 690 valid pairs |
| --- | ---: | ---: |
| Remove India, Private and Limited | 631 | 0 |
| Compare complete normalized names | 0 | 0 |

Removing those words was an experimental alternative. The deployed rule retains them and expands abbreviations. A partial name or typo can help discovery but cannot confirm a pasted number. The experiment deliberately concentrates on near-twins and cannot predict how often a customer would encounter one.

## Earlier checks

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

[Directory tests](tests/search.spec.ts) and [example tests](tests/guide.spec.ts) exercise 320, 360, 390, 768, 1280 and 1366 px layouts, keyboard interaction, clipboard feedback, saved records, filter recovery, comparison, conflicts, long input and pagination.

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

The audit measures inclusion within a cutoff on most queries. The suites overlap, so summing their pass counts would overstate the number of distinct searches. Chrome viewport checks cover the tested layouts. Physical phones, other browser engines and usability with practitioners remain untested.
