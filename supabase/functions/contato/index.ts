import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const DESTINO = "contato@fulltechequipamentos.com.br";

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
const campo = (body: Record<string, unknown>, nome: string, max: number) =>
  String(body[nome] ?? "").trim().slice(0, max);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ message: "Método não permitido." }, 405);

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

  const data = {
    nome: campo(body, "nome", 150),
    email: campo(body, "email", 160),
    assunto: campo(body, "assunto", 200),
    mensagem: campo(body, "mensagem", 5000),
  };

  const errors: Record<string, string> = {};
  if (data.nome.length < 3) errors.nome = "Informe pelo menos 3 caracteres.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) {
    errors.email = "Informe um e-mail válido.";
  }
  if (!data.assunto) errors.assunto = "Informe o assunto.";
  if (data.mensagem.length < 10) errors.mensagem = "Informe pelo menos 10 caracteres.";

  if (Object.keys(errors).length) {
    return json({ message: "Verifique os campos destacados.", errors }, 400);
  }

  const resendKey = Deno.env.get("RESEND_API_KEY");
  if (!resendKey) {
    return json({ message: "Envio de e-mail indisponível no momento." }, 503);
  }

  const lines: [string, string][] = [
    ["Nome", data.nome],
    ["E-mail", data.email],
    ["Assunto", data.assunto],
    ["Mensagem", data.mensagem],
  ];
  const text = ["Nova mensagem pelo site", "", ...lines.map(([label, value]) => `${label}: ${value}`)].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;color:#24272c;max-width:640px">
<h2 style="margin:0 0 16px;color:#E8490F">Nova mensagem pelo site</h2>
<table style="border-collapse:collapse;width:100%">
${lines
  .map(
    ([label, value]) =>
      `<tr><td style="padding:8px 12px;border:1px solid #e2e5ea;background:#f3f4f6;width:160px;vertical-align:top"><b>${escapeHtml(label)}</b></td>` +
      `<td style="padding:8px 12px;border:1px solid #e2e5ea;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`
  )
  .join("\n")}
</table></div>`;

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
        reply_to: data.email,
        subject: oneLine(`[Contato] ${data.assunto} — ${data.nome}`),
        text,
        html,
      }),
    });
  } catch (error) {
    console.error("resend contato", error);
    return json({ message: "Não foi possível enviar agora." }, 502);
  }

  if (!resend.ok) {
    console.error("resend contato", resend.status);
    return json({ message: "Não foi possível enviar agora." }, 502);
  }

  return json({ ok: true });
});
