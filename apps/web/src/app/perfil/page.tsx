import { SAMPLE_COMPANY_ID } from "@licita/domain";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileForm } from "@/features/profile/profile-form";
import { RestoreOnly } from "@/features/profile/restore-only";
import { getCompanyProfile } from "@/server/licita-api";

export const metadata: Metadata = { title: "Perfil de la empresa" };

/**
 * Perfil de la empresa de ejemplo (CU-06). En el MVP no hay inicio de sesión: se edita una empresa ficticia
 * precargada (RF-034). Los datos se leen en cada visita (no se cachean), dentro de Suspense.
 */
export default function ProfilePage() {
  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl leading-tight font-bold tracking-tight text-balance">Perfil de la empresa</h1>
      <p className="mt-4 max-w-prose text-lg text-tinta-suave">
        Licita compara cada pliego con estos datos. En la demo se edita una empresa ficticia; escriba los
        datos como aparecen en el certificado del RUP.
      </p>
      <Suspense fallback={<p className="mt-8 text-tinta-suave">Cargando el perfil…</p>}>
        <ProfileLoader />
      </Suspense>
    </div>
  );
}

async function ProfileLoader() {
  const result = await getCompanyProfile(SAMPLE_COMPANY_ID);
  if (result.ok) return <ProfileForm initial={result.data} />;

  if (result.kind === "stored-invalid") {
    return (
      <Problem title="El perfil guardado tiene un formato anterior">
        <p>Restaure los valores de ejemplo para seguir editándolo.</p>
        <RestoreOnly />
      </Problem>
    );
  }
  if (result.kind === "not-found") {
    return (
      <Problem title="La empresa de ejemplo no existe">
        <p>
          Cárguela con <code>npm run db:setup</code> y recargue la página.
        </p>
      </Problem>
    );
  }
  return (
    <Problem title="No se pudo cargar el perfil">
      <p>
        La API de Licita no respondió. Iníciela con <code>npm run dev -w @licita/api</code> y recargue la
        página.
      </p>
    </Problem>
  );
}

function Problem({ title, children }: { readonly title: string; readonly children: React.ReactNode }) {
  return (
    <section
      aria-labelledby="problema"
      className="mt-8 space-y-3 rounded-md border border-divisor bg-superficie p-6"
    >
      <h2 id="problema" className="text-lg font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}
