/* Peças padrão do cadastro de garantia (ordem = ordem na tela, em 2 colunas). */
export const PART_TYPES = [
  { key: "processador", label: "Processador" },
  { key: "placa_mae", label: "Placa mãe" },
  { key: "memoria", label: "Memória" },
  { key: "ssd", label: "SSD" },
  { key: "hdd", label: "HDD" },
  { key: "wifi", label: "WiFi" },
  { key: "placa_video", label: "Placa de Vídeo" },
  { key: "dvd", label: "Gravador de DVD" },
  { key: "gabinete", label: "Gabinete" },
  { key: "fonte", label: "Fonte" },
  { key: "outros", label: "Outros" },
];
export const PART_LABEL = Object.fromEntries(PART_TYPES.map((p) => [p.key, p.label]));

export const WARRANTY_MONTHS = [12, 24, 36, 48, 60];
export const monthsLabel = (m) => {
  const anos = m / 12;
  return Number.isInteger(anos) ? `${m} meses (${anos} ${anos === 1 ? "ano" : "anos"})` : `${m} meses`;
};

/* Troque aqui se o formato do número de série do equipamento mudar. */
export const EQUIPMENT_SERIAL_RE = /^\d{6}$/;
export const PART_SERIAL_MAX = 50;

const pad = (n) => String(n).padStart(2, "0");

/* "2024-03-14" → "14/03/2024" (sem passar por Date: evita o erro de 1 dia do fuso) */
export function formatDateBR(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

/* Soma meses como o Postgres (dia 31 + 1 mês → último dia do mês seguinte). */
export function addMonthsISO(iso, months) {
  const [y, m, d] = iso.split("-").map(Number);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = total % 12;
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  return `${ny}-${pad(nm + 1)}-${pad(Math.min(d, last))}`;
}

/* A garantia vale até o fim do dia, horário de Brasília (UTC-3, sem horário de verão). */
export const endOfDayBR = (iso) => new Date(`${iso}T23:59:59-03:00`);

const todayBR = (now) => {
  const b = new Date(now.getTime() - 3 * 3600 * 1000);
  return `${b.getUTCFullYear()}-${pad(b.getUTCMonth() + 1)}-${pad(b.getUTCDate())}`;
};
const utcDay = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const dayDiff = (a, b) => Math.round((utcDay(b) - utcDay(a)) / 86400000);

/* Tempo restante em meses + dias de calendário e em dias/horas/minutos. */
export function remainingTime(endISO, now = new Date()) {
  const end = endOfDayBR(endISO);
  const ms = end - now;
  if (!endISO || Number.isNaN(end.getTime()) || ms <= 0) {
    return { expired: true, months: 0, days: 0, totalDays: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const today = todayBR(now);
  const [ty, tm] = today.split("-").map(Number);
  const [ey, em, ed] = endISO.split("-").map(Number);
  let months = (ey - ty) * 12 + (em - tm);
  if (ed < Number(today.split("-")[2])) months -= 1;
  months = Math.max(0, months);
  const days = Math.max(0, dayDiff(addMonthsISO(today, months), endISO));
  return {
    expired: false,
    months,
    days,
    totalDays: Math.floor(ms / 86400000),
    hours: Math.floor((ms % 86400000) / 3600000),
    minutes: Math.floor((ms % 3600000) / 60000),
    seconds: Math.floor((ms % 60000) / 1000),
  };
}

export function remainingText(t) {
  if (t.expired) return "Garantia expirada";
  const parts = [];
  if (t.months) parts.push(`${t.months} ${t.months === 1 ? "mês" : "meses"}`);
  parts.push(`${t.days} ${t.days === 1 ? "dia" : "dias"}`);
  return parts.join(" e ");
}
