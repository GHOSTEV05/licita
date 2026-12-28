import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PROCESS_COLUMNS, documentsOfProcess, itProcessesSince } from "../src/infra/secop/secop-datasets.ts";
import { SodaClient, SodaError, soqlString } from "../src/infra/secop/soda-client.ts";

type Reply = { status: number; body?: unknown; headers?: Record<string, string> } | Error;

/** fetch falso que devuelve las respuestas en orden y guarda las URL y cabeceras pedidas. */
function fakeFetch(replies: Reply[]) {
  const calls: { url: URL; headers: Record<string, string> }[] = [];
  const fn: typeof fetch = (input, init) => {
    const url = input instanceof Request ? new URL(input.url) : new URL(input);
    calls.push({ url, headers: (init?.headers ?? {}) as Record<string, string> });
    const reply = replies.shift();
    if (reply === undefined) return Promise.reject(new Error("sin más respuestas"));
    if (reply instanceof Error) return Promise.reject(reply);
    return Promise.resolve(
      new Response(reply.body === undefined ? null : JSON.stringify(reply.body), {
        status: reply.status,
        headers: reply.headers ?? {},
      }),
    );
  };
  return { fn, calls };
}

function client(replies: Reply[], extra: Partial<ConstructorParameters<typeof SodaClient>[0]> = {}) {
  const fake = fakeFetch(replies);
  const sleeps: number[] = [];
  const soda = new SodaClient({
    baseUrl: "https://www.datos.gov.co/resource/",
    fetch: fake.fn,
    pageSize: 2,
    maxRetries: 2,
    baseDelayMs: 100,
    random: () => 0.5,
    sleep: (ms) => {
      sleeps.push(ms);
      return Promise.resolve();
    },
    ...extra,
  });
  return { soda, calls: fake.calls, sleeps };
}

const processesFixture = JSON.parse(
  readFileSync(new URL("../../../fixtures/secop/procesos-ti-abiertos.json", import.meta.url), "utf8"),
) as unknown[];

describe("SodaClient", () => {
  it("pagina con $limit y $offset hasta recibir una página incompleta", async () => {
    const { soda, calls } = client([
      { status: 200, body: processesFixture.slice(0, 2) },
      { status: 200, body: processesFixture.slice(2, 4) },
      { status: 200, body: processesFixture.slice(4, 5) },
    ]);
    const rows = await soda.all("p6dx-8zbt", { select: "*", order: "id_del_proceso" });
    expect(rows).toHaveLength(5);
    expect(calls.map((c) => c.url.searchParams.get("$offset"))).toEqual(["0", "2", "4"]);
    expect(calls[0]?.url.pathname).toBe("/resource/p6dx-8zbt.json");
    expect(calls[0]?.url.searchParams.get("$order")).toBe("id_del_proceso");
  });

  it("respeta maxRows", async () => {
    const { soda, calls } = client([
      { status: 200, body: processesFixture.slice(0, 2) },
      { status: 200, body: [{}] },
    ]);
    const rows = await soda.all("p6dx-8zbt", { select: "*", order: "id_del_proceso", maxRows: 3 });
    expect(rows).toHaveLength(3);
    expect(calls[1]?.url.searchParams.get("$limit")).toBe("1");
  });

  it("reintenta ante 429 respetando Retry-After y ante 503 con espera exponencial", async () => {
    const { soda, sleeps } = client([
      { status: 429, headers: { "Retry-After": "3" } },
      { status: 503 },
      { status: 200, body: [] },
    ]);
    await expect(soda.all("p6dx-8zbt", { select: "*", order: "x" })).resolves.toEqual([]);
    expect(sleeps).toEqual([3000, 150]);
  });

  it("reintenta errores de red y falla con SodaError al agotar los intentos", async () => {
    const { soda, calls } = client([
      new Error("ECONNRESET"),
      new Error("ECONNRESET"),
      new Error("ECONNRESET"),
    ]);
    await expect(soda.all("p6dx-8zbt", { select: "*", order: "x" })).rejects.toBeInstanceOf(SodaError);
    expect(calls).toHaveLength(3);
  });

  it("no reintenta errores 4xx distintos de 429", async () => {
    const { soda, calls } = client([{ status: 400, body: { message: "consulta inválida" } }]);
    await expect(soda.all("p6dx-8zbt", { select: "*", order: "x" })).rejects.toMatchObject({ status: 400 });
    expect(calls).toHaveLength(1);
  });

  it("envía el token de aplicación solo si está configurado", async () => {
    const withToken = client([{ status: 200, body: [] }], { appToken: "token-de-prueba" });
    await withToken.soda.all("p6dx-8zbt", { select: "*", order: "x" });
    expect(withToken.calls[0]?.headers["X-App-Token"]).toBe("token-de-prueba");

    const withoutToken = client([{ status: 200, body: [] }]);
    await withoutToken.soda.all("p6dx-8zbt", { select: "*", order: "x" });
    expect(withoutToken.calls[0]?.headers["X-App-Token"]).toBeUndefined();
  });

  it("rechaza respuestas que no son listas, datasets inválidos y consultas sin orden", async () => {
    await expect(
      client([{ status: 200, body: { error: true } }]).soda.all("p6dx-8zbt", { select: "*", order: "x" }),
    ).rejects.toThrow(/no es una lista/);
    await expect(client([]).soda.all("../otro", { select: "*", order: "x" })).rejects.toThrow(
      /dataset inválido/,
    );
    await expect(client([]).soda.all("p6dx-8zbt", { select: "*", order: " " })).rejects.toThrow(/\$order/);
  });
});

describe("protecciones del cliente", () => {
  it("pide solo la lista blanca de columnas, sin datos del adjudicador ni del proveedor (LEG-19)", async () => {
    const { soda, calls } = client([{ status: 200, body: [] }]);
    for await (const row of itProcessesSince(soda, new Date("2026-11-01T00:00:00Z")))
      expect(row).toBeDefined();
    const select = calls[0]?.url.searchParams.get("$select") ?? "";
    expect(select.split(",")).toEqual(PROCESS_COLUMNS);
    for (const personal of [
      "nombre_del_adjudicador",
      "nombre_del_proveedor",
      "nit_del_proveedor_adjudicado",
      "codigoproveedor",
    ]) {
      expect(select).not.toContain(personal);
    }
  });

  it("no sigue redirecciones, para no reenviar el token a otro host", async () => {
    const calls: RequestInit[] = [];
    const soda = new SodaClient({
      baseUrl: "https://www.datos.gov.co/resource",
      appToken: "t",
      fetch: (_input, init) => {
        calls.push(init ?? {});
        return Promise.resolve(new Response("[]"));
      },
    });
    await soda.all("p6dx-8zbt", { select: "*", order: "x" });
    expect(calls[0]?.redirect).toBe("error");
  });

  it("exige una lista de columnas", async () => {
    await expect(client([]).soda.all("p6dx-8zbt", { select: " ", order: "x" })).rejects.toThrow(/\$select/);
  });
});

describe("soqlString", () => {
  it("duplica las comillas simples para evitar inyección en SoQL", () => {
    expect(soqlString("O'Brien")).toBe("'O''Brien'");
    expect(soqlString("x' OR '1'='1")).toBe("'x'' OR ''1''=''1'");
  });
});

describe("consultas de SECOP II", () => {
  it("filtra procesos de TI por segmentos 43 y 81 y por fecha de última publicación", async () => {
    const { soda, calls } = client([{ status: 200, body: [] }]);
    for await (const row of itProcessesSince(soda, new Date("2026-11-01T00:00:00Z")))
      expect(row).toBeDefined();
    const where = calls[0]?.url.searchParams.get("$where") ?? "";
    expect(where).toContain("fecha_de_ultima_publicaci >= '2026-11-01T00:00:00'");
    expect(where).toContain("starts_with(codigo_principal_de_categoria, 'V1.43')");
    expect(where).toContain("starts_with(codigo_principal_de_categoria, 'V1.81')");
  });

  it("busca los documentos en los conjuntos desde el año de publicación hasta el actual", async () => {
    const { soda, calls } = client([
      { status: 200, body: [{ id_documento: "2" }] },
      { status: 200, body: [{ id_documento: "1" }] },
    ]);
    const docs = await documentsOfProcess(soda, "CO1.BDOS.11136224", 2025);
    expect(docs).toHaveLength(2);
    expect(calls.map((c) => c.url.pathname)).toEqual([
      "/resource/dmgg-8hin.json",
      "/resource/h4m3-b4e2.json",
    ]);
    expect(calls[0]?.url.searchParams.get("$where")).toBe("proceso = 'CO1.BDOS.11136224'");
  });

  it("rechaza identificadores de portafolio con formato inesperado", async () => {
    await expect(documentsOfProcess(client([]).soda, "CO1.BDOS.1' OR '1'='1", 2026)).rejects.toThrow(
      /inválido/,
    );
  });
});
