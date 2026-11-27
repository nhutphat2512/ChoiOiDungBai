import { type GameResource, RESOURCE_LABELS } from "../types/gameResources.ts";
export function normalizeCmsSearch(text: string) {
  return text
    .toLocaleLowerCase("vi")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}
export function filterGameResources(
  records: GameResource[],
  query: string,
  kind: string,
  status: string,
  sort = "updated",
) {
  const q = normalizeCmsSearch(query.trim());
  return records
    .filter(
      (r) =>
        (kind === "all" || r.kind === kind) &&
        (status === "all" || r.status === status) &&
        (!q ||
          normalizeCmsSearch(
            [r.title, r.text, r.source, RESOURCE_LABELS[r.kind]].join(" "),
          ).includes(q)),
    )
    .sort((a, b) =>
      sort === "name"
        ? a.title.localeCompare(b.title, "vi")
        : (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0) ||
          a.title.localeCompare(b.title, "vi"),
    );
}
