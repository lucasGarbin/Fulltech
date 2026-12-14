/* Se a imagem ainda não existir em /public/assets, esconde-a
   e o fundo/placeholder do contentor permanece visível. */
export function hideOnError(e) {
  e.currentTarget.style.display = "none";
}

/* Sanitização básica de input (remove tags HTML e scripts) */
export function sanitizeInput(input) {
  if (typeof input !== "string") return input;
  
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "")
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, "")
    .replace(/javascript:/gi, "")
    .trim();
}
