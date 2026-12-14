/* Serviço de Garantias — Supabase */
import { supabase } from "./supabase";
import { endOfDayBR } from "../utils/warranty";

const COMPONENTS_SELECT = "components:warranty_components(id, component_type, component_name, serial_number, position)";

function friendly(error, fallback) {
  if (!error) return fallback;
  const code = error.code || "";
  if (code === "23505") return "Já existe um equipamento com este número de série.";
  if (code === "42501") return "Sem permissão. Entre novamente como administrador (o usuário precisa estar em catalog_admins).";
  if (code === "22023") return error.message; // validação da função warranty_save
  // Banco sem as tabelas/colunas de garantia: o SQL não foi executado (ou está na versão antiga)
  if (["PGRST205", "42P01"].includes(code)) {
    return "As tabelas de garantia não existem no Supabase. Execute o arquivo supabase/warranties.sql no SQL Editor.";
  }
  if (["42703", "PGRST200", "PGRST204", "42883", "PGRST202"].includes(code)) {
    return "O banco está desatualizado. Execute o supabase/warranties.sql mais recente no SQL Editor do Supabase.";
  }
  // tela de administração: mostrar o código ajuda a diagnosticar
  return `${fallback}${code ? ` (${code})` : error.message ? ` (${error.message})` : ""}`;
}

/* ---------- Consulta pública (apenas equipamentos publicados) ---------- */
export async function getWarrantyBySerial(serialNumber, accessCode) {
  if (!serialNumber || typeof serialNumber !== "string") throw new Error("Número de série inválido");
  if (!accessCode || typeof accessCode !== "string") throw new Error("Código de acesso inválido");
  const { data, error } = await supabase.rpc("get_warranty_by_serial", {
    search_serial: serialNumber.trim(),
    access_code: accessCode.trim(),
  });
  if (error) {
    console.error("Erro ao consultar garantia:", error);
    throw new Error("Erro ao consultar garantia. Tente novamente.");
  }
  return data && data.length > 0 ? data[0] : null;
}

/* Status calculado no navegador. Aceita "AAAA-MM-DD" (vale até 23:59:59 de Brasília) ou Date/ISO completo. */
export function calculateWarrantyStatus(endDate) {
  const end = typeof endDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(endDate) ? endOfDayBR(endDate) : new Date(endDate);
  const diff = end - new Date();
  if (Number.isNaN(diff) || diff <= 0) return { status: "EXPIRADA", timeRemaining: { days: 0, hours: 0, minutes: 0 } };
  return {
    status: "ATIVA",
    timeRemaining: {
      days: Math.floor(diff / 86400000),
      hours: Math.floor((diff % 86400000) / 3600000),
      minutes: Math.floor((diff % 3600000) / 60000),
    },
  };
}

/* ---------- Administração (exige login de administrador; protegido por RLS) ---------- */
export async function listWarranties() {
  const { data, error } = await supabase.from("warranties").select(`*, ${COMPONENTS_SELECT}`).order("created_at", { ascending: false });
  if (error) {
    console.error(error);
    throw new Error(friendly(error, "Erro ao carregar as garantias."));
  }
  return data || [];
}

export async function findWarrantyBySerial(serial) {
  const { data, error } = await supabase
    .from("warranties")
    .select(`*, ${COMPONENTS_SELECT}`)
    .eq("serial_number", serial.trim().toUpperCase())
    .maybeSingle();
  if (error) {
    console.error(error);
    throw new Error(friendly(error, "Erro ao buscar o equipamento."));
  }
  if (data?.components) data.components.sort((a, b) => a.position - b.position);
  return data;
}

/* w: { id?, serialNumber, model, nfeNumber, startDate, months, published?, components: [{ type, name, serial }] } */
export async function saveWarranty(w) {
  const { data, error } = await supabase.rpc("warranty_save", {
    p: {
      id: w.id || null,
      serial_number: w.serialNumber,
      model: w.model,
      nfe_number: w.nfeNumber || null,
      warranty_start_date: w.startDate,
      warranty_months: w.months,
      published: w.published ?? null,
      components: w.components,
    },
  });
  if (error) {
    console.error(error);
    throw new Error(friendly(error, "Não foi possível salvar. Tente novamente."));
  }
  return data; // id
}

export async function setWarrantyPublished(id, published) {
  const { error } = await supabase.from("warranties").update({ published }).eq("id", id);
  if (error) throw new Error(friendly(error, "Não foi possível alterar a publicação."));
}

export async function deleteWarranty(id) {
  const { error } = await supabase.from("warranties").delete().eq("id", id);
  if (error) throw new Error(friendly(error, "Não foi possível excluir."));
}