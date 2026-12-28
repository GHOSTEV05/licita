-- SEC-118: un reintento de la cola no vuelve a llamar al LLM si un intento anterior ya lo llamó.
ALTER TABLE "analyses" ADD COLUMN "llm_called_at" timestamp with time zone;
