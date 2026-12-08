import React, { useEffect, useRef, useState } from 'react';

interface HeaderProps {
  journalCount: number;
  onNewReading: () => void;
  onOpenJournal: () => void;
  onClearJournal?: () => void;
  onOpenOracleGuide: () => void;
  onUnlockAdvanced?: () => void;
}

const UNLOCK_TAP_COUNT = 5;
const UNLOCK_WINDOW_MS = 3000;

export const Header: React.FC<HeaderProps> = ({
  journalCount,
  onNewReading,
  onOpenJournal,
  onClearJournal,
  onOpenOracleGuide,
  onUnlockAdvanced,
}) => {
  const [confirmQuickClear, setConfirmQuickClear] = useState(false);
  const badgeTapTimestampsRef = useRef<number[]>([]);

  useEffect(() => {
    if (journalCount === 0) {
      setConfirmQuickClear(false);
    }
  }, [journalCount]);

  const handleNorufBadgeClick = () => {
    if (!onUnlockAdvanced) return;
    const now = Date.now();
    const recent = badgeTapTimestampsRef.current.filter((ts) => now - ts <= UNLOCK_WINDOW_MS);
    recent.push(now);
    if (recent.length >= UNLOCK_TAP_COUNT) {
      badgeTapTimestampsRef.current = [];
      onUnlockAdvanced();
      return;
    }
    badgeTapTimestampsRef.current = recent;
  };
  return (
    <header className="no-print border-b border-obsidianBorder bg-obsidian/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-serif text-2xl font-bold tracking-wide text-gold-bright sm:text-3xl">
              🔮 Oráculo de la Psique
            </h1>
            <p className="mt-0.5 text-xs text-muted sm:text-sm">
              Inteligencia Arquetípica y Tarot Evolutivo · 100% Privado en tu Navegador
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onNewReading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gold/50 bg-gold/15 px-3 py-2 text-xs font-semibold text-gold-bright transition hover:border-gold hover:bg-gold/25 sm:text-sm"
            >
              <span aria-hidden="true">🔄</span>
              <span>Nueva Consulta</span>
            </button>

            <button
              type="button"
              onClick={onOpenOracleGuide}
              className="inline-flex items-center gap-1.5 rounded-lg border border-obsidianBorder bg-obsidianLight px-3 py-2 text-xs font-medium text-parchment transition hover:border-gold hover:text-gold-bright sm:text-sm"
            >
              <span aria-hidden="true">🛡️</span>
              <span>¿Cómo funciona la lectura?</span>
            </button>

            <button
              type="button"
              onClick={onOpenJournal}
              className="inline-flex items-center gap-2 rounded-lg border border-gold/40 bg-obsidianLight px-3.5 py-2 text-xs font-medium text-gold-bright transition hover:border-gold hover:bg-gold/10 sm:text-sm"
            >
              <span>📖 Diario</span>
              <span className="rounded-full bg-gold/20 px-2 py-0.5 font-mono text-xs text-gold-bright">
                {journalCount}
              </span>
            </button>

            {journalCount > 0 && onClearJournal && (
              !confirmQuickClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmQuickClear(true)}
                  title="Tienes historial guardado en este dispositivo · Pulsar para borrar"
                  aria-label="Borrar historial guardado en este dispositivo"
                  className="inline-flex items-center gap-1 rounded-lg border border-red-500/35 bg-red-950/25 px-2.5 py-2 text-xs font-medium text-red-200 transition hover:border-red-400 hover:bg-red-950/50 sm:text-sm"
                >
                  <span aria-hidden="true">🗑️</span>
                  <span className="hidden sm:inline">Borrar historial</span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/50 bg-red-950/45 px-2.5 py-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      onClearJournal();
                      setConfirmQuickClear(false);
                    }}
                    className="rounded bg-red-600 px-2 py-0.5 font-bold text-white hover:bg-red-500"
                  >
                    Sí, borrar todo
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmQuickClear(false)}
                    aria-label="Cancelar borrado"
                    className="px-1 text-muted hover:text-parchment"
                  >
                    ✕
                  </button>
                </div>
              )
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
          <button
            type="button"
            onClick={handleNorufBadgeClick}
            className="inline-flex cursor-default select-none items-center gap-1 rounded-full border border-gold/40 bg-gold/10 px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-wide text-gold-bright focus:outline-none focus-visible:ring-1 focus-visible:ring-gold"
          >
            <span aria-hidden="true">✦</span>
            <span>Noruf_Labs</span>
          </button>
          <span aria-hidden="true">|</span>
          <span>
            <strong className="text-parchment/90">Autor:</strong> Norberto Urrea Falla
          </span>
          <span aria-hidden="true">|</span>
          <span className="font-mono italic">norbertouf@gmail.com</span>
          <span aria-hidden="true">|</span>
          <span className="font-mono">WhatsApp: +34 693 79 77 77</span>
        </div>

        <div
          role="note"
          className="rounded-lg border border-amber-500/30 bg-amber-950/25 px-3 py-2 text-xs text-amber-200/90"
        >
          <strong>⚠️ Advertencia de honestidad:</strong> El tarot no es una ciencia demostrada.
          Considéralo una herramienta de entretenimiento introspectivo y reflexión simbólica.
        </div>
      </div>
    </header>
  );
};
