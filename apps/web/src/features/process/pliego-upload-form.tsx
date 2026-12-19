"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { CONTROL_CLASS, FieldShell } from "@/components/ui/field-shell";
import { SelectField } from "@/components/ui/select-field";
import { PLIEGO_MAX_BYTES, tooLargeMessage } from "./upload-guard";

export interface PliegoUploadFormProps {
  readonly portfolioId: string;
  /** Documentos de SECOP a los que se puede asociar el PDF (RF-017); su enlace es el de las citas. */
  readonly documents: readonly { readonly id: string; readonly label: string }[];
}

type Outcome = { readonly ok: boolean; readonly message: string } | null;

/**
 * Carga del pliego o de una adenda (RF-017, RF-018). Envía el PDF crudo al Route Handler de la ficha, que lo
 * reenvía a la API; los mensajes de rechazo vienen de la API, en español. Al terminar, vuelve a pedir la ficha.
 */
export function PliegoUploadForm({ portfolioId, documents }: PliegoUploadFormProps) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileError, setFileError] = useState<string | undefined>(undefined);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [pending, startTransition] = useTransition();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = fileRef.current?.files?.[0];
    setOutcome(null);
    if (!file) {
      setFileError("Seleccione el PDF del pliego o de la adenda.");
      fileRef.current?.focus();
      return;
    }
    if (file.size > PLIEGO_MAX_BYTES) {
      setFileError(tooLargeMessage());
      fileRef.current?.focus();
      return;
    }
    if (file.size === 0) {
      setFileError("El archivo está vacío. Seleccione el PDF del pliego.");
      fileRef.current?.focus();
      return;
    }
    setFileError(undefined);

    const query = new URLSearchParams({ role: String(data.get("role") ?? "pliego") });
    const documentId = String(data.get("documentId") ?? "");
    if (documentId !== "") query.set("documentId", documentId);

    startTransition(async () => {
      let result: Outcome;
      try {
        const response = await fetch(
          `/procesos/${encodeURIComponent(portfolioId)}/pliego?${query.toString()}`,
          { method: "POST", body: file, headers: { "content-type": "application/pdf" } },
        );
        const body = (await response.json().catch(() => null)) as { ok?: unknown; message?: unknown } | null;
        result = {
          ok: response.ok && body?.ok === true,
          message:
            typeof body?.message === "string"
              ? body.message
              : "No se pudo cargar el archivo. Intente de nuevo en un momento.",
        };
      } catch {
        result = { ok: false, message: "Se perdió la conexión al cargar el archivo. Intente de nuevo." };
      }
      setOutcome(result);
      if (result.ok) {
        form.reset();
        router.refresh();
      }
    });
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-labelledby="cargar-pdf"
      className="mt-6 space-y-5 rounded-md border border-divisor bg-superficie p-4 sm:p-6"
    >
      <h3 id="cargar-pdf" className="text-lg font-semibold">
        Cargar el PDF
      </h3>
      <FieldShell
        label="Archivo PDF"
        hint="El PDF tal como lo descargó de SECOP: hasta 30 MB, con texto seleccionable (no escaneado)."
        error={fileError}
        id={`${portfolioId}-archivo`}
      >
        {(control) => (
          <input
            {...control}
            ref={fileRef}
            type="file"
            name="file"
            accept="application/pdf,.pdf"
            className={`w-full min-w-0 py-2 file:mr-3 file:min-h-9 file:rounded file:border file:border-borde-control file:bg-papel file:px-3 file:font-semibold file:text-tinta ${CONTROL_CLASS}`}
          />
        )}
      </FieldShell>
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          name="role"
          label="Tipo de documento"
          defaultValue="pliego"
          options={[
            { value: "pliego", label: "Pliego de condiciones (reemplaza el cargado)" },
            { value: "adenda", label: "Adenda (se suma al pliego)" },
          ]}
        />
        <SelectField
          name="documentId"
          label="Documento de SECOP al que corresponde"
          hint="Opcional. Las citas enlazarán a ese documento."
          defaultValue=""
          options={[
            { value: "", label: "No aparece en la lista" },
            ...documents.map((d) => ({ value: d.id, label: d.label })),
          ]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Cargando el PDF…" : "Cargar PDF"}
        </Button>
      </div>
      <div aria-live="polite" role="status">
        {outcome?.ok ? (
          <p className="rounded-md border border-cumple bg-cumple-suave p-3 font-semibold text-cumple">
            {outcome.message}
          </p>
        ) : null}
      </div>
      {outcome && !outcome.ok ? (
        <p
          role="alert"
          className="rounded-md border-2 border-falta bg-falta-suave p-3 font-semibold text-falta"
        >
          <span className="sr-only">Error: </span>
          {outcome.message}
        </p>
      ) : null}
    </form>
  );
}
