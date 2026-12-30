import type { Hit } from "./search";
export const pageSize = 12;
// Pagination and comparison always use the same visible order.
export function resultsPage(
  hits: Hit[],
  sort: string,
  page: number,
  showGroup: boolean,
) {
  const sorted = [...hits];
  if (sort !== "Relevance")
    sorted.sort(({ row: a }, { row: b }) =>
      sort === "Name A–Z"
        ? a.name.localeCompare(b.name)
        : sort === "Highest capital"
          ? Number(b.paid_up_capital_inr) - Number(a.paid_up_capital_inr)
          : (sort === "Newest first" ? -1 : 1) *
            a.incorporated.localeCompare(b.incorporated),
    );
  const p = Math.max(0, Math.min(page, Math.ceil(hits.length / pageSize) - 1));
  const visible = sorted.slice(p * pageSize, (p + 1) * pageSize);
  const best = visible[0];
  const group =
    showGroup && best ? sorted.filter((h) => h.row.name === best.row.name) : [];
  const pair =
    group.length === 2 && group[0] === best && group[1] === visible[1];
  const rows = pair ? visible.filter((h) => !group.includes(h)) : visible;

  return { p, best, group, pair, rows };
}
