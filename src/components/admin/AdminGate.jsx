import { useEffect, useState } from "react";
import { navigate } from "../../hooks/useRoute";
import Field from "../ui/Field";
import { getAdminSession, login, logout, errorText } from "../../services/catalogos";

/* Exige sessão de administrador (mesmo login do painel de catálogos).
   A proteção real dos dados é o RLS no Supabase; isto só decide o que mostrar. */
function Login({ title, onLogin, initialError = "" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!email.trim() || !password) return setError("Informe o e-mail e a senha.");
    setBusy(true);
    try {
      await login(email.trim(), password);
      onLogin();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <div className="adm">
      <div className="adm-card adm-card--pad adm-login">
        <h1 className="adm-h">{title}</h1>
        <form onSubmit={submit} noValidate>
          <Field id="gate-email" name="email" type="email" label="E-mail" required autoComplete="username"
                 value={email} onChange={(v) => { setEmail(v); setError(""); }} />
          <Field id="gate-password" name="password" type="password" label="Senha de acesso" required autoComplete="current-password"
                 value={password} onChange={(v) => { setPassword(v); setError(""); }} />
          {error && <p className="adm-error" role="alert">{error}</p>}
          <div className="form-actions" style={{ marginTop: 18 }}>
            <button type="submit" className="btn btn--solid" disabled={busy}>{busy ? "A entrar..." : "Entrar"}</button>
            <a href="/#inicio" className="btn btn--outline" onClick={(e) => { e.preventDefault(); navigate("/#inicio"); }}>Voltar ao site</a>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminGate({ title, children }) {
  const [auth, setAuth] = useState({ loading: true, authed: false, error: "" });

  useEffect(() => {
    let active = true;
    getAdminSession()
      .then((authed) => active && setAuth({ loading: false, authed, error: "" }))
      .catch((err) => active && setAuth({ loading: false, authed: false, error: errorText(err) }));
    return () => { active = false; };
  }, []);

  if (auth.loading) {
    return <div className="adm"><div className="adm-card adm-card--pad adm-login"><h1 className="adm-h">A verificar acesso...</h1></div></div>;
  }
  if (!auth.authed) {
    return <Login title={title} initialError={auth.error} onLogin={() => setAuth({ loading: false, authed: true, error: "" })} />;
  }
  return children({
    onLogout: async () => {
      await logout();
      setAuth({ loading: false, authed: false, error: "" });
    },
  });
}
