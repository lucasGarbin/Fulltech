import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

function normalizedUrl(value) {
  try {
    return new URL(value).origin.toLowerCase();
  } catch {
    return "";
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  if (mode === "staging") {
    const stagingUrl = env.VITE_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
    const stagingKey = env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    const productionUrl = env.SUPABASE_PRODUCTION_URL || process.env.SUPABASE_PRODUCTION_URL;

    if (!stagingUrl || !stagingKey || !productionUrl) {
      throw new Error(
        "Ambiente de validação incompleto. Configure VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY e SUPABASE_PRODUCTION_URL."
      );
    }

    const stagingOrigin = normalizedUrl(stagingUrl);
    const productionOrigin = normalizedUrl(productionUrl);
    if (!stagingOrigin || !productionOrigin) {
      throw new Error("Bloqueado: configure URLs válidas para os ambientes de validação e produção.");
    }

    if (stagingOrigin === productionOrigin) {
      throw new Error("Bloqueado: o ambiente de validação não pode usar o Supabase de produção.");
    }
  }

  return {
    plugins: [react()],
  };
});
