import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isAllowedHost } from "@/lib/host";

/** Rechaza cualquier `Host` que no sea local antes de renderizar o ejecutar server actions (AM-20). */
export function proxy(request: NextRequest) {
  if (!isAllowedHost(request.headers.get("host"))) {
    return new NextResponse("Host no permitido.", {
      status: 421,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
  return NextResponse.next();
}
