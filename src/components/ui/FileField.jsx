import { useEffect, useRef } from "react";
import { PaperclipIcon, CheckIcon, CloseIcon } from "./Icons";
import { MAX_ATTACHMENT_BYTES } from "../../services/email";

const ACCEPT = ["png", "jpg", "jpeg", "pdf", "zip", "rar", "txt"];
const fmt = (n) => (n < 1048576 ? Math.round(n / 1024) + " KB" : (n / 1048576).toFixed(1) + " MB");

/* O input mantém o ficheiro real no formulário; o nome pode ser lido no envio. */
export default function FileField({
  label,
  file,
  error,
  onFile,
  name = "nota",
  accept = ACCEPT.map((ext) => `.${ext}`).join(","),
  maxSize = MAX_ATTACHMENT_BYTES / 1048576,
}) {
  const inputRef = useRef(null);
  const extensions = accept
    .split(",")
    .map((value) => value.trim().replace(/^\./, "").toLowerCase())
    .filter(Boolean);
  const maxBytes = maxSize * 1048576;

  /* Quando o ficheiro é removido ou o formulário é limpo, esvazia o input */
  useEffect(() => {
    if (!file && inputRef.current) inputRef.current.value = "";
  }, [file]);

  const handle = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const ext = f.name.split(".").pop().toLowerCase();
    if (!extensions.includes(ext)) {
      e.target.value = "";
      onFile(null, `Formato .${ext} não permitido (use: ${extensions.map((value) => `.${value}`).join(", ")})`);
      return;
    }
    if (f.size > maxBytes) {
      e.target.value = "";
      onFile(null, `Ficheiro excede ${fmt(maxBytes)}.`);
      return;
    }
    onFile({ name: f.name, size: f.size }, null);
  };

  return (
    <div className="field field--full">
      <label>{label}</label>
      <input ref={inputRef} type="file" name={name} hidden accept={accept} onChange={handle} />
      <button type="button" className="file-drop" onClick={() => inputRef.current.click()}>
        <PaperclipIcon size={20} />
        <span>
          <b>{file ? file.name : label}</b>
        </span>
      </button>
      {file && (
        <div className="file-chip">
          <CheckIcon size={15} />
          {file.name}
          <small>{fmt(file.size)}</small>
          <button type="button" aria-label="Remover anexo" onClick={() => onFile(null, null)}>
            <CloseIcon size={14} />
          </button>
        </div>
      )}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
