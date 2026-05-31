import { NextRequest, NextResponse } from "next/server";
import { analizarRiesgoConGPT } from "@/lib/openai";

// ─── Types ────────────────────────────────────────────────────────────────────

interface DexScreenerPair {
  baseToken: {
    name: string;
    symbol: string;
  };
  priceUsd: string | null;
  liquidity: {
    usd: number;
  } | null;
}

interface DexScreenerResponse {
  pairs: DexScreenerPair[] | null;
}

interface ScanResponse {
  nombre: string;
  simbolo: string;
  precio_usd: number | null;
  liquidez_usd: number | null;
  riesgo_liquidez?: true;
  analisis_gpt?: string;
  error_gpt?: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const DEXSCREENER_BASE = "https://api.dexscreener.com/latest/dex/tokens";
const LIQUIDEZ_MINIMA = 5000;

// ─── POST Handler ─────────────────────────────────────────────────────────────

export async function POST(req: NextRequest): Promise<NextResponse> {
  // 1. Parse request body
  let body: { contrato?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la solicitud no es JSON válido." },
      { status: 400 }
    );
  }

  const contrato = body.contrato?.trim();

  if (!contrato) {
    return NextResponse.json(
      { error: "El campo 'contrato' es requerido." },
      { status: 400 }
    );
  }

  // Validación básica: longitud entre 32-44 y solo caracteres alfanuméricos
  const solanaAddressRegex = /^[a-zA-Z0-9]{32,44}$/;
  if (!solanaAddressRegex.test(contrato)) {
    return NextResponse.json(
      { error: "La dirección de contrato no parece válida. Debe tener entre 32 y 44 caracteres alfanuméricos." },
      { status: 400 }
    );
  }

  // 2. Fetch data from DexScreener
  let dexData: DexScreenerResponse;
  try {
    const dexRes = await fetch(`${DEXSCREENER_BASE}/${contrato}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 0 },
    });

    if (!dexRes.ok) {
      return NextResponse.json(
        { error: `DexScreener respondió con status ${dexRes.status}.` },
        { status: 502 }
      );
    }

    dexData = (await dexRes.json()) as DexScreenerResponse;
  } catch (err) {
    console.error("[/api/scan] Error al contactar DexScreener:", err);
    return NextResponse.json(
      { error: "No se pudo conectar con DexScreener." },
      { status: 502 }
    );
  }

  // 3. Pick the most liquid pair
  const pairs = dexData.pairs;
  if (!pairs || pairs.length === 0) {
    return NextResponse.json(
      { error: "No se encontraron pares para este contrato en DexScreener." },
      { status: 404 }
    );
  }

  const mejorPar = [...pairs].sort(
    (a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0)
  )[0];

  // 4. Build the response
  const liquidezUsd = mejorPar.liquidity?.usd ?? null;
  const precioUsd = mejorPar.priceUsd ? parseFloat(mejorPar.priceUsd) : null;

  const respuesta: ScanResponse = {
    nombre: mejorPar.baseToken.name,
    simbolo: mejorPar.baseToken.symbol,
    precio_usd: precioUsd,
    liquidez_usd: liquidezUsd,
  };

  // 5. Flag low liquidity risk
  if (liquidezUsd !== null && liquidezUsd < LIQUIDEZ_MINIMA) {
    respuesta.riesgo_liquidez = true;
  }

  // 6. Análisis de riesgo con GPT-4o-mini
  try {
    const analisis = await analizarRiesgoConGPT(respuesta);
    respuesta.analisis_gpt = analisis;
  } catch (err) {
    // GPT falla de forma silenciosa — el resto de la respuesta igual se entrega
    console.error("[/api/scan] Error al consultar GPT:", err);
    respuesta.error_gpt = "No se pudo obtener el análisis de IA en este momento.";
  }

  return NextResponse.json(respuesta, { status: 200 });
}
