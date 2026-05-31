import OpenAI from "openai";

// ─── Cliente Groq (compatible con SDK de OpenAI) ──────────────────────────────
// Groq ofrece la misma interfaz que OpenAI pero con modelos más rápidos y gratis

if (!process.env.GROQ_API_KEY) {
  throw new Error(
    "Falta la variable de entorno GROQ_API_KEY. " +
      "Agregala en el archivo .env.local"
  );
}

const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1", // ← URL de Groq, no de OpenAI
});

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface DatosTecnicos {
  nombre: string;
  simbolo: string;
  precio_usd: number | null;
  liquidez_usd: number | null;
  riesgo_liquidez?: true;
  [key: string]: unknown;
}

// ─── System Prompt ────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `Eres un experto en ciberseguridad en Solana. Explica de forma alarmante, directa y en español latino de la calle si hay riesgo de estafa. Sé breve, usa viñetas.`;

// ─── Función principal ────────────────────────────────────────────────────────

/**
 * Analiza datos técnicos de un token Solana con Groq (llama-3.3-70b-versatile)
 * y devuelve una advertencia de seguridad en lenguaje coloquial.
 *
 * @param datos - JSON con los datos técnicos del token
 * @returns Texto con el análisis de riesgo generado por el modelo
 */
export async function analizarRiesgoConGPT(
  datos: DatosTecnicos
): Promise<string> {
  const userMessage = `Analiza estos datos técnicos del token y dime si es una estafa o no:\n\n${JSON.stringify(datos, null, 2)}`;

  const completion = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile", // modelo potente y gratuito en Groq
    messages: [
      {
        role: "system",
        content: SYSTEM_PROMPT,
      },
      {
        role: "user",
        content: userMessage,
      },
    ],
    max_tokens: 400,
    temperature: 0.7,
  });

  const respuesta = completion.choices[0]?.message?.content;

  if (!respuesta) {
    throw new Error("Groq no devolvió ninguna respuesta.");
  }

  return respuesta;
}
