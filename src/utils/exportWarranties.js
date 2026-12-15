/* Backup das garantias em Excel (.xlsx).
   O exceljs é carregado só quando o botão é clicado, então não pesa no site público. */
import { PART_TYPES, PART_LABEL, monthsLabel, formatDateBR, remainingTime, remainingText } from "./warranty";

const COLOR_HEAD = "FF1F2937";
const COLOR_ACCENT = "FFEA580C";

/* "2026-10-26" → Date em UTC ao meio-dia (o Excel mostra o dia certo em qualquer fuso) */
const isoToDate = (iso) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? new Date(`${iso.slice(0, 10)}T12:00:00Z`) : null);

function sortedComponents(rec) {
  return [...(rec.components || [])].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
}

/* Texto de uma categoria: uma peça → só o SN; várias → uma por linha; "Outros" leva o nome da peça. */
function partCell(rec, key) {
  const items = sortedComponents(rec).filter((c) => (PART_LABEL[c.component_type] ? c.component_type : "outros") === key);
  if (!items.length) return "";
  return items
    .map((c) => (key === "outros" && c.component_name && c.component_name !== "Outros" ? `${c.component_name}: ${c.serial_number}` : c.serial_number))
    .join("\n");
}

function styleHeader(ws) {
  const row = ws.getRow(1);
  row.height = 30;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: COLOR_HEAD } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = { bottom: { style: "medium", color: { argb: COLOR_ACCENT } } };
  });
  ws.views = [{ state: "frozen", xSplit: 1, ySplit: 1 }];
}

export const backupFileName = (now = new Date()) => {
  const b = new Date(now.getTime() - 3 * 3600 * 1000); // horário de Brasília
  const p = (n) => String(n).padStart(2, "0");
  return `backup-garantias_${b.getUTCFullYear()}-${p(b.getUTCMonth() + 1)}-${p(b.getUTCDate())}_${p(b.getUTCHours())}-${p(b.getUTCMinutes())}.xlsx`;
};

/* Gera o workbook (exportado separado para facilitar testes). */
export async function buildWarrantiesWorkbook(list, now = new Date()) {
  const { default: ExcelJS } = await import("exceljs");
  const wb = new ExcelJS.Workbook();
  wb.creator = "Fulltech — Painel de Garantias";
  wb.created = now;

  /* ---- Aba 1: uma linha por equipamento, uma coluna por categoria ---- */
  const ws = wb.addWorksheet("Garantias");
  ws.columns = [
    { header: "Nº de Série (equipamento)", key: "serial", width: 18 },
    { header: "Modelo", key: "model", width: 30 },
    { header: "Data de compra (NF-e)", key: "start", width: 16, style: { numFmt: "dd/mm/yyyy" } },
    { header: "Garantia contratada", key: "months", width: 20 },
    { header: "Nº da NF-e", key: "nfe", width: 14 },
    { header: "Garantia válida até", key: "end", width: 16, style: { numFmt: "dd/mm/yyyy" } },
    { header: "Tempo restante", key: "remaining", width: 22 },
    { header: "Situação", key: "status", width: 12 },
    ...PART_TYPES.map((p) => ({ header: `${p.label} (SN)`, key: `p_${p.key}`, width: 28 })),
    { header: "Publicado no site", key: "published", width: 14 },
    { header: "Cadastrado em", key: "created", width: 18, style: { numFmt: "dd/mm/yyyy hh:mm" } },
    { header: "Última alteração", key: "updated", width: 18, style: { numFmt: "dd/mm/yyyy hh:mm" } },
  ];
  // "@" = texto: preserva zeros à esquerda (ex.: 010001) nas colunas de série
  ["serial", "nfe", ...PART_TYPES.map((p) => `p_${p.key}`)].forEach((k) => { ws.getColumn(k).numFmt = "@"; });

  for (const rec of list) {
    const t = rec.warranty_end_date ? remainingTime(rec.warranty_end_date, now) : null;
    const row = {
      serial: String(rec.serial_number ?? ""),
      model: rec.model,
      start: isoToDate(rec.warranty_start_date),
      months: monthsLabel(rec.warranty_months),
      nfe: rec.nfe_number || "",
      end: isoToDate(rec.warranty_end_date),
      remaining: t ? (t.expired ? "Garantia expirada" : remainingText(t)) : "",
      status: t ? (t.expired ? "Expirada" : "Ativa") : "",
      published: rec.published ? "Sim" : "Não (rascunho)",
      created: rec.created_at ? new Date(rec.created_at) : null,
      updated: rec.updated_at ? new Date(rec.updated_at) : null,
    };
    for (const p of PART_TYPES) row[`p_${p.key}`] = partCell(rec, p.key);
    ws.addRow(row);
  }
  styleHeader(ws);
  ws.eachRow({ includeEmpty: false }, (r, n) => {
    if (n === 1) return;
    r.alignment = { vertical: "top", wrapText: true };
  });
  if (list.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columnCount } };

  /* ---- Aba 2: formato "lista" — uma linha por peça (bom para buscar/filtrar um SN) ---- */
  const wc = wb.addWorksheet("Componentes");
  wc.columns = [
    { header: "Nº de Série (equipamento)", key: "serial", width: 18, style: { numFmt: "@" } },
    { header: "Modelo", key: "model", width: 30 },
    { header: "Categoria", key: "type", width: 18 },
    { header: "Nome da peça", key: "name", width: 24 },
    { header: "Nº de Série da peça", key: "psn", width: 34, style: { numFmt: "@" } },
  ];
  for (const rec of list) {
    for (const c of sortedComponents(rec)) {
      wc.addRow({
        serial: String(rec.serial_number ?? ""),
        model: rec.model,
        type: PART_LABEL[c.component_type] || "Outros",
        name: c.component_name,
        psn: c.serial_number,
      });
    }
  }
  styleHeader(wc);
  if (wc.rowCount > 1) wc.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: wc.columnCount } };

  /* ---- Aba 3: informações do backup ---- */
  const wi = wb.addWorksheet("Informações");
  wi.columns = [{ width: 34 }, { width: 40 }];
  const totalParts = list.reduce((n, r) => n + (r.components || []).length, 0);
  wi.addRows([
    ["Backup das garantias — Fulltech"],
    [],
    ["Gerado em (Brasília)", formatBR(now)],
    ["Equipamentos", list.length],
    ["Componentes (peças)", totalParts],
    [],
    ["O “Tempo restante” e a “Situação” foram calculados no momento da exportação."],
  ]);
  wi.getRow(1).font = { bold: true, size: 14 };
  wi.getColumn(1).font = { bold: true };
  wi.getRow(7).font = { italic: true };
  return wb;
}

function formatBR(d) {
  const b = new Date(d.getTime() - 3 * 3600 * 1000);
  const p = (n) => String(n).padStart(2, "0");
  return `${p(b.getUTCDate())}/${p(b.getUTCMonth() + 1)}/${b.getUTCFullYear()} ${p(b.getUTCHours())}:${p(b.getUTCMinutes())}`;
}

/* Gera o .xlsx e dispara o download no navegador. */
export async function downloadWarrantiesBackup(list) {
  const now = new Date();
  const wb = await buildWarrantiesWorkbook(list, now);
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = backupFileName(now);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return list.length;
}
