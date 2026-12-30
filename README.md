# FileSure Resolve

[Search 600 companies](https://filesure-resolve.bronzebuckle32.chatgpt.site/) · [Explore five examples](https://filesure-resolve.bronzebuckle32.chatgpt.site/?review) · [Inspect the evaluation](EVALUATION.md)

[Engineering Decision Log](ENGINEERING_DECISIONS.md) · [Original project context](ai-chats/02-codex-pasted-text.md) · [Design brief](FileSure-Kiro-Brief.md)

**Two active companies in Telangana have the same registered name.** One was incorporated in 1997, the other in 2000. Searching by a former name or comparing dates can prevent someone from copying the wrong CIN.

[![Two active companies with identical registered names in Telangana, shown side by side](docs/comparison.png)](https://filesure-resolve.bronzebuckle32.chatgpt.site/?case=twins)

## Explore the directory

Press **/** to focus search and **Esc** to clear. Open a record to save it on this device. The examples below run the same search code as the directory.

| Try | What to check |
| --- | --- |
| [Invoice with a spaced CIN](https://filesure-resolve.bronzebuckle32.chatgpt.site/?review&case=conflict) | Switch between a conflict, a confirmed former name and an incomplete name. |
| [Misspelt name](https://filesure-resolve.bronzebuckle32.chatgpt.site/?review&case=typo) | Narrow five identically named companies to the two active registrations in Telangana. |
| [Indrayani Healthcare](https://filesure-resolve.bronzebuckle32.chatgpt.site/?review&case=history) | Find two current names and two former names, then select West Bengal. |
| [One wrong digit](https://filesure-resolve.bronzebuckle32.chatgpt.site/?review&case=digit) | Compare the entered and possible number character by character. |
| [Legal name](https://filesure-resolve.bronzebuckle32.chatgpt.site/?review&case=qualifier) | Keep the CIN fixed and toggle the word India. |

## Run locally

Use Node 22.19 or a later Node 22 release and npm.

```sh
npm ci
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run evidence` | Replay the formatted invoice tests and compare two ways of matching names. |
| `npm test -- --reporter=verbose` | Run all search, identity and comparison checks. |
| `node filesure-audit.mjs companies.csv` | Reproduce the supplied substring baseline and ranking experiment. |
| `npm run build` | Check TypeScript and create the static site in `dist/`. |
| `npm run e2e` | Run the built site in installed Google Chrome. Leave port 4173 free. |
| `npm run preview` | Inspect the production build manually. |

## Follow a search

1. **Index once.** Vite bundles [the CSV](companies.csv) as text. Papa Parse reads the fields. [search.ts](src/search.ts) checks records, preserves display values and indexes both names. Each CIN identifies one row. Keying by registered name would lose 176 of 600 records.
2. **Parse the input.** Expand whole-word Pvt and Ltd, join recognized CIN groups and keep a separate name. A pasted name can agree, disagree or remain inconclusive. Spelling suggestions cannot establish agreement.
3. **Rank candidates.** Exact normalized names lead. Word and prefix matches follow. One insertion, deletion, substitution or adjacent swap can match a longer word. A second edit requires a distinctive exact word and a long candidate. CIN breaks ties. Partial numbers and close numbers have separate labels.
4. **Filter and compare.** Establish conflicts across the entire index before applying Saved, state and status. [results.ts](src/results.ts) sorts, paginates and checks whether the first two results form a unique pair. [Records.tsx](src/Records.tsx) aligns differences.
5. **Render evidence.** [main.tsx](src/main.tsx) owns interaction state. [Guide.tsx](src/Guide.tsx) loads on demand for interactive examples. Example URLs carry fixed keys. Typed searches stay in memory. Local storage holds bookmarked CINs. Session storage tracks the first visit in each tab so the intro plays on a fresh search tab. Refreshing or returning from examples in the same tab skips it. Examples, reduced motion and blocked session storage also skip the animation.

A linear scan over this fixed directory keeps the rules inspectable and avoids a search service. The parser expects 600 fictional rows. Numeric input assumes a CIN because the supplied names contain no digits. The input limit is 160 characters. One mixed lookup accepts a single identifier, including conventional grouped formats. There is no official verification or inference about real companies.

## Original AI conversations

[Planning chat](https://chatgpt.com/share/6b34da1b-3778-83e8-99df-722dd932e642) · [Codex session](https://chatgpt.com/s/cx_6b34da57ab7881919b8affd3d0ef2819)

- [Planning messages](ai-chats/01-filesure-search-strategy.md) include the request that produced the [brief](FileSure-Kiro-Brief.md) and [offline audit](filesure-audit.mjs). The uploaded data is [companies.csv](companies.csv).
- [Codex messages](ai-chats/02-codex.md) cover implementation, reviews and publication through the export point. [The original pasted attachment](ai-chats/02-codex-pasted-text.md) accompanies the first message.

The Markdown files are direct exports of the visible user and assistant messages from the conversation records. Only the message headings and separators were added. Tool logs are excluded. Generated attachment links inside the original messages refer to the original chat environment. The files above are available directly in this repository.
