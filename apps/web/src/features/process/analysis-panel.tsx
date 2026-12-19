"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { ReactNode } from "react";
import { analysisStatusAction, startAnalysisAction } from "@/app/procesos/[portfolioId]/actions";
import { Button } from "@/components/ui/button";
import type { AnalysisState } from "@/server/licita-api";
import { ANALYSIS_STATE_LABELS, isRunning } from "./presentation";

/** 🟡 PROVISIONAL: consulta cada 3 s y se detiene a los 10 min (200 consultas) para no quedar en un bucle. */
export const POLL_MS = 3_000;
export const MAX_POLLS = 200;

export interface AnalysisSnapshot {
  readonly id: string;
  readonly status: AnalysisState;
  readonly message: string | null;
  readonly stale?: boolean;
}

export interface AnalysisPanelProps {
  readonly portfolioId: string;
  /** Hay pliego cargado y la modalidad se analiza. */
  readonly canAnalyze: boolean;
  /** Por qué no se puede analizar (se muestra junto al botón). */
  readonly blockedReason: string | null;
  /** Análisis que muestra la ficha (el último del proceso o el elegido en la URL). */
  readonly initial: AnalysisSnapshot | null;
  /** Resultado dibujado en el servidor; solo se muestra mientras corresponda a `initial`. */
  readonly children?: ReactNode;
}

/**
 * Inicia el análisis y anuncia su estado (RF-022): en cola, en proceso, completado o fallido con su motivo. Mientras
 * esté en curso consulta el estado periódicamente; al completarse, vuelve a pedir la ficha al servidor, que dibuja
 * el resultado. El texto del análisis nunca pasa por aquí como HTML: solo el estado y el mensaje de la API.
 */
export function AnalysisPanel({
  portfolioId,
  canAnalyze,
  blockedReason,
  initial,
  children,
}: AnalysisPanelProps) {
  const router = useRouter();
  const [current, setCurrent] = useState<AnalysisSnapshot | null>(initial);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [polls, setPolls] = useState(0);
  const [starting, startTransition] = useTransition();

  const running = isRunning(current?.status);
  const tooLong = running && polls >= MAX_POLLS;
  const showingInitial = current !== null && current.id === initial?.id && current.status === initial.status;

  const show = (id: string) => {
    const search = `?analisis=${encodeURIComponent(id)}`;
    startTransition(() => {
      // Con la misma URL basta con volver a pedir la ficha; si no, se navega al análisis elegido.
      if (window.location.search === search) router.refresh();
      else router.replace(`/procesos/${encodeURIComponent(portfolioId)}${search}`, { scroll: false });
    });
  };

  useEffect(() => {
    if (current === null || !isRunning(current.status) || error !== null || polls >= MAX_POLLS) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void analysisStatusAction(current.id).then((next) => {
        if (cancelled) return;
        setPolls((n) => n + 1);
        if (!next.ok) {
          setError(next.message);
          return;
        }
        setCurrent({ id: next.id, status: next.status, message: next.message });
        if (next.status === "completado") show(next.id);
      });
    }, POLL_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // `show` cambia en cada render y no debe reiniciar la consulta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, error, polls]);

  const analyze = () => {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const result = await startAnalysisAction(portfolioId);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setPolls(0);
      setCurrent({ id: result.id, status: result.status, message: result.message });
      if (result.reused) {
        setNotice(
          "Ya existe un análisis de estos mismos documentos: se muestra ese resultado sin repetirlo.",
        );
      }
      if (result.status === "completado") show(result.id);
    });
  };

  const reasonId = `${portfolioId}-motivo-analisis`;
  const disabled = !canAnalyze || starting || running;

  return (
    <div className="mt-4 space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <Button
          onClick={analyze}
          disabled={disabled}
          aria-describedby={!canAnalyze && blockedReason ? reasonId : undefined}
        >
          Analizar pliego
        </Button>
        {!canAnalyze && blockedReason ? (
          <p id={reasonId} className="max-w-prose text-tinta-suave">
            {blockedReason}
          </p>
        ) : null}
      </div>

      <div
        role="status"
        aria-live="polite"
        className={
          current?.status === "fallido"
            ? "rounded-md border-2 border-falta bg-falta-suave p-4 text-tinta"
            : current
              ? "rounded-md border border-divisor bg-superficie p-4"
              : "text-tinta-suave"
        }
      >
        {current ? (
          <>
            <p className="font-semibold">
              <span className="sr-only">Estado del análisis: </span>
              {ANALYSIS_STATE_LABELS[current.status]}
            </p>
            {current.status === "fallido" && current.message ? (
              <p className="mt-1">{current.message}</p>
            ) : null}
            {current.status === "completado" && !showingInitial ? (
              <p className="mt-1">Cargando el resultado…</p>
            ) : null}
            {tooLong ? (
              <p className="mt-1">
                El análisis está tardando más de lo normal. Recargue la página en unos minutos para ver su
                estado.
              </p>
            ) : null}
            {notice ? <p className="mt-1">{notice}</p> : null}
          </>
        ) : (
          <p>El pliego de este proceso aún no se ha analizado.</p>
        )}
      </div>

      {error ? (
        <div role="alert" className="rounded-md border-2 border-falta bg-falta-suave p-4">
          <p className="font-semibold">
            <span className="sr-only">Error: </span>
            {error}
          </p>
          {running ? (
            <Button variant="secundario" className="mt-3" onClick={() => setError(null)}>
              Consultar el estado de nuevo
            </Button>
          ) : null}
        </div>
      ) : null}

      {showingInitial && current.status === "completado" ? (
        <>
          {current.stale ? (
            <div className="rounded-md border-2 border-sin-evidencia bg-sin-evidencia-suave p-4">
              <p className="font-semibold text-tinta">
                Análisis desactualizado: los documentos del proceso cambiaron después de este análisis (se
                reemplazó el pliego o se cargó una adenda).
              </p>
              <Button variant="secundario" className="mt-3" onClick={analyze} disabled={disabled}>
                Volver a analizar
              </Button>
            </div>
          ) : null}
          {children}
        </>
      ) : null}
    </div>
  );
}
