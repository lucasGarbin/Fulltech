import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const DESTINO = "denuncias@fulltechequipamentos.com.br";
const MAX_ANEXO = 5 * 1024 * 1024;
const MAX_TENTATIVAS = 3;
const EXTENSOES = new Set(["png", "jpg", "jpeg", "pdf", "zip", "rar"]);
const CATEGORIAS = new Set([
  "Suborno ou corrupção",
  "Fraude financeira",
  "Manipulação de licitações",
  "Manipulação de registros ou testes",
  "Conflito de interesses",
  "Assédio moral ou sexual",
  "Discriminação",
  "Uso indevido de recursos da empresa",
  "Vazamento de informações confidenciais",
  "Violação de normas de segurança",
  "Outra irregularidade",
]);

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char
  );

const oneLine = (value: string) => value.replace(/[\r\n]+/g, " ").trim();
const readField = (body: Record<string, unknown>, name: string) =>
  typeof body[name] === "string" ? (body[name] as string).trim() : "";

function serviceCredentials() {
  const url = Deno.env.get("SUPABASE_URL");
  let key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const raw = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (raw) {
    const parsed = JSON.parse(raw) as Record<string, string>;
    key = parsed.default || Object.values(parsed)[0] || key;
  }
  if (!url || !key) throw new Error("Credenciais de serviço do Supabase ausentes.");
  return { url, key };
}

async function consumeRateLimit(request: Request, key: string) {
  const ip =
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!ip) throw new Error("IP do solicitante indisponível.");

  const hmacKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = new Uint8Array(
    await crypto.subtle.sign("HMAC", hmacKey, new TextEncoder().encode(ip)),
  );
  const ipHash = [...digest].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  const admin = createClient(serviceCredentials().url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await admin.rpc("consume_integrity_report_attempt", {
    p_ip_hash: ipHash,
  });
  if (error) {
    console.error("limite de denúncias", error.code);
    throw new Error("Não foi possível verificar o limite de envios.");
  }
  return Number(data) <= MAX_TENTATIVAS;
}

function validate(data: Record<string, string>) {
  const errors: Record<string, string> = {};
  if (!["anonima", "identificada"].includes(data.reportType)) {
    errors.reportType = "Selecione o tipo de relato.";
  }
  if (!CATEGORIAS.has(data.category)) errors.category = "Selecione uma categoria válida.";
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(data.date) ? new Date(`${data.date}T00:00:00.000Z`) : null;
  if (!parsedDate || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== data.date) {
    errors.date = "Informe uma data válida.";
  }
  if (data.description.length < 20 || data.description.length > 10000) {
    errors.description = "A descrição deve ter entre 20 e 10000 caracteres.";
  }
  if (data.reportType === "identificada") {
    if (data.name.length < 3 || data.name.length > 150) errors.name = "Informe seu nome completo.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email) || data.email.length > 160) {
      errors.email = "Informe um e-mail válido.";
    }
    const phone = data.phone.replace(/\D/g, "");
    if (phone.length < 10 || phone.length > 11) errors.phone = "Informe um telefone válido com DDD.";
  }
  return errors;
}

function protocol() {
  const bytes = new Uint8Array(3);
  crypto.getRandomValues(bytes);
  return "FT-DEN-" + [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
}

function emailBody(data: Record<string, string>, code: string, attachmentName: string) {
  const rows: [string, string][] = [
    ["Protocolo", code],
    ["Tipo de relato", data.reportType === "anonima" ? "ANÔNIMA" : "IDENTIFICADA"],
    ["Categoria", data.category],
    ["Data aproximada do ocorrido", data.date],
    ["Descrição", data.description],
  ];
  if (data.reportType === "identificada") {
    rows.push(["Nome", data.name], ["E-mail", data.email], ["Telefone", data.phone]);
  }
  rows.push(["Evidência anexada", attachmentName || "nenhuma"]);

  const title = `${data.reportType === "anonima" ? "DENÚNCIA ANÔNIMA" : "DENÚNCIA IDENTIFICADA"} — Canal de Integridade ${code}`;
  const text = [title, "", ...rows.map(([label, value]) => `${label}: ${value || "—"}`)].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;color:#24272c;max-width:640px">
<h2 style="margin:0 0 16px;color:#E8490F">${escapeHtml(title)}</h2>
<table style="border-collapse:collapse;width:100%">
${rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px 12px;border:1px solid #e2e5ea;background:#f3f4f6;width:190px;vertical-align:top"><b>${escapeHtml(label)}</b></td>` +
        `<td style="padding:8px 12px;border:1px solid #e2e5ea;white-space:pre-wrap">${escapeHtml(value || "—")}</td></tr>`,
    )
    .join("\n")}
</table></div>`;
  return { text, html };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ message: "Método não permitido." }, 405);

  let key: string;
  try {
    key = serviceCredentials().key;
  } catch (error) {
    console.error("credenciais do canal de denúncias", error);
    return json({ message: "Canal de denúncias indisponível no momento." }, 503);
  }

  try {
    if (!(await consumeRateLimit(req, key))) {
      return json({ message: "Limite de denúncias atingido. Aguarde antes de enviar outra." }, 429);
    }
  } catch (error) {
    console.error("limite de denúncias", error);
    return json({ message: "Não foi possível verificar o limite de envios." }, 503);
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return json({ message: "Pedido inválido." }, 400);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return json({ message: "Pedido inválido." }, 400);
  }

  const reportType = readField(body, "reportType");
  const data = {
    reportType,
    category: readField(body, "category"),
    date: readField(body, "date"),
    description: readField(body, "description"),
    name: reportType === "identificada" ? readField(body, "name") : "",
    email: reportType === "identificada" ? readField(body, "email") : "",
    phone: reportType === "identificada" ? readField(body, "phone") : "",
  };
  const errors = validate(data);
  if (Object.keys(errors).length) {
    return json({ message: "Verifique os campos destacados.", errors }, 400);
  }

  let attachmentName = "";
  let attachment: { filename: string; content: string } | undefined;
  if (body.anexo !== undefined && body.anexo !== null) {
    if (typeof body.anexo !== "object" || Array.isArray(body.anexo)) {
      return json({ message: "O anexo está inválido." }, 400);
    }
    const raw = body.anexo as Record<string, unknown>;
    const encoded = typeof raw.data === "string" ? raw.data : "";
    if (!encoded || encoded.length > Math.ceil(MAX_ANEXO * 4 / 3) + 4) {
      return json({ message: "O anexo é inválido ou excede o limite de 5 MB." }, 413);
    }
    const submittedName = typeof raw.name === "string" ? raw.name : "evidencia";
    const safeName = submittedName.split(/[/\\]/).pop() || "evidencia";
    const extension = safeName.split(".").pop()?.toLowerCase() || "";
    if (!EXTENSOES.has(extension)) {
      return json({ message: `Formato .${extension || "?"} não permitido.` }, 400);
    }
    let bytes: Uint8Array;
    try {
      bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0));
    } catch {
      return json({ message: "O anexo está inválido." }, 400);
    }
    if (bytes.byteLength > MAX_ANEXO) {
      return json({ message: "O anexo é demasiado grande (máx. 5 MB)." }, 413);
    }
    attachmentName = safeName.replace(/[^\w.\- ]+/g, "_").slice(0, 80);
    attachment = { filename: attachmentName, content: encoded };
  }

  const resendKey = Deno.env.get("RESEND_API_KEY");
  if (!resendKey) return json({ message: "Envio de e-mail indisponível no momento." }, 503);

  const code = protocol();
  const { text, html } = emailBody(data, code, attachmentName);
  let resend: Response;
  try {
    resend = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: Deno.env.get("RESEND_FROM") || `Fulltech <${DESTINO}>`,
        to: [DESTINO],
        ...(data.reportType === "identificada" ? { reply_to: data.email } : {}),
        subject: oneLine(`[Denúncia ${code}] ${data.category}`),
        text,
        html,
        attachments: attachment ? [attachment] : undefined,
      }),
    });
  } catch (error) {
    console.error("resend", error);
    return json({ message: "Não foi possível enviar o relato agora." }, 502);
  }
  if (!resend.ok) {
    console.error("resend", resend.status);
    return json({ message: "Não foi possível enviar o relato agora." }, 502);
  }

  return json({ ok: true, protocolo: code });
});
