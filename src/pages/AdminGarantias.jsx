import { useCallback, useEffect, useMemo, useState } from "react";
import { navigate } from "../hooks/useRoute";
import AdminGate from "../components/admin/AdminGate";
import { showToast } from "../utils/toast";
import {
  SearchIcon, CheckIcon, PlusIcon, TrashIcon, CalendarIcon, ShieldIcon,
  CpuIcon, BoardIcon, MemoryIcon, SsdIcon, DriveIcon, WifiIcon, GpuIcon, DiscIcon, CaseIcon, PowerIcon, DotsIcon,
} from "../components/ui/Icons";
import { listWarranties, findWarrantyBySerial, saveWarranty, setWarrantyPublished, deleteWarranty } from "../services/warranties";
import {
  PART_TYPES, PART_LABEL, WARRANTY_MONTHS, monthsLabel, EQUIPMENT_SERIAL_RE, PART_SERIAL_MAX,
  formatDateBR, addMonthsISO, remainingTime, remainingText,
} from "../utils/warranty";

const PART_ICON = {
  processador: CpuIcon, placa_mae: BoardIcon, memoria: MemoryIcon, ssd: SsdIcon, hdd: DriveIcon, wifi: WifiIcon,
  placa_video: GpuIcon, dvd: DiscIcon, gabinete: CaseIcon, fonte: PowerIcon, outros: DotsIcon,
};

const todayBR = () => new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);
const emptyParts = () => Object.fromEntries(PART_TYPES.map((p) => [p.key, [{ name: "", serial: "" }]]));
const emptyForm = (serial = "") => ({ id: null, serial, model: "", nfe: "", startDate: todayBR(), months: 36, published: false, lookupCode: "", parts: emptyParts() });

function fromRecord(rec) {
  const parts = emptyParts();
  const grouped = {};
  for (const c of rec.components || []) {
    const key = PART_LABEL[c.component_type] ? c.component_type : "outros";
    (grouped[key] ||= []).push({ name: key === "outros" && c.component_name !== "Outros" ? c.component_name : "", serial: c.serial_number });
  }
  for (const k of Object.keys(grouped)) parts[k] = grouped[k];
  return {
    id: rec.id, serial: rec.serial_number, model: rec.model, nfe: rec.nfe_number || "", lookupCode: rec.public_access_code,
    startDate: rec.warranty_start_date, months: rec.warranty_months, published: !!rec.published, parts,
  };
}

/* Valida e devolve { error } ou { payload } pronto para o serviço. */
function buildPayload(f, publish) {
  const serial = f.serial.trim().toUpperCase();
  if (!EQUIPMENT_SERIAL_RE.test(serial)) return { error: "O número de série do equipamento deve ter 6 dígitos." };
  const model = f.model.trim();
  if (model.length < 2 || model.length > 150) return { error: "Informe o modelo do equipamento." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.startDate || "") || Number.isNaN(new Date(f.startDate).getTime())) return { error: "Informe a data de compra." };
  const months = Number(f.months);
  if (!WARRANTY_MONTHS.includes(months)) return { error: "Escolha o tempo de garantia." };
  if (f.nfe.trim().length > 30) return { error: "O número da NF-e é longo demais." };

  const components = [];
  for (const { key, label } of PART_TYPES) {
    let n = 0;
    for (const row of f.parts[key]) {
      const sn = row.serial.trim();
      if (!sn) continue;
      if (sn.length < 2 || sn.length > PART_SERIAL_MAX) return { error: `Série inválida em ${label} (2 a ${PART_SERIAL_MAX} caracteres).` };
      n += 1;
      let name = n === 1 ? label : `${label} ${n}`;
      if (key === "outros") {
        name = row.name.trim() || "Outros";
        if (name.length < 2 || name.length > 100) return { error: "O nome da peça em “Outros” deve ter de 2 a 100 caracteres." };
      }
      components.push({ type: key, name, serial: sn.toUpperCase() });
    }
  }
  return {
    payload: {
      id: f.id, serialNumber: serial, model, nfeNumber: f.nfe.trim(), startDate: f.startDate, months,
      published: publish ? true : f.id ? f.published : false, components,
    },
  };
}

/* ---------- Uma peça (linha principal + extras) ---------- */
function PartCell({ type, label, rows, onChange }) {
  const Icon = PART_ICON[type];
  const isOther = type === "outros";
  const setRow = (i, patch) => onChange(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  const add = () => onChange([...rows, { name: "", serial: "" }]);
  const remove = (i) => onChange(rows.filter((_, idx) => idx !== i));
  const serialInput = (row, i) => (
    <label className="g-sn">
      <b>SN</b>
      <input value={row.serial} maxLength={PART_SERIAL_MAX} autoComplete="off" spellCheck="false"
             aria-label={`Número de série — ${label}${i ? ` ${i + 1}` : ""}`}
             onChange={(e) => setRow(i, { serial: e.target.value })} />
    </label>
  );

  return (
    <div className="g-part">
      <div className="g-part__row">
        <span className="g-part__name"><Icon size={18} />{label}</span>
        {serialInput(rows[0], 0)}
        <button type="button" className="g-add" onClick={add}><PlusIcon size={14} />Adicionar</button>
      </div>
      {isOther && rows[0] && (
        <div className="g-extra">
          <input className="g-input g-input--sm" placeholder="Nome da peça (ex.: Placa de som)" maxLength={100}
                 value={rows[0].name} onChange={(e) => setRow(0, { name: e.target.value })} aria-label="Nome da peça em Outros" />
        </div>
      )}
      {rows.slice(1).map((row, k) => {
        const i = k + 1;
        return (
          <div className="g-extra" key={i}>
            {isOther && (
              <input className="g-input g-input--sm" placeholder="Nome da peça" maxLength={100} value={row.name}
                     onChange={(e) => setRow(i, { name: e.target.value })} aria-label={`Nome da peça ${i + 1} em Outros`} />
            )}
            {serialInput(row, i)}
            {!isOther && <span className="g-tag">{label} {i + 1}</span>}
            <button type="button" className="g-icon-btn" onClick={() => remove(i)} aria-label={`Remover ${label} ${i + 1}`}><TrashIcon size={15} /></button>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Painel ---------- */
function Panel({ onLogout }) {
  const [form, setForm] = useState(null);
  const [searchSerial, setSearchSerial] = useState("");
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState(false);
  const [list, setList] = useState(null);
  const [listError, setListError] = useState("");
  const [filter, setFilter] = useState("");

  const reload = useCallback(async () => {
    try {
      setList(await listWarranties());
      setListError("");
    } catch (err) {
      setListError(err.message);
      setList((prev) => prev ?? []);
    }
  }, []);
  useEffect(() => { reload(); }, [reload]);

  const patch = (p) => setForm((f) => ({ ...f, ...p }));
  const setPart = (key, rows) => setForm((f) => ({ ...f, parts: { ...f.parts, [key]: rows } }));

  const search = async (e) => {
    e?.preventDefault();
    const serial = searchSerial.trim().toUpperCase();
    if (!EQUIPMENT_SERIAL_RE.test(serial)) return showToast("Informe o número de série com 6 dígitos.");
    setSearching(true);
    try {
      const rec = await findWarrantyBySerial(serial);
      setForm(rec ? fromRecord(rec) : emptyForm(serial));
    } catch (err) {
      showToast(err.message);
    } finally {
      setSearching(false);
    }
  };

  const openFromList = (rec) => {
    setSearchSerial(rec.serial_number);
    setForm(fromRecord(rec));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancel = () => { setForm(null); setSearchSerial(""); };

  const copyLookupCode = async () => {
    try {
      await navigator.clipboard.writeText(form.lookupCode);
      showToast("Código de acesso copiado.");
    } catch {
      showToast("Não foi possível copiar. Selecione e copie o código manualmente.");
    }
  };

  const save = async (publish) => {
    if (busy || !form) return;
    const { error, payload } = buildPayload(form, publish);
    if (error) return showToast(error);
    setBusy(true);
    try {
      await saveWarranty(payload);
      showToast(publish ? "Publicado no site." : "Alterações salvas.");
      const rec = await findWarrantyBySerial(payload.serialNumber);
      if (rec) { setForm(fromRecord(rec)); setSearchSerial(rec.serial_number); }
      await reload();
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusy(false);
    }
  };

  const togglePublished = async (rec) => {
    try {
      await setWarrantyPublished(rec.id, !rec.published);
      showToast(rec.published ? "Removido da consulta pública." : "Publicado no site.");
      if (form?.id === rec.id) patch({ published: !rec.published });
      await reload();
    } catch (err) { showToast(err.message); }
  };

  const remove = async (rec) => {
    if (!window.confirm(`Excluir o equipamento ${rec.serial_number} e todas as suas peças?`)) return;
    try {
      await deleteWarranty(rec.id);
      showToast("Equipamento excluído.");
      if (form?.id === rec.id) cancel();
      await reload();
    } catch (err) { showToast(err.message); }
  };

  const endISO = form && /^\d{4}-\d{2}-\d{2}$/.test(form.startDate || "") ? addMonthsISO(form.startDate, Number(form.months)) : "";
  const rem = endISO ? remainingTime(endISO) : null;

  const visible = useMemo(() => {
    const q = filter.trim().toUpperCase();
    if (!q) return list || [];
    return (list || []).filter((w) => w.serial_number.includes(q) || w.model.toUpperCase().includes(q));
  }, [list, filter]);

  return (
    <div className="gadm">
      <div className="container">
        {import.meta.env.MODE === "staging" && (
          <div className="g-staging-banner" role="status">
            Ambiente de validação — dados isolados da produção.
          </div>
        )}
        <div className="g-top">
          <div>
            <h1 className="g-title">Painel de Cadastro e Gestão de Garantias</h1>
            <nav className="g-crumbs" aria-label="Você está em">
              <span>Administração</span><span>Garantias</span><span>Novo registro / Edição de equipamento</span>
            </nav>
          </div>
          <div className="g-nav">
            <a href="/admin" className="btn btn--ghost adm-sm" onClick={(e) => { e.preventDefault(); navigate("/admin"); }}>← Catálogos</a>
            <a href="/#inicio" className="btn btn--ghost adm-sm" onClick={(e) => { e.preventDefault(); navigate("/#inicio"); }}>Ver site</a>
            <button type="button" className="btn btn--ghost adm-sm" onClick={() => onLogout().catch((err) => showToast(err.message))}>Sair</button>
          </div>
        </div>

        {/* BUSCAR OU CRIAR */}
        <form className="g-card" onSubmit={search}>
          <h2>Buscar ou criar equipamento</h2>
          <p className="g-sub">Digite o número de série do equipamento para buscar ou iniciar o cadastro.</p>
          <label className="g-label" htmlFor="g-serial">Número de Série (6 dígitos)</label>
          <div className="g-search">
            <div className="g-sn g-sn--lg">
              <SearchIcon size={16} />
              <input id="g-serial" inputMode="numeric" autoComplete="off" maxLength={6} placeholder="012345" value={searchSerial}
                     onChange={(e) => setSearchSerial(e.target.value.replace(/\D/g, "").slice(0, 6))} />
            </div>
            <button type="submit" className="btn btn--accent" disabled={searching}><SearchIcon size={15} />{searching ? "Buscando..." : "Buscar / Cadastrar"}</button>
            {form && (
              <span className="g-chip"><CheckIcon size={14} />{form.id ? `Editando SN: ${form.serial}` : `Novo equipamento SN: ${form.serial}`}</span>
            )}
          </div>
        </form>

        {form && (
          <>
            {/* DADOS GERAIS */}
            <section className="g-card">
              <h2>Dados gerais da garantia</h2>
              <div className="g-grid">
                <div>
                  <label className="g-label" htmlFor="g-model">Modelo <i>*</i></label>
                  <input id="g-model" className="g-input" maxLength={150} placeholder="Ex.: Workstation i7 14ª geração" value={form.model} onChange={(e) => patch({ model: e.target.value })} />
                </div>
                <div>
                  <label className="g-label" htmlFor="g-date">Data de compra conforme NF-e <i>*</i></label>
                  <div className="g-dateWrap">
                    <CalendarIcon size={16} />
                    <input id="g-date" type="date" className="g-input g-input--date" value={form.startDate} onChange={(e) => patch({ startDate: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="g-label" htmlFor="g-months">Tempo de garantia contratada <i>*</i></label>
                  <select id="g-months" className="g-select" value={form.months} onChange={(e) => patch({ months: Number(e.target.value) })}>
                    {WARRANTY_MONTHS.map((m) => <option key={m} value={m}>{monthsLabel(m)}</option>)}
                  </select>
                </div>
                <div>
                  <label className="g-label" htmlFor="g-nfe">Número da NF-e (opcional)</label>
                  <input id="g-nfe" className="g-input" maxLength={30} placeholder="Ex.: 042.819" value={form.nfe} onChange={(e) => patch({ nfe: e.target.value })} />
                </div>
                <div className="g-span2">
                  <span className="g-label">Tempo restante da garantia (calculado automaticamente)</span>
                  <div className="g-remaining" aria-live="polite">
                    <span>{rem ? (rem.expired ? "Garantia expirada" : `${remainingText(rem)} restantes`) : "—"}{endISO && ` (válida até ${formatDateBR(endISO)})`}</span>
                    {rem && <span className={`g-badge ${rem.expired ? "g-badge--off" : "g-badge--ok"}`}>{rem.expired ? "Expirada" : "Ativa / Em vigor"}</span>}
                  </div>
                </div>
              </div>
            </section>

            {/* CÓDIGO PRIVADO PARA CONSULTA PÚBLICA */}
            <section className="g-card">
              <h2>Código de acesso para o cliente</h2>
              <p className="g-sub">Compartilhe este código com o cliente junto do número de série. Ele será solicitado na consulta pública.</p>
              {form.lookupCode ? (
                <div className="g-access-code">
                  <code>{form.lookupCode}</code>
                  <button type="button" className="btn btn--ghost adm-sm" onClick={copyLookupCode}>Copiar código</button>
                </div>
              ) : (
                <p className="g-sub">O código será gerado automaticamente ao salvar o equipamento.</p>
              )}
              <small className="g-access-code__note">A consulta pública só estará disponível quando o equipamento estiver publicado.</small>
            </section>

            {/* COMPONENTES */}
            <section className="g-card">
              <h2>Componentes do equipamento</h2>
              <p className="g-sub">Preencha o número de série de cada peça. Deixe em branco o que o computador não tiver — não aparece na consulta do cliente. Use “Adicionar” quando houver mais de uma peça do mesmo tipo.</p>
              <div className="g-parts">
                {PART_TYPES.map(({ key, label }) => (
                  <PartCell key={key} type={key} label={label} rows={form.parts[key]} onChange={(rows) => setPart(key, rows)} />
                ))}
              </div>
            </section>
          </>
        )}

        {/* LISTA */}
        <section className="g-card">
          <div className="g-listhead">
            <h2>Equipamentos cadastrados {list && <small>({list.length})</small>}</h2>
            <input className="g-input g-filter" type="search" placeholder="Filtrar por série ou modelo" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filtrar equipamentos" />
          </div>
          {listError && <p className="g-error" role="alert">{listError} <button type="button" className="g-add" onClick={reload}>Tentar novamente</button></p>}
          {list === null && <p className="g-sub">A carregar...</p>}
          {list && !visible.length && !listError && <p className="g-sub">{filter ? "Nada encontrado." : "Ainda não há equipamentos cadastrados."}</p>}
          {visible.map((w) => {
            const r = remainingTime(w.warranty_end_date);
            return (
              <div className="g-item" key={w.id}>
                <div className="g-item__main">
                  <b>SN {w.serial_number}</b>
                  <span>{w.model}</span>
                  <small>Compra {formatDateBR(w.warranty_start_date)} · {w.warranty_months} meses · até {formatDateBR(w.warranty_end_date)} · {(w.components || []).length} peça(s)</small>
                </div>
                <div className="g-item__tags">
                  <span className={`g-badge ${r.expired ? "g-badge--off" : "g-badge--ok"}`}>{r.expired ? "Expirada" : "Ativa"}</span>
                  <span className={`g-badge ${w.published ? "g-badge--pub" : "g-badge--draft"}`}>{w.published ? "Publicado" : "Rascunho"}</span>
                </div>
                <div className="g-item__btns">
                  <button type="button" className="btn btn--ghost adm-sm" onClick={() => openFromList(w)}>Editar</button>
                  <button type="button" className="btn btn--ghost adm-sm" onClick={() => togglePublished(w)}>{w.published ? "Despublicar" : "Publicar"}</button>
                  <button type="button" className="btn btn--ghost adm-sm g-danger" onClick={() => remove(w)}>Excluir</button>
                </div>
              </div>
            );
          })}
        </section>
      </div>

      {form && (
        <div className="g-footer">
          <div className="container g-footer__in">
            <button type="button" className="btn btn--ghost" onClick={cancel} disabled={busy}>Cancelar</button>
            <span className="g-hint"><ShieldIcon size={15} />{form.published ? "Publicado: clientes já veem este equipamento." : "Rascunho: só aparece para clientes depois de publicar."}</span>
            <div className="g-footer__btns">
              <button type="button" className="btn btn--accent" onClick={() => save(false)} disabled={busy}>{busy ? "Salvando..." : "Salvar alterações"}</button>
              <button type="button" className="btn btn--accent" onClick={() => save(true)} disabled={busy}><CheckIcon size={15} />Publicar no site</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminGarantias() {
  return <AdminGate title="Administração de garantias">{({ onLogout }) => <Panel onLogout={onLogout} />}</AdminGate>;
}
