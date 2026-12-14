import { useState, useEffect } from "react";
import { getWarrantyBySerial } from "../services/warranties";
import {
  AlertIcon, BoardIcon, CaseIcon, CheckIcon, CpuIcon, DesktopIcon, DiscIcon, DotsIcon,
  DriveIcon, GpuIcon, MemoryIcon, PowerIcon, SearchIcon, ShieldIcon, SsdIcon, WifiIcon,
} from "../components/ui/Icons";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { COMPANY } from "../data/site";
import { formatDateBR, monthsLabel, remainingTime, remainingText } from "../utils/warranty";

export default function ConsultaGarantia() {
  const [serial, setSerial] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [countdown, setCountdown] = useState(null);

  // Contagem regressiva em tempo real (relógio do servidor como referência)
  useEffect(() => {
    if (!result) return undefined;
    const offset = result.server_now ? new Date(result.server_now).getTime() - Date.now() : 0;
    const tick = () => setCountdown(remainingTime(result.warranty_end_date, new Date(Date.now() + offset)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [result]);

  const handleSearch = async (e) => {
    e.preventDefault();
    
    const cleanSerial = serial.trim().toUpperCase();
    
    if (!cleanSerial) {
      setError("Digite o número de série do equipamento");
      return;
    }

    if (cleanSerial.length < 4) {
      setError("Número de série deve ter pelo menos 4 caracteres");
      return;
    }

    const cleanAccessCode = accessCode.trim().toUpperCase();
    if (!/^[0-9A-F]{32}$/.test(cleanAccessCode)) {
      setError("Informe o código de acesso de 32 caracteres recebido com o equipamento.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const data = await getWarrantyBySerial(cleanSerial, cleanAccessCode);
      
      if (!data) {
        setError("Não encontramos uma garantia com esses dados. Confira a série e o código de acesso.");
        return;
      }

      setResult(data);
    } catch (err) {
      setError("Erro ao consultar garantia. Tente novamente em alguns instantes.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSerial("");
    setAccessCode("");
    setResult(null);
    setError("");
    setCountdown(null);
  };

  return (
    <div className="catalog-page">
      <Header />
      
      <main className="warranty-public-page">
        {/* Breadcrumb */}
        <div className="warranty-breadcrumb dark-zone" style={{ padding: "20px 0 12px" }}>
          <div className="container">
            <p style={{ fontSize: 13, color: "var(--text-invert-muted)", margin: 0 }}>
              Início &gt; Suporte &gt; <span style={{ color: "var(--text-invert)" }}>Consulta de Garantia</span>
            </p>
          </div>
        </div>

        <section className="dark-zone" style={{ paddingTop: 32, paddingBottom: result ? 48 : 80 }}>
          <div className="container">
            {/* Header com título e contatos */}
            <div className="warranty-public-header">
              <h1 style={{ fontSize: 42, fontWeight: 800, color: "var(--text-invert)", margin: 0, lineHeight: 1.1 }}>
                Consulta de Garantia
              </h1>
            </div>

            {/* Barra de Contatos */}
            <div className="warranty-contact-bar">
              <div className="contact-item">
                <span style={{ fontSize: 13, color: "var(--text-invert-muted)" }}>Suporte Técnico:</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-invert)", marginLeft: 6 }}>
                  {COMPANY.phone}
                </span>
              </div>
              <span style={{ color: "var(--dark-line)", margin: "0 16px" }}>|</span>
              <div className="contact-item">
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-invert)" }}>
                  suporte@fulltechequipamentos.com.br
                </span>
              </div>
            </div>

            {!result ? (
              <div className="warranty-search-card">
                <h2 style={{ fontSize: 18, fontWeight: 700, color: "var(--text-invert)", marginBottom: 10, textAlign: "center" }}>
                  CONSULTE A GARANTIA DO SEU EQUIPAMENTO
                </h2>
                <p style={{ fontSize: 13.5, color: "var(--text-invert-muted)", marginBottom: 24, textAlign: "center" }}>
                  Informe o número de série e o código de acesso fornecido para consultar a garantia do equipamento.
                </p>

                <form onSubmit={handleSearch}>
                  <label style={{ 
                    display: "block", 
                    fontSize: 12, 
                    fontWeight: 600,
                    color: "var(--text-invert-muted)", 
                    marginBottom: 10,
                    textTransform: "uppercase",
                    letterSpacing: ".06em"
                  }}>
                    Digite o número de série (Ex.: 012345)
                  </label>
                  
                  <div className="warranty-search-input-group">
                    <SearchIcon size={20} style={{ color: "var(--accent)" }} />
                    <input
                      type="text"
                      value={serial}
                      onChange={(e) => setSerial(e.target.value.toUpperCase())}
                      placeholder="012345"
                      maxLength={30}
                      disabled={loading}
                      style={{
                        flex: 1,
                        background: "none",
                        border: 0,
                        padding: "16px 12px",
                        fontSize: 20,
                        fontWeight: 600,
                        fontFamily: "var(--font-mono)",
                        color: "var(--ink)",
                        outline: "none",
                        letterSpacing: ".08em"
                      }}
                    />
                    {serial && (
                      <span style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color: "#10b981",
                        textTransform: "uppercase",
                        letterSpacing: ".06em",
                        marginLeft: "auto",
                        paddingLeft: 12
                      }}>
                        <CheckIcon size={14} />
                        Equipamento Identificado
                      </span>
                    )}
                  </div>

                  <label htmlFor="warranty-access-code" style={{
                    display: "block",
                    fontSize: 12,
                    fontWeight: 600,
                    color: "var(--text-invert-muted)",
                    marginTop: 18,
                    marginBottom: 10,
                    textTransform: "uppercase",
                    letterSpacing: ".06em"
                  }}>
                    Código de acesso do equipamento
                  </label>
                  <input
                    id="warranty-access-code"
                    className="warranty-access-code"
                    type="text"
                    inputMode="text"
                    autoComplete="off"
                    spellCheck="false"
                    maxLength={32}
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value.replace(/[^0-9a-f]/gi, "").slice(0, 32).toUpperCase())}
                    disabled={loading}
                    placeholder="32 caracteres"
                    aria-describedby="warranty-access-code-help"
                  />
                  <p id="warranty-access-code-help" className="warranty-access-code-help">
                    Use o código fornecido junto com os dados do equipamento.
                  </p>
                  
                  {error && (
                    <div style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      background: "rgba(220, 38, 38, 0.1)",
                      border: "1px solid rgba(220, 38, 38, 0.3)",
                      color: "#ff6b6b",
                      borderRadius: "var(--radius)",
                      padding: "12px 16px",
                      fontSize: 13,
                      marginTop: 16
                    }}>
                      <AlertIcon size={16} />
                      <span>{error}</span>
                    </div>
                  )}

                  <button 
                    type="submit" 
                    className="btn btn--accent" 
                    disabled={loading}
                    style={{ 
                      width: "100%", 
                      marginTop: 20,
                      padding: "16px",
                      fontSize: 13,
                      letterSpacing: ".12em"
                    }}
                  >
                    {loading ? "Consultando..." : "CONSULTAR"}
                  </button>
                </form>
              </div>
            ) : (
              <div className="warranty-result-public">
                <div className="warranty-result-cols">
                  {/* Coluna Esquerda: Status da Garantia */}
                  <div className="warranty-status-col">
                    <div className="status-section-header">
                      <ShieldIcon size={18} />
                      <span>INFORMAÇÕES DE COBERTURA</span>
                    </div>

                    <div className="info-block">
                      <span className="info-label">Data de compra conforme NF-e</span>
                      <span className="info-value">
                        {formatDateBR(result.warranty_start_date)}
                      </span>
                    </div>

                    <div className="info-block">
                      <span className="info-label">Tempo de garantia contratada</span>
                      <span className="info-value">
                        {monthsLabel(result.warranty_months)}
                      </span>
                    </div>

                    <div className="info-block info-block--remaining">
                      <span className="info-label">Tempo restante de garantia</span>
                      {(countdown && !countdown.expired) ? (
                        <div style={{ marginTop: 12 }}>
                          <div className="status-badge-active">
                            <CheckIcon size={16} /> GARANTIA ATIVA
                          </div>
                          <div className="countdown-bar-wrapper">
                            <span className="countdown-text">
                              RESTAM {remainingText(countdown).toUpperCase()}
                            </span>
                            <div className="progress-bar-wrapper">
                              <div
                                className="progress-bar-fill"
                                style={{ width: `${Math.max(2, Math.min(100, (countdown.totalDays / (result.warranty_months * 30.44)) * 100))}%` }}
                              />
                            </div>
                            <span className="countdown-subtext">
                              Cobertura ativa até {formatDateBR(result.warranty_end_date)}
                            </span>
                          </div>
                          <div className="revision-note" aria-label="Tempo restante da garantia">
                            <div className="revision-note__unit">
                              <strong>{String(countdown.totalDays).padStart(2, "0")}</strong>
                              <span>Dias</span>
                            </div>
                            <div className="revision-note__unit">
                              <strong>{String(countdown.hours).padStart(2, "0")}</strong>
                              <span>Horas</span>
                            </div>
                            <div className="revision-note__unit">
                              <strong>{String(countdown.minutes).padStart(2, "0")}</strong>
                              <span>Minutos</span>
                            </div>
                            <div className="revision-note__unit">
                              <strong>{String(countdown.seconds).padStart(2, "0")}</strong>
                              <span>Segundos</span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="status-badge-expired">
                          <AlertIcon size={16} /> GARANTIA EXPIRADA
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Coluna Direita: Componentes */}
                  <div className="warranty-components-col">
                    <div className="components-section-header">
                      <DesktopIcon size={18} />
                      <span>COMPONENTES DO EQUIPAMENTO</span>
                    </div>
                    <p className="components-subtitle">
                      Componentes homologados na montagem do equipamento
                    </p>

                    {result.components && result.components.length > 0 ? (
                      <div className="components-list-public">
                        {result.components.map((comp, index) => {
                          const ComponentIcon = getComponentIcon(comp.type);
                          return (
                            <div key={`${comp.type}-${index}`} className="component-item-public">
                              <div className="component-icon-public">
                                <ComponentIcon size={22} />
                              </div>
                              <div className="component-details-public">
                                <span className="component-name-public">{comp.name}</span>
                              </div>
                              <div className="component-status-public">
                                {(countdown && !countdown.expired) ? (
                                  <span className="status-tag-active"><CheckIcon size={14} />Em garantia</span>
                                ) : (
                                  <span className="status-tag-expired"><AlertIcon size={14} />Sem garantia</span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p style={{ color: "var(--text-invert-muted)", textAlign: "center", padding: 32, fontSize: 14 }}>
                        Nenhum componente vinculado a este equipamento.
                      </p>
                    )}
                  </div>
                </div>

                {/* Footer com ações */}
                <div className="warranty-result-footer">
                  <p style={{ fontSize: 14, color: "var(--text-invert-muted)", marginBottom: 20, textAlign: "center" }}>
                    Dúvidas sobre sua garantia? Abra um chamado no nosso suporte.
                  </p>
                  <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
                    <button 
                      type="button" 
                      className="btn btn--ghost" 
                      onClick={handleReset}
                    >
                      Nova Consulta
                    </button>
                    <a 
                      href="/#suporte" 
                      className="btn btn--accent"
                    >
                      ABRIR CHAMADO TÉCNICO
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

const COMPONENT_ICONS = {
  processador: CpuIcon,
  placa_mae: BoardIcon,
  memoria: MemoryIcon,
  ssd: SsdIcon,
  hdd: DriveIcon,
  wifi: WifiIcon,
  placa_video: GpuIcon,
  dvd: DiscIcon,
  gabinete: CaseIcon,
  fonte: PowerIcon,
  outros: DotsIcon,
};

function getComponentIcon(type) {
  return COMPONENT_ICONS[type] || DotsIcon;
}
