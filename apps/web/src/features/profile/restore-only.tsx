"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { restoreProfileAction } from "@/app/perfil/actions";
import { Button } from "@/components/ui/button";

/** Restauración cuando el perfil guardado no se puede editar (formato anterior). */
export function RestoreOnly() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      <Button
        variant="secundario"
        disabled={pending}
        onClick={() => {
          startTransition(async () => {
            const result = await restoreProfileAction();
            if (result.status === "error") setMessage(result.message);
            else router.refresh();
          });
        }}
      >
        Restaurar valores de ejemplo
      </Button>
      {message ? (
        <p role="alert" className="font-semibold text-falta">
          {message}
        </p>
      ) : null}
    </div>
  );
}
