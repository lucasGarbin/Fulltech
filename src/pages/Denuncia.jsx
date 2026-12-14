import { useState } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import Field from "../components/ui/Field";
import FileField from "../components/ui/FileField";
import { ShieldIcon, CheckIcon, AlertIcon, LockIcon, UserIcon } from "../components/ui/Icons";
import { validateText, validateEmail, validatePhone, formatPhone } from "../utils/validators";
import { sanitizeInput } from "../utils/helpers";
import { showToast } from "../utils/toast";

const CATEGORIES = [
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
];

export default function Denuncia() {
  const [reportType, setReportType] = useState(""); // "anonima" ou "identificada"
  const [category, setCategory] = useState("");
  const [date, setDate] = useState("");
  const [description, setDescription] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [file, setFile] = useState(null);
  const [fileErr, setFileErr] = useState(null);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);

  const validate = () => {
    const errs = {};

    if (!reportType) errs.reportType = "Selecione o tipo de relato";
    if (!category) errs.category = "Selecione a categoria da irregularidade";
    if (!date) errs.date = "Informe a data aproximada do ocorrido";
    
    const descErr = validateText(20)(description);
    if (descErr) errs.description = descErr;

    if (reportType === "identificada") {
      const nameErr = validateText(3)(name);
      if (nameErr) errs.name = nameErr;
      
      const emailErr = validateEmail(email);
      if (emailErr) errs.email = emailErr;
      
      const phoneErr = validatePhone(phone);
      if (phoneErr) errs.phone = phoneErr;
    }

    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const errs = validate();
    setErrors(errs);

    if (Object.keys(errs).length > 0) {
      showToast("Verifique os campos destacados", "error");
      return;
    }

    setSending(true);

    try {
      const formData = new FormData();
      formData.append("reportType", reportType);
      formData.append("category", category);
      formData.append("date", date);
      formData.append("description", sanitizeInput(description));

      if (reportType === "identificada") {
        formData.append("name", sanitizeInput(name));
        formData.append("email", email.trim());
        formData.append("phone", phone.replace(/\D/g, ""));
      }

      if (file) {
        formData.append("evidence", file);
      }

      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
      const response = await fetch(`${API_URL}/api/denuncia`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(data.message || "Erro ao enviar denúncia");
      }

      setSuccess(true);
      showToast("Denúncia enviada com sucesso", "success");
    } catch (err) {
      showToast(err.message || "Erro ao enviar denúncia. Tente novamente.", "error");
      console.error(err);
    } finally {
      setSending(false);
    }
  };

  const handleReset = () => {
    setReportType("");
    setCategory("");
    setDate("");
    setDescription("");
    setName("");
    setEmail("");
    setPhone("");
    setFile(null);
    setFileErr(null);
    setErrors({});
    setSuccess(false);
  };

  return (
    <div className="catalog-page">
      <Header />
      <main className="report-page">
        <section className="dark-zone" style={{ paddingTop: 120, paddingBottom: 80 }}>
          <div className="container">
            <div className="report-header">
              <ShieldIcon size={48} style={{ color: "#dc2626" }} />
              <h1 className="section-title" style={{ color: "var(--text-invert)", marginTop: 16 }}>
                Canal de Integridade e Denúncias
              </h1>
              <p style={{ color: "var(--text-invert-muted)", maxWidth: 700, margin: "16px auto 0", lineHeight: 1.7 }}>
                Este espaço é destinado ao relato seguro e confidencial de condutas que
                possam violar nossos princípios éticos, diretrizes anticorrupção ou normas
                aplicáveis. Todos os envios são tratados com sigilo e seriedade.
              </p>
            </div>

            {!success ? (
              <div className="report-form-container">
                <form onSubmit={handleSubmit} className="report-form">
                  {/* Seletor de Tipo de Relato */}
                  <div className="report-type-selector">
                    <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16, color: "var(--text-invert)" }}>
                      Tipo de Relato *
                    </h3>
                    <div className="report-type-options">
                      <label className={`report-type-option ${reportType === "anonima" ? "active" : ""}`}>
                        <input
                          type="radio"
                          name="reportType"
                          value="anonima"
                          checked={reportType === "anonima"}
                          onChange={(e) => setReportType(e.target.value)}
                        />
                        <div className="option-content">
                          <span className="option-icon"><LockIcon size={28} /></span>
                          <span className="option-title">Denúncia Anônima</span>
                          <span className="option-desc">
                            Seus dados não serão solicitados nem armazenados
                          </span>
                        </div>
                      </label>
                      <label className={`report-type-option ${reportType === "identificada" ? "active" : ""}`}>
                        <input
                          type="radio"
                          name="reportType"
                          value="identificada"
                          checked={reportType === "identificada"}
                          onChange={(e) => setReportType(e.target.value)}
                        />
                        <div className="option-content">
                          <span className="option-icon"><UserIcon size={28} /></span>
                          <span className="option-title">Denúncia Identificada</span>
                          <span className="option-desc">
                            Informe seus dados para possível contato
                          </span>
                        </div>
                      </label>
                    </div>
                    {errors.reportType && (
                      <p className="field-error" style={{ marginTop: 8 }}>
                        <AlertIcon size={16} style={{ verticalAlign: "middle", marginRight: 6 }} />
                        {errors.reportType}
                      </p>
                    )}
                  </div>

                  {reportType && (
                    <>
                      {/* Dados de Identificação (apenas se identificada) */}
                      {reportType === "identificada" && (
                        <div className="report-section">
                          <h3 className="section-subtitle">Seus Dados</h3>
                          <div className="form-grid">
                            <Field
                              label="Nome Completo"
                              value={name}
                              onChange={setName}
                              error={errors.name}
                              required
                              placeholder="Seu nome"
                            />
                            <Field
                              label="E-mail"
                              type="email"
                              value={email}
                              onChange={setEmail}
                              error={errors.email}
                              required
                              placeholder="seu@email.com"
                            />
                            <Field
                              label="Telefone"
                              type="tel"
                              value={phone}
                              onChange={(v) => setPhone(formatPhone(v))}
                              error={errors.phone}
                              required
                              placeholder="(49) 00000-0000"
                              maxLength={16}
                            />
                          </div>
                        </div>
                      )}

                      {/* Dados do Relato */}
                      <div className="report-section">
                        <h3 className="section-subtitle">Informações do Relato</h3>
                        <div className="form-grid">
                          <div className="field">
                            <label htmlFor="category">
                              Categoria da Irregularidade *
                            </label>
                            <select
                              id="category"
                              value={category}
                              onChange={(e) => setCategory(e.target.value)}
                              className={errors.category ? "invalid" : ""}
                            >
                              <option value="">Selecione uma categoria</option>
                              {CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>
                            {errors.category && (
                              <span className="field-error">{errors.category}</span>
                            )}
                          </div>

                          <Field
                            label="Data Aproximada do Ocorrido"
                            type="date"
                            value={date}
                            onChange={setDate}
                            error={errors.date}
                            required
                          />
                        </div>

                        <Field
                          label="Descrição Detalhada do Relato"
                          textarea
                          full
                          value={description}
                          onChange={setDescription}
                          error={errors.description}
                          required
                          placeholder="Descreva em detalhes o ocorrido: o que aconteceu, onde, quando, quem estava envolvido, se há testemunhas, etc. Quanto mais informações você fornecer, melhor poderemos investigar."
                          rows={8}
                        />

                        <FileField
                          label="Anexar Evidências (opcional)"
                          file={file}
                          error={fileErr}
                          onFile={(f, e) => {
                            setFile(f);
                            setFileErr(e);
                          }}
                          accept=".pdf,.png,.jpg,.jpeg,.zip,.rar"
                          maxSize={5}
                        />
                      </div>

                      {/* Aviso de Confidencialidade */}
                      <div className="report-disclaimer">
                        <ShieldIcon size={20} style={{ color: "#10b981", flexShrink: 0 }} />
                        <div>
                          <p style={{ fontWeight: 600, marginBottom: 6 }}>
                            Garantia de Confidencialidade
                          </p>
                          <p>
                            Todos os relatos são tratados com sigilo absoluto. A identidade
                            de denunciantes identificados é protegida e não há qualquer tipo de
                            retaliação contra quem relata de boa-fé.
                          </p>
                        </div>
                      </div>

                      {/* Botões */}
                      <div className="form-actions" style={{ justifyContent: "center", gap: 16 }}>
                        <button
                          type="submit"
                          className="btn btn--accent"
                          disabled={sending}
                          style={{ minWidth: 200 }}
                        >
                          {sending ? "Enviando..." : "ENVIAR DENÚNCIA"}
                        </button>
                        <button
                          type="button"
                          className="btn btn--ghost report-cancel"
                          onClick={() => (window.location.href = "/#empresa")}
                          disabled={sending}
                        >
                          Cancelar
                        </button>
                      </div>
                    </>
                  )}
                </form>
              </div>
            ) : (
              <div className="report-success">
                <div className="success-icon">
                  <CheckIcon size={32} />
                </div>
                <h2>Denúncia Enviada com Sucesso</h2>
                <p>
                  Recebemos seu relato e ele será analisado com o devido sigilo e seriedade
                  pela equipe responsável. Agradecemos por contribuir para um ambiente mais
                  ético e transparente.
                </p>
                {reportType === "identificada" && (
                  <p style={{ fontSize: 14, color: "var(--text-invert-muted)", marginTop: 16 }}>
                    Caso seja necessário, entraremos em contato através do e-mail informado.
                  </p>
                )}
                <div style={{ marginTop: 32 }}>
                  <button
                    type="button"
                    className="btn btn--outline"
                    onClick={handleReset}
                  >
                    Novo Relato
                  </button>
                  <button
                    type="button"
                    className="btn btn--accent"
                    onClick={() => (window.location.href = "/#empresa")}
                    style={{ marginLeft: 12 }}
                  >
                    Voltar ao Site
                  </button>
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
