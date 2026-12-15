import type { NextConfig } from "next";

/**
 * Cabeceras de seguridad (modelo de amenazas AM-04 y AM-18; OWASP ASVS V14.4).
 * La política CSP estricta con nonce se agrega cuando haya scripts propios en el cliente (F6-T04); por ahora
 * se bloquean el enmarcado, la detección de tipo y los permisos de hardware que la aplicación no usa.
 */
const SECURITY_HEADERS = [
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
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
