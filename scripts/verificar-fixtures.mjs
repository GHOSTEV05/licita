#!/usr/bin/env node
// Verifica que los fixtures del repositorio no contengan datos personales (ADR-0021).
// Revisa todos los .json de fixtures/ en busca de correos, cédulas, cuentas bancarias,
// teléfonos y campos sensibles. Sale con código 1 si encuentra algo.
// Uso: node scripts/verificar-fixtures.mjs [directorio]   (por defecto: fixtures)
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2] ?? "fixtures";

// Nombres de campo que nunca deben aparecer con valor real en un fixture.
const SENSITIVE_FIELD =
  /(nombre_del_(proveedor|adjudicador)|nit_del_proveedor|codigoproveedor|c[eé]dula|documento_(del_)?(proveedor|representante|persona)|g[eé]nero|cuenta|banco|correo|email|tel[eé]fono|celular|direcci[oó]n_(del_)?proveedor)/i;
const PLACEHOLDER = /^(\[REDACTADO\]|No Definido|No definido|No Aplica|No Adjudicado|)$/;

// Patrones en cualquier valor de texto.
const VALUE_PATTERNS = [
  { name: "correo electrónico", re: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i },
  {
    name: "cédula con prefijo",
    re: /\b(C\.?\s?C\.?|c[eé]dula( de ciudadan[ií]a)?)\s*(No\.?|n[uú]mero)?\s*[:#]?\s*\d[\d.]{5,}/i,
  },
  { name: "cuenta bancaria", re: /\bcuenta\s+(de\s+)?(ahorros|corriente)\b/i },
  { name: "celular colombiano", re: /(?<!\d)3\d{2}[\s-]?\d{3}[\s-]?\d{4}(?!\d)/ },
];

function* jsonFiles(path) {
  for (const entry of readdirSync(path)) {
    const full = join(path, entry);
    if (statSync(full).isDirectory()) yield* jsonFiles(full);
    else if (entry.endsWith(".json")) yield full;
  }
}

function* walk(value, keyPath = "") {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) yield* walk(value[i], `${keyPath}[${i}]`);
  } else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) yield* walk(v, keyPath ? `${keyPath}.${k}` : k);
  } else {
    yield [keyPath, value];
  }
}

const findings = [];
for (const file of jsonFiles(dir)) {
  const data = JSON.parse(readFileSync(file, "utf8"));
  for (const [keyPath, value] of walk(data)) {
    const field = keyPath
      .split(".")
      .pop()
      .replace(/\[\d+\]$/, "");
    const text = value == null ? "" : String(value);
    if (SENSITIVE_FIELD.test(field) && !PLACEHOLDER.test(text)) {
      findings.push(`${file} ${keyPath}: campo sensible con valor sin redactar`);
    }
    // Las URL de SECOP llevan identificadores numéricos largos: no se revisan con los patrones de texto.
    if (/^https?:\/\//.test(text)) continue;
    for (const { name, re } of VALUE_PATTERNS) {
      if (re.test(text)) findings.push(`${file} ${keyPath}: posible ${name}`);
    }
  }
}

if (findings.length) {
  console.error(`Fixtures con posibles datos personales (${findings.length}):`);
  for (const f of findings) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`OK: fixtures de «${dir}» sin datos personales detectados.`);
