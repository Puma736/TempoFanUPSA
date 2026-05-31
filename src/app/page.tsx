"use client";

import { useState } from "react";

interface ScanResult {
  nombre?: string;
  simbolo?: string;
  precio_usd?: number | null;
  liquidez_usd?: number | null;
  riesgo_liquidez?: true;
  analisis_gpt?: string;
  error_gpt?: string;
  error?: string;
}

export default function Home() {
  const [contrato, setContrato] = useState("");
  const [resultado, setResultado] = useState<ScanResult | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  const escanear = async () => {
    if (!contrato.trim()) return;
    setCargando(true);
    setResultado(null);
    setError("");

    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contrato: contrato.trim() }),
      });
      const data: ScanResult = await res.json();
      if (!res.ok) {
        setError(data.error || "Error desconocido");
      } else {
        setResultado(data);
      }
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setCargando(false);
    }
  };

  const formatearPrecio = (precio: number | null | undefined) => {
    if (precio === null || precio === undefined) return "N/A";
    if (precio < 0.0001) return `$${precio.toExponential(4)}`;
    return `$${precio.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 6 })}`;
  };

  const formatearLiquidez = (liq: number | null | undefined) => {
    if (liq === null || liq === undefined) return "N/A";
    if (liq >= 1_000_000) return `$${(liq / 1_000_000).toFixed(2)}M`;
    if (liq >= 1_000) return `$${(liq / 1_000).toFixed(2)}K`;
    return `$${liq.toFixed(2)}`;
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Space+Mono:wght@400;700&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        body {
          font-family: 'Inter', sans-serif;
          background: #030712;
          color: #f1f5f9;
          min-height: 100vh;
        }

        .bg-grid {
          position: fixed;
          inset: 0;
          background-image:
            linear-gradient(rgba(99,102,241,0.05) 1px, transparent 1px),
            linear-gradient(90deg, rgba(99,102,241,0.05) 1px, transparent 1px);
          background-size: 40px 40px;
          pointer-events: none;
        }

        .glow-orb {
          position: fixed;
          width: 600px;
          height: 600px;
          border-radius: 50%;
          filter: blur(120px);
          pointer-events: none;
        }
        .orb-1 { top: -200px; left: -200px; background: rgba(99,102,241,0.15); }
        .orb-2 { bottom: -200px; right: -200px; background: rgba(168,85,247,0.1); }

        .container {
          position: relative;
          z-index: 1;
          max-width: 780px;
          margin: 0 auto;
          padding: 60px 24px;
        }

        /* Header */
        .badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(99,102,241,0.15);
          border: 1px solid rgba(99,102,241,0.3);
          border-radius: 999px;
          padding: 6px 14px;
          font-size: 12px;
          font-weight: 600;
          color: #a5b4fc;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          margin-bottom: 24px;
        }
        .badge-dot {
          width: 6px; height: 6px;
          border-radius: 50%;
          background: #6366f1;
          animation: pulse 2s infinite;
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }

        h1 {
          font-size: clamp(32px, 6vw, 52px);
          font-weight: 800;
          line-height: 1.1;
          margin-bottom: 16px;
          background: linear-gradient(135deg, #f1f5f9 0%, #a5b4fc 50%, #818cf8 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .subtitle {
          color: #64748b;
          font-size: 16px;
          line-height: 1.6;
          margin-bottom: 48px;
          max-width: 500px;
        }

        /* Input card */
        .input-card {
          background: rgba(15,23,42,0.8);
          border: 1px solid rgba(99,102,241,0.2);
          border-radius: 20px;
          padding: 28px;
          backdrop-filter: blur(12px);
          margin-bottom: 28px;
          transition: border-color 0.3s;
        }
        .input-card:focus-within {
          border-color: rgba(99,102,241,0.5);
        }

        .input-label {
          font-size: 12px;
          font-weight: 600;
          color: #64748b;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          margin-bottom: 10px;
          display: block;
        }

        .input-row {
          display: flex;
          gap: 12px;
        }

        .input-field {
          flex: 1;
          background: rgba(30,41,59,0.6);
          border: 1px solid rgba(71,85,105,0.4);
          border-radius: 12px;
          padding: 14px 18px;
          font-size: 14px;
          font-family: 'Space Mono', monospace;
          color: #f1f5f9;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .input-field::placeholder { color: #475569; }
        .input-field:focus {
          border-color: #6366f1;
          box-shadow: 0 0 0 3px rgba(99,102,241,0.15);
        }

        .btn-scan {
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          border: none;
          border-radius: 12px;
          padding: 14px 28px;
          font-size: 14px;
          font-weight: 700;
          color: white;
          cursor: pointer;
          transition: opacity 0.2s, transform 0.1s, box-shadow 0.2s;
          white-space: nowrap;
          box-shadow: 0 4px 20px rgba(99,102,241,0.3);
        }
        .btn-scan:hover:not(:disabled) {
          opacity: 0.9;
          transform: translateY(-1px);
          box-shadow: 0 8px 30px rgba(99,102,241,0.4);
        }
        .btn-scan:active:not(:disabled) { transform: translateY(0); }
        .btn-scan:disabled { opacity: 0.5; cursor: not-allowed; }

        /* Loader */
        .loader {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          padding: 48px;
          background: rgba(15,23,42,0.8);
          border: 1px solid rgba(99,102,241,0.2);
          border-radius: 20px;
          backdrop-filter: blur(12px);
        }
        .spinner {
          width: 40px; height: 40px;
          border: 3px solid rgba(99,102,241,0.2);
          border-top-color: #6366f1;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .loader-text { color: #64748b; font-size: 14px; }

        /* Error box */
        .error-box {
          background: rgba(239,68,68,0.08);
          border: 1px solid rgba(239,68,68,0.3);
          border-radius: 16px;
          padding: 20px 24px;
          color: #fca5a5;
          font-size: 14px;
          display: flex;
          align-items: center;
          gap: 12px;
        }

        /* Result card */
        .result-card {
          background: rgba(15,23,42,0.8);
          border: 1px solid rgba(99,102,241,0.2);
          border-radius: 20px;
          padding: 28px;
          backdrop-filter: blur(12px);
          animation: fadeIn 0.4s ease;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .result-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 24px;
          flex-wrap: wrap;
          gap: 12px;
        }

        .token-name { font-size: 22px; font-weight: 800; }
        .token-symbol {
          font-family: 'Space Mono', monospace;
          font-size: 13px;
          color: #6366f1;
          background: rgba(99,102,241,0.1);
          border: 1px solid rgba(99,102,241,0.2);
          border-radius: 6px;
          padding: 3px 10px;
          margin-left: 10px;
        }

        .risk-badge {
          display: flex;
          align-items: center;
          gap: 8px;
          background: rgba(239,68,68,0.12);
          border: 1px solid rgba(239,68,68,0.4);
          border-radius: 999px;
          padding: 8px 16px;
          font-size: 13px;
          font-weight: 700;
          color: #f87171;
          animation: blink 1.5s ease-in-out infinite;
        }
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }

        .safe-badge {
          display: flex;
          align-items: center;
          gap: 8px;
          background: rgba(34,197,94,0.12);
          border: 1px solid rgba(34,197,94,0.3);
          border-radius: 999px;
          padding: 8px 16px;
          font-size: 13px;
          font-weight: 700;
          color: #4ade80;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 14px;
          margin-bottom: 24px;
        }

        .stat-box {
          background: rgba(30,41,59,0.5);
          border: 1px solid rgba(71,85,105,0.3);
          border-radius: 14px;
          padding: 18px 20px;
        }
        .stat-label {
          font-size: 11px;
          font-weight: 600;
          color: #475569;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          margin-bottom: 8px;
        }
        .stat-value {
          font-size: 24px;
          font-weight: 800;
          font-family: 'Space Mono', monospace;
          color: #f1f5f9;
        }
        .stat-value.danger { color: #f87171; }

        .divider {
          height: 1px;
          background: rgba(71,85,105,0.3);
          margin: 24px 0;
        }

        .gpt-section-title {
          font-size: 12px;
          font-weight: 600;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          margin-bottom: 14px;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .gpt-icon {
          width: 18px; height: 18px;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          border-radius: 4px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 10px;
        }

        .gpt-box {
          background: rgba(99,102,241,0.06);
          border: 1px solid rgba(99,102,241,0.15);
          border-radius: 14px;
          padding: 20px;
          font-size: 14px;
          line-height: 1.8;
          color: #cbd5e1;
          white-space: pre-wrap;
        }

        .gpt-error {
          background: rgba(251,191,36,0.06);
          border: 1px solid rgba(251,191,36,0.2);
          border-radius: 14px;
          padding: 16px 20px;
          font-size: 13px;
          color: #fbbf24;
        }

        @media (max-width: 500px) {
          .input-row { flex-direction: column; }
          .stats-grid { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="bg-grid" />
      <div className="glow-orb orb-1" />
      <div className="glow-orb orb-2" />

      <div className="container">
        {/* Header */}
        <div className="badge">
          <div className="badge-dot" />
          Solana Token Scanner
        </div>
        <h1>Detectá estafas<br />antes de invertir</h1>
        <p className="subtitle">
          Ingresá la dirección de un contrato de Solana y obtenés precio, liquidez y un análisis de riesgo generado por IA.
        </p>

        {/* Input */}
        <div className="input-card">
          <label className="input-label">Dirección del contrato</label>
          <div className="input-row">
            <input
              className="input-field"
              type="text"
              placeholder="EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"
              value={contrato}
              onChange={(e) => setContrato(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && escanear()}
            />
            <button
              className="btn-scan"
              onClick={escanear}
              disabled={cargando || !contrato.trim()}
            >
              {cargando ? "Escaneando..." : "🔍 Escanear"}
            </button>
          </div>
        </div>

        {/* Loading */}
        {cargando && (
          <div className="loader">
            <div className="spinner" />
            <p className="loader-text">Consultando DexScreener y analizando con IA...</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="error-box">
            <span style={{ fontSize: 20 }}>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {/* Result */}
        {resultado && !error && (
          <div className="result-card">
            <div className="result-header">
              <div>
                <span className="token-name">{resultado.nombre}</span>
                <span className="token-symbol">{resultado.simbolo}</span>
              </div>
              {resultado.riesgo_liquidez ? (
                <div className="risk-badge">⚠️ RIESGO DE LIQUIDEZ</div>
              ) : (
                <div className="safe-badge">✅ Liquidez OK</div>
              )}
            </div>

            <div className="stats-grid">
              <div className="stat-box">
                <div className="stat-label">💰 Precio</div>
                <div className="stat-value">
                  {formatearPrecio(resultado.precio_usd)}
                </div>
              </div>
              <div className="stat-box">
                <div className="stat-label">🌊 Liquidez</div>
                <div className={`stat-value ${resultado.riesgo_liquidez ? "danger" : ""}`}>
                  {formatearLiquidez(resultado.liquidez_usd)}
                </div>
              </div>
            </div>

            {(resultado.analisis_gpt || resultado.error_gpt) && (
              <>
                <div className="divider" />
                <div className="gpt-section-title">
                  <div className="gpt-icon">✦</div>
                  Análisis de IA (GPT-4o-mini)
                </div>
                {resultado.analisis_gpt ? (
                  <div className="gpt-box">{resultado.analisis_gpt}</div>
                ) : (
                  <div className="gpt-error">⚠️ {resultado.error_gpt}</div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
