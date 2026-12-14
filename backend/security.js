/* Middleware de segurança: headers HTTP e proteções adicionais */

export function securityHeaders(req, res, next) {
  // Previne MIME sniffing
  res.setHeader("X-Content-Type-Options", "nosniff");
  
  // Previne clickjacking
  res.setHeader("X-Frame-Options", "DENY");
  
  // Proteção XSS (browsers antigos)
  res.setHeader("X-XSS-Protection", "1; mode=block");
  
  // Force HTTPS em produção
  if (process.env.NODE_ENV === "production") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  
  // Content Security Policy básico
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'", // React precisa de unsafe-inline em dev
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https:",
    "connect-src 'self' https://*.supabase.co",
    "frame-ancestors 'none'",
  ].join("; ");
  
  res.setHeader("Content-Security-Policy", csp);
  
  next();
}

/* Sanitização adicional para texto livre (remove tags HTML perigosas) */
export function sanitizeInput(input) {
  if (typeof input !== "string") return input;
  
  // Remove tags HTML completamente (proteção extra além do escapeHtml)
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "") // Remove scripts
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "") // Remove iframes
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, "") // Remove event handlers (onclick, etc)
    .replace(/javascript:/gi, "") // Remove javascript: URLs
    .trim();
}

/* Valida se um número de série parece legítimo (alfanumérico básico) */
export function validateSerialNumber(serial) {
  if (!serial || typeof serial !== "string") return false;
  // 4-30 caracteres alfanuméricos, hífens e underscores permitidos
  return /^[A-Z0-9_-]{4,30}$/i.test(serial.trim());
}

/* Rate limiter customizado para consultas de garantia (evita scraping em massa) */
import rateLimit from "express-rate-limit";

export const warrantyQueryLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutos
  limit: 15, // 15 consultas por IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { 
    ok: false, 
    message: "Muitas consultas de garantia em pouco tempo. Aguarde alguns minutos." 
  },
});

/* Rate limiter para denúncias (previne spam) */
export const reportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  limit: 3, // 3 denúncias por hora por IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { 
    ok: false, 
    message: "Limite de denúncias atingido. Aguarde antes de enviar uma nova." 
  },
});
