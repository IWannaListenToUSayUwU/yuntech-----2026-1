// 閱讀模式：一次列出題目，答案直接標好
import { h, letter, cardHead, explanation, matches } from "./ui.js";
import { GROUPS } from "./data.js";

function readCard(q, number, unitTitle) {
  return h("li", { class: "card reading" },
    cardHead(q, number, unitTitle),
    h("ul", { class: "options" },
      q.options.map((text, i) =>
        h("li", { class: q.answers.includes(text) ? "option correct" : "option" },
          h("span", { class: "label" }, letter(i)),
          h("span", { class: "text" }, text)
        )
      )
    ),
    explanation(q)
  );
}

export function showRead(app, { units, questions, unitTitle }, params) {
  // 只保留這次題庫裡真的有的單元，空的分組不顯示
  const groups = GROUPS
    .map((g) => ({ ...g, units: units.filter((u) => g.unitIds.includes(u.id)) }))
    .filter((g) => g.units.length);
  const groupOf = (id) => groups.find((g) => g.unitIds.includes(id));

  const unitParam = Number(params.get("unit"));
  const unitId = units.some((u) => u.id === unitParam) ? unitParam : null; // null = 沒選單一單元
  // 選了某一章時，它所屬的分組也要展開
  const group = unitId != null ? groupOf(unitId) ?? null : groups.find((g) => g.key === params.get("group")) ?? null;
  const pool = unitId != null ? questions.filter((q) => q.unit_id === unitId)
    : group ? questions.filter((q) => group.unitIds.includes(q.unit_id))
    : questions;
  const sum = (list) => list.reduce((n, u) => n + u.count, 0);

  const tab = (href, label, count, current, extra = {}) =>
    h("a", { href, class: "chip", "aria-current": current ? "page" : false, ...extra },
      label, h("span", { class: "chip-count" }, count));

  // 第一列：全部單元、各分組、沒有分組的單元
  const topTabs = [tab("#read", "全部單元", questions.length, unitId == null && !group)];
  const seen = new Set();
  for (const u of units) {
    const g = groupOf(u.id);
    if (!g) topTabs.push(tab(`#read?unit=${u.id}`, u.title, u.count, u.id === unitId));
    else if (!seen.has(g.key)) {
      seen.add(g.key);
      const open = g === group;
      topTabs.push(tab(`#read?group=${g.key}`, `${g.title} ${open ? "▾" : "▸"}`, sum(g.units), open && unitId == null,
        { class: open ? "chip group open" : "chip group", "aria-expanded": String(open) }));
    }
  }
  // 第二列：展開的分組底下的各章
  const subTabs = group ? h("nav", { class: "chips sub", "aria-label": `${group.title}單元` },
    group.units.map((u) => tab(`#read?unit=${u.id}`, u.title, u.count, u.id === unitId))) : null;

  const search = h("input", { type: "search", class: "search", placeholder: "搜尋題目或選項…", autocomplete: "off" });
  const summary = h("p", { class: "summary" });
  const list = h("ol", { class: "questions" });
  const empty = h("p", { class: "status" });

  function renderList() {
    const keyword = search.value.trim().toLowerCase();
    const shown = keyword ? pool.filter((q) => matches(q, keyword)) : pool;
    const scope = unitId != null ? unitTitle.get(unitId) : group ? `${group.title}（${group.units.map((u) => u.title).join("、")}）` : "全部單元";
    summary.textContent = keyword
      ? `${scope}：找到 ${shown.length} 題（共 ${pool.length} 題）`
      : `${scope}：共 ${pool.length} 題`;
    const showUnit = unitId == null && units.length > 1;
    list.replaceChildren(...shown.map((q, i) => readCard(q, i + 1, showUnit ? unitTitle.get(q.unit_id) : null)));
    empty.textContent = shown.length ? "" : keyword ? "找不到符合的題目" : "這個單元還沒有題目";
    empty.hidden = shown.length > 0;
  }
  search.addEventListener("input", renderList);

  app.replaceChildren(
    h("nav", { class: "chips", "aria-label": "單元" }, topTabs),
    ...(subTabs ? [subTabs] : []),
    search,
    summary,
    list,
    empty
  );
  renderList();
}
