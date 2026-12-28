import type { NextConfig } from "next";

const isDev = process.env["NODE_ENV"] === "development";

/**
 * Política de seguridad de contenido (AM-04, AM-18; OWASP ASVS V14.4). Todo se sirve desde el mismo origen (las
 * fuentes las aloja next/font), el navegador solo habla con la web (nunca con la API) y no hay imágenes externas.
 *
 * ⚠ Pendiente: `script-src` lleva 'unsafe-inline' porque Next inserta scripts en línea para hidratar y transmitir
 * el contenido, y la alternativa con nonce exige renderizado dinámico en todas las páginas, incompatible con el
 * prerenderizado parcial (cacheComponents). Se revisará con SRI (`experimental.sri`) o nonces cuando haya
 * despliegue. Mitigan mientras tanto: React escapa todo texto del pliego y del modelo (RNF-026), no se usa
 * `dangerouslySetInnerHTML` y `connect-src`/`form-action` impiden enviar datos a otros orígenes.
 */
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "frame-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

/** Cabeceras de seguridad de todas las respuestas. */
const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

// La imagen de contenedor (Dockerfile, etapa «web») pide la salida autónoma: un servidor mínimo con solo las
// dependencias que usa. En desarrollo y en el CI se mantiene `next start` (la salida autónoma lo desaconseja).
const standalone = process.env["NEXT_OUTPUT"] === "standalone";

const nextConfig: NextConfig = {
  ...(standalone ? { output: "standalone" as const } : {}),
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // El paquete de dominio se publica como TypeScript fuente dentro del monorepo.
  transpilePackages: ["@licita/domain"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
};

export default nextConfig;
