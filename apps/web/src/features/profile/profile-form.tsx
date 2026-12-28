"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import type { FormEvent, ReactNode } from "react";
import { restoreProfileAction, saveProfileAction } from "@/app/perfil/actions";
import type { ProfileActionState } from "@/app/perfil/actions";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/checkbox-field";
import { SelectField } from "@/components/ui/select-field";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import { formatDateTime } from "@/lib/format";
import type { CompanyProfileView } from "@/server/licita-api";
import { SIZE_LABELS, emptyExperience, fieldId, fromDraft, groupFieldErrors, toDraft } from "./draft";
import type { ExperienceDraft, ProfileDraft } from "./draft";

const SIZE_OPTIONS = [
  { value: "", label: "Elija una opción" },
  ...Object.entries(SIZE_LABELS).map(([value, label]) => ({ value, label })),
];

const FIELD_LABELS: Record<string, string> = {
  size: "Tamaño empresarial",
  "rup.renewalDate": "Fecha de renovación del RUP",
  "rup.finalityDate": "Fecha en que quedó en firme",
  "rup.fiscalYear": "Año fiscal",
  "financial.liquidityIndex": "Índice de liquidez",
  "financial.debtRatio": "Índice de endeudamiento",
  "financial.interestCoverage": "Razón de cobertura de intereses",
  "organizational.returnOnEquity": "Rentabilidad del patrimonio",
  "organizational.returnOnAssets": "Rentabilidad del activo",
  unspscClasses: "Clases UNSPSC inscritas",
  experience: "Experiencia",
};

const EXPERIENCE_LABELS: Record<string, string> = {
  contractingParty: "contratante",
  object: "objeto",
  endDate: "fecha de terminación",
  valueSmmlv: "valor en SMMLV",
  unspscClasses: "clases UNSPSC",
};

/** Nombre legible de un campo para el resumen de errores. */
function labelFor(key: string): string {
  const experience = /^experience\.(\d+)\.(\w+)$/.exec(key);
  if (experience?.[1] !== undefined && experience[2] !== undefined) {
    return `Contrato ${String(Number(experience[1]) + 1)}, ${EXPERIENCE_LABELS[experience[2]] ?? experience[2]}`;
  }
  return FIELD_LABELS[key] ?? "Perfil";
}

/** Línea del resumen de errores; omite el nombre del campo si el mensaje ya lo menciona. */
function summaryText(key: string, message: string): string {
  const label = labelFor(key);
  return message.toLowerCase().includes(label.toLowerCase()) ? message : `${label}: ${message}`;
}

/** Formulario del perfil de la empresa de ejemplo (CU-06; RF-034, RF-035 y RF-037). */
export function ProfileForm({ initial }: { readonly initial: CompanyProfileView }) {
  const [draft, setDraft] = useState<ProfileDraft>(() => toDraft(initial.profile));
  const [view, setView] = useState(initial);
  const [result, setResult] = useState<ProfileActionState>({ status: "idle" });
  const [confirmingRestore, setConfirmingRestore] = useState(false);
  const [pending, startTransition] = useTransition();
  const nextKey = useRef(draft.experience.length);
  const summaryRef = useRef<HTMLDivElement>(null);
  const focusAfterAdd = useRef<string | null>(null);

  const errors = result.status === "invalid" ? groupFieldErrors(result.fieldErrors) : {};
  const errorFor = (key: string) => errors[key];

  useEffect(() => {
    if (result.status === "invalid" || result.status === "error") summaryRef.current?.focus();
  }, [result]);

  useEffect(() => {
    if (focusAfterAdd.current) {
      document.getElementById(focusAfterAdd.current)?.focus();
      focusAfterAdd.current = null;
    }
  }, [draft.experience.length]);

  function update<K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function updateExperience(index: number, change: Partial<ExperienceDraft>) {
    setDraft((current) => ({
      ...current,
      experience: current.experience.map((entry, i) => (i === index ? { ...entry, ...change } : entry)),
    }));
  }

  function addExperience() {
    const index = draft.experience.length;
    focusAfterAdd.current = fieldId(`experience.${String(index)}.contractingParty`);
    setDraft((current) => ({
      ...current,
      experience: [...current.experience, emptyExperience(`exp-${String(nextKey.current++)}`)],
    }));
  }

  function removeExperience(index: number) {
    setDraft((current) => ({ ...current, experience: current.experience.filter((_, i) => i !== index) }));
    document.getElementById("experiencia")?.focus();
  }

  function applyResult(state: ProfileActionState) {
    setResult(state);
    if (state.status === "saved" || state.status === "restored") {
      setView(state.view);
      setDraft(toDraft(state.view.profile));
      nextKey.current = state.view.profile.experience.length;
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = fromDraft(draft);
    startTransition(async () => {
      applyResult(await saveProfileAction(body, view.version));
    });
  }

  function onRestore() {
    setConfirmingRestore(false);
    startTransition(async () => {
      applyResult(await restoreProfileAction());
    });
  }

  const errorEntries = Object.entries(errors);

  return (
    <form onSubmit={onSubmit} noValidate aria-busy={pending} className="mt-8 space-y-10">
      <p className="text-sm text-tinta-suave">
        {view.companyName}. Versión {view.version}, guardada el {formatDateTime(new Date(view.updatedAt))}
      </p>

      {result.status === "saved" || result.status === "restored" ? (
        <p
          role="status"
          className="rounded-md border border-cumple bg-cumple-suave p-4 font-semibold text-cumple"
        >
          {result.status === "saved" ? "Perfil guardado." : "Se restauraron los valores de ejemplo."} Versión{" "}
          {result.view.version}.
        </p>
      ) : null}

      {errorEntries.length > 0 || result.status === "error" ? (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="alert"
          aria-labelledby="resumen-errores"
          className="rounded-md border-2 border-falta bg-falta-suave p-4"
        >
          <h2 id="resumen-errores" className="font-semibold text-falta">
            {result.status === "error"
              ? "No se guardó el perfil"
              : errorEntries.length === 1
                ? "Revise 1 campo antes de guardar"
                : `Revise ${String(errorEntries.length)} campos antes de guardar`}
          </h2>
          {result.status === "error" ? <p className="mt-2">{result.message}</p> : null}
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {errorEntries.map(([key, message]) => (
              <li key={key}>
                <a href={`#${fieldId(key)}`} className="text-tinta underline underline-offset-4">
                  {summaryText(key, message)}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <Section title="Empresa" id="empresa">
        <SelectField
          id={fieldId("size")}
          label="Tamaño empresarial"
          hint="Las micro, pequeñas y medianas empresas son mipyme: acceden a puntaje adicional y a habilitantes diferenciales."
          options={SIZE_OPTIONS}
          value={draft.size}
          error={errorFor("size")}
          onChange={(e) => update("size", e.target.value as ProfileDraft["size"])}
        />
      </Section>

      <Section title="Registro Único de Proponentes (RUP)" id="rup">
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField
            id={fieldId("rup.renewalDate")}
            type="date"
            label="Fecha de renovación del RUP"
            value={draft.renewalDate}
            error={errorFor("rup.renewalDate")}
            onChange={(e) => update("renewalDate", e.target.value)}
          />
          <TextField
            id={fieldId("rup.finalityDate")}
            type="date"
            label="Fecha en que quedó en firme"
            hint="10 días hábiles después de publicada la renovación, si nadie presentó recurso."
            value={draft.finalityDate}
            error={errorFor("rup.finalityDate")}
            onChange={(e) => update("finalityDate", e.target.value)}
          />
          <TextField
            id={fieldId("rup.fiscalYear")}
            inputMode="numeric"
            autoComplete="off"
            label="Año fiscal de los estados financieros"
            hint="El RUP renovado en 2026 certifica los estados financieros de 2025."
            value={draft.fiscalYear}
            error={errorFor("rup.fiscalYear")}
            onChange={(e) => update("fiscalYear", e.target.value)}
          />
        </div>
      </Section>

      <Section
        title="Capacidad financiera y organizacional"
        id="indicadores"
        description="Copie los indicadores del certificado del RUP. Use coma decimal: 2,1."
      >
        <div className="grid gap-6 sm:grid-cols-2">
          <DecimalField
            id="financial.liquidityIndex"
            label="Índice de liquidez"
            hint="Activo corriente ÷ pasivo corriente."
            value={draft.liquidityIndex}
            error={errorFor("financial.liquidityIndex")}
            onChange={(value) => update("liquidityIndex", value)}
          />
          <DecimalField
            id="financial.debtRatio"
            label="Índice de endeudamiento"
            hint="Pasivo total ÷ activo total, en decimal: 0,45 equivale a 45 %."
            value={draft.debtRatio}
            error={errorFor("financial.debtRatio")}
            onChange={(value) => update("debtRatio", value)}
          />
          <div className="space-y-3">
            <DecimalField
              id="financial.interestCoverage"
              label="Razón de cobertura de intereses"
              hint="Utilidad operacional ÷ gastos de intereses."
              value={draft.interestCoverage}
              disabled={draft.interestCoverageUndetermined}
              error={errorFor("financial.interestCoverage")}
              onChange={(value) => update("interestCoverage", value)}
            />
            <CheckboxField
              label="Indeterminada"
              hint="La empresa no tiene gastos de intereses; el pliego define si cumple."
              checked={draft.interestCoverageUndetermined}
              onChange={(e) => update("interestCoverageUndetermined", e.target.checked)}
            />
          </div>
          <div className="hidden sm:block" />
          <DecimalField
            id="organizational.returnOnEquity"
            label="Rentabilidad del patrimonio"
            hint="Utilidad operacional ÷ patrimonio, en decimal (0,12 = 12 %). Puede ser negativa."
            value={draft.returnOnEquity}
            error={errorFor("organizational.returnOnEquity")}
            onChange={(value) => update("returnOnEquity", value)}
          />
          <DecimalField
            id="organizational.returnOnAssets"
            label="Rentabilidad del activo"
            hint="Utilidad operacional ÷ activo total, en decimal. Puede ser negativa."
            value={draft.returnOnAssets}
            error={errorFor("organizational.returnOnAssets")}
            onChange={(value) => update("returnOnAssets", value)}
          />
        </div>
      </Section>

      <Section title="Bienes y servicios inscritos" id="clasificacion">
        <TextAreaField
          id={fieldId("unspscClasses")}
          rows={6}
          spellCheck={false}
          label="Clases UNSPSC inscritas en el RUP"
          hint="Una por línea o separadas por comas, con 8 dígitos terminados en 00 (p. ej. 43233200). Puede pegar el código como aparece en SECOP («V1.43233200»)."
          value={draft.unspscClasses}
          error={errorFor("unspscClasses")}
          onChange={(e) => update("unspscClasses", e.target.value)}
          className="max-w-md"
        />
      </Section>

      <Section
        title="Experiencia acreditada"
        id="experiencia"
        description="Contratos inscritos en el RUP. Solo datos de la empresa: no escriba nombres ni documentos de personas."
      >
        {errorFor("experience") ? <p className="font-semibold text-falta">{errorFor("experience")}</p> : null}
        {draft.experience.length === 0 ? (
          <p className="text-tinta-suave">No hay contratos registrados. Agregue los que acredita su RUP.</p>
        ) : null}
        <ol className="space-y-6">
          {draft.experience.map((entry, index) => {
            const n = String(index + 1);
            const key = (field: string) => `experience.${String(index)}.${field}`;
            return (
              <li key={entry.key}>
                <fieldset className="rounded-md border border-divisor bg-superficie p-4 sm:p-6">
                  <legend className="px-1 font-semibold">Contrato {n}</legend>
                  <div className="grid gap-6 sm:grid-cols-2">
                    <TextField
                      id={fieldId(key("contractingParty"))}
                      label="Contratante"
                      hint="Entidad o empresa que contrató."
                      value={entry.contractingParty}
                      error={errorFor(key("contractingParty"))}
                      onChange={(e) => updateExperience(index, { contractingParty: e.target.value })}
                    />
                    <TextField
                      id={fieldId(key("endDate"))}
                      type="date"
                      label="Fecha de terminación"
                      value={entry.endDate}
                      error={errorFor(key("endDate"))}
                      onChange={(e) => updateExperience(index, { endDate: e.target.value })}
                    />
                    <TextAreaField
                      id={fieldId(key("object"))}
                      rows={2}
                      label="Objeto del contrato"
                      value={entry.object}
                      error={errorFor(key("object"))}
                      onChange={(e) => updateExperience(index, { object: e.target.value })}
                      className="sm:col-span-2"
                    />
                    <TextField
                      id={fieldId(key("valueSmmlv"))}
                      inputMode="decimal"
                      autoComplete="off"
                      label="Valor en SMMLV"
                      hint="Como aparece en el RUP, p. ej. 1.450 o 1450,5."
                      value={entry.valueSmmlv}
                      error={errorFor(key("valueSmmlv"))}
                      onChange={(e) => updateExperience(index, { valueSmmlv: e.target.value })}
                    />
                    <TextField
                      id={fieldId(key("unspscClasses"))}
                      spellCheck={false}
                      autoComplete="off"
                      label="Clases UNSPSC del contrato"
                      hint="Separadas por comas."
                      value={entry.unspscClasses}
                      error={errorFor(key("unspscClasses"))}
                      onChange={(e) => updateExperience(index, { unspscClasses: e.target.value })}
                    />
                  </div>
                  <Button variant="discreto" className="mt-4" onClick={() => removeExperience(index)}>
                    Quitar contrato {n}
                  </Button>
                </fieldset>
              </li>
            );
          })}
        </ol>
        <Button variant="secundario" onClick={addExperience}>
          Agregar contrato
        </Button>
      </Section>

      <Section
        title="Factores de puntaje con regla legal"
        id="factores"
        description="Atributos de la empresa, no de personas. Licita los usa para estimar el puntaje adicional que fija la ley."
      >
        <div className="space-y-5">
          <CheckboxField
            label="Ofrece servicios de origen nacional"
            hint="Apoyo a la industria nacional (Ley 816 de 2003)."
            checked={draft.nationalOriginServices}
            onChange={(e) => update("nationalOriginServices", e.target.checked)}
          />
          <CheckboxField
            label="Es emprendimiento o empresa de mujeres"
            hint="Puntaje adicional de hasta 0,25 % (Decreto 1082 de 2015, art. 2.2.1.2.4.2.15)."
            checked={draft.womenEnterprise}
            onChange={(e) => update("womenEnterprise", e.target.checked)}
          />
          <CheckboxField
            label="Es empresa de personas con discapacidad"
            hint="Puntaje adicional de hasta 2 % en licitación pública y concurso de méritos (Decreto 287 de 2026)."
            checked={draft.disabilityEnterprise}
            onChange={(e) => update("disabilityEnterprise", e.target.checked)}
          />
          <CheckboxField
            label="Tuvo multas o cláusulas penales en el último año"
            hint="Resta 2 % del puntaje total (Ley 2195 de 2022, art. 58)."
            checked={draft.finesLastYear}
            onChange={(e) => update("finesLastYear", e.target.checked)}
          />
        </div>
      </Section>

      <div className="flex flex-col gap-4 border-t border-divisor pt-6 sm:flex-row sm:items-start sm:justify-between">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : "Guardar perfil"}
        </Button>

        {confirmingRestore ? (
          <div role="group" aria-labelledby="confirmar-restaurar" className="space-y-3 sm:max-w-sm">
            <p id="confirmar-restaurar" className="font-semibold">
              ¿Reemplazar todo el perfil por los datos de la empresa ficticia? Los cambios guardados se
              pierden.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button variant="secundario" onClick={onRestore} disabled={pending}>
                Sí, restaurar
              </Button>
              <Button variant="discreto" onClick={() => setConfirmingRestore(false)}>
                Cancelar
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="discreto" onClick={() => setConfirmingRestore(true)} disabled={pending}>
            Restaurar valores de ejemplo
          </Button>
        )}
      </div>
    </form>
  );
}

function Section({
  title,
  id,
  description,
  children,
}: {
  readonly title: string;
  readonly id: string;
  readonly description?: string;
  readonly children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-titulo`} className="space-y-4">
      <div>
        <h2 id={`${id}-titulo`} className="text-xl font-semibold">
          <span id={id} tabIndex={-1} className="outline-none">
            {title}
          </span>
        </h2>
        {description ? <p className="mt-1 max-w-prose text-tinta-suave">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

function DecimalField(props: {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly value: string;
  readonly error: string | undefined;
  readonly disabled?: boolean;
  readonly onChange: (value: string) => void;
}) {
  return (
    <TextField
      id={fieldId(props.id)}
      inputMode="decimal"
      autoComplete="off"
      label={props.label}
      hint={props.hint}
      value={props.value}
      disabled={props.disabled}
      error={props.error}
      onChange={(e) => props.onChange(e.target.value)}
    />
  );
}
