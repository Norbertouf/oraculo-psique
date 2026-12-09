import React, { useRef } from 'react';
import type { CartaExtraida } from '../types/oracle';
import { TarotCardSvg } from './TarotCardSvg';

interface ReadingRitualProps {
  pregunta: string;
  onPreguntaChange: (value: string) => void;
  cartas: CartaExtraida[];
  deckSize?: 22 | 78;
  fase: 'idle' | 'revelando' | 'generando' | 'resultado';
  validationMsg: string | null;
  onBarajar: () => void;
  onModifyQuestion?: () => void;
  onRevelarCarta: (index: number) => void;
  onRevelarTodas: () => void;
}

const MiniCardBack: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 120 170"
    className={`absolute h-12 w-9 rounded border border-gold/40 bg-obsidian sm:h-14 sm:w-10 ${className}`}
    fill="none"
    stroke="#D4AF37"
    strokeWidth="2.4"
  >
    <rect x="8" y="8" width="104" height="154" rx="5" strokeOpacity="0.5" />
    <rect x="16" y="16" width="88" height="138" rx="3" strokeDasharray="4 4" strokeOpacity="0.35" />
    <circle cx="60" cy="85" r="28" strokeOpacity="0.75" />
    <polygon points="60,49 90,101 30,101" strokeOpacity="0.7" />
    <polygon points="60,121 90,69 30,69" strokeOpacity="0.7" />
    <circle cx="60" cy="85" r="6" fill="#D4AF37" fillOpacity="0.85" />
  </svg>
);

export const ReadingRitual: React.FC<ReadingRitualProps> = ({
  pregunta,
  onPreguntaChange,
  cartas,
  deckSize = 22,
  fase,
  validationMsg,
  onBarajar,
  onModifyQuestion,
  onRevelarCarta,
  onRevelarTodas,
}) => {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const todasReveladas = cartas.length > 0 && cartas.every((c) => c.revelada);

  const handleBarajarClick = () => {
    onBarajar();
  };

  return (
    <section aria-label="Ritual de Consulta" className="no-print space-y-5">
      <div className="rounded-2xl border border-obsidianBorder bg-obsidianLight p-4 shadow-lg sm:p-5">
        {fase === 'idle' && (
          <div className="mb-3.5 flex items-center gap-3.5 border-b border-obsidianBorder/60 pb-3.5 sm:mb-4 sm:gap-5 sm:pb-4">
            <div
              aria-hidden="true"
              className="relative flex h-14 w-16 shrink-0 items-center justify-center sm:h-16 sm:w-20"
            >
              <MiniCardBack className="-translate-x-2.5 -rotate-12 opacity-65" />
              <MiniCardBack className="translate-x-2.5 rotate-12 opacity-65" />
              <MiniCardBack className="z-10 border-gold/65 shadow-md shadow-gold/10" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-gold/80">
                {deckSize === 78
                  ? 'Mazo en reposo · Baraja Completa (78 Arcanos)'
                  : 'Mazo en reposo · 22 Arcanos Mayores'}
              </p>
              <p className="mt-0.5 font-serif text-sm italic text-parchment/90 sm:text-base">
                Concéntrate en tu cuestión. El mazo aguarda en silencio.
              </p>
            </div>
          </div>
        )}

        <label htmlFor="pregunta-input" className="mb-2 block font-serif text-base font-semibold text-gold-bright">
          Formula tu consulta con honestidad (el espejo no miente):
        </label>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="relative w-full">
            <textarea
              ref={inputRef}
              id="pregunta-input"
              rows={2}
              value={pregunta}
              disabled={fase === 'revelando' || fase === 'generando'}
              onChange={(e) => onPreguntaChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && fase === 'idle') {
                  e.preventDefault();
                  handleBarajarClick();
                }
              }}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Ej. ¿Qué bloqueo me impide dar el siguiente paso profesional?"
              className="w-full resize-none rounded-xl border border-obsidianBorder bg-obsidian px-4 py-3 pr-10 text-sm text-parchment placeholder:text-muted/60 focus:border-gold focus:outline-none disabled:opacity-60"
            />
            {pregunta.length > 0 && fase === 'idle' && (
              <button
                type="button"
                aria-label="Limpiar pregunta"
                title="Limpiar pregunta"
                onClick={() => {
                  onPreguntaChange('');
                  inputRef.current?.focus();
                }}
                className="absolute right-2.5 top-2.5 rounded-md px-1.5 py-0.5 text-xs text-muted transition hover:bg-obsidianLight hover:text-gold-bright"
              >
                ✕
              </button>
            )}
          </div>
          {fase === 'idle' && (
            <button
              type="button"
              onClick={handleBarajarClick}
              className="shrink-0 rounded-xl bg-gold px-5 py-3 text-sm font-bold text-obsidian shadow-md transition hover:bg-gold-bright active:scale-[0.98]"
            >
              🔮 Barajar y Convocar
            </button>
          )}
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-gold/85">
          🔒 Intimidad y azar limpio: deja este espacio en blanco si quieres pensar tu pregunta en
          silencio. Así comprobarás que las cartas salen al azar antes de revelar tu cuestión.
        </p>

        {validationMsg && (
          <p role="alert" className="mt-2.5 text-xs font-medium text-amber-300">
            {validationMsg}
          </p>
        )}
      </div>

      {cartas.length > 0 && fase !== 'resultado' && (
        <div className="rounded-2xl border border-gold/30 bg-obsidianLight/70 p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-lg font-semibold text-gold-bright">
                Arquetipos Convocados
              </h2>
              <p className="text-xs text-muted">
                {todasReveladas
                  ? 'Procesando la síntesis del oráculo...'
                  : 'Toca cada carta boca abajo para revelarla.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {fase === 'revelando' && onModifyQuestion && (
                <button
                  type="button"
                  onClick={() => {
                    onModifyQuestion();
                    globalThis.setTimeout(() => inputRef.current?.focus(), 0);
                  }}
                  className="rounded-lg border border-obsidianBorder px-3 py-1.5 text-xs font-medium text-muted transition hover:border-gold/50 hover:text-parchment"
                >
                  ← Modificar pregunta
                </button>
              )}
              {!todasReveladas && (
                <button
                  type="button"
                  onClick={onRevelarTodas}
                  className="rounded-lg border border-gold/40 px-3 py-1.5 text-xs font-medium text-gold transition hover:bg-gold/10"
                >
                  Revelar todas
                </button>
              )}
            </div>
          </div>

          {cartas.length === 5 ? (
            <div className="space-y-6">
              <div className="flex justify-center">
                <TarotCardSvg
                  key={`${cartas[0].arcano.id}-0`}
                  arcanoId={cartas[0].arcano.id}
                  simbolo={cartas[0].arcano.simboloSvg}
                  numeroRomano={cartas[0].arcano.numeroRomano}
                  nombre={cartas[0].arcano.nombre}
                  arquetipo={cartas[0].arcano.arquetipo}
                  invertida={cartas[0].invertida}
                  revelada={cartas[0].revelada}
                  posicion={cartas[0].posicion}
                  onClick={() => onRevelarCarta(0)}
                />
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="rounded-xl border border-gold/25 bg-obsidian/50 p-3.5">
                  <p className="mb-3 text-center font-mono text-xs uppercase tracking-wider text-gold">
                    Camino A
                  </p>
                  <div className="grid grid-cols-1 place-items-center gap-4 sm:grid-cols-2">
                    {[1, 2].map((idx) => {
                      const carta = cartas[idx];
                      return (
                        <TarotCardSvg
                          key={`${carta.arcano.id}-${idx}`}
                          arcanoId={carta.arcano.id}
                          simbolo={carta.arcano.simboloSvg}
                          numeroRomano={carta.arcano.numeroRomano}
                          nombre={carta.arcano.nombre}
                          arquetipo={carta.arcano.arquetipo}
                          invertida={carta.invertida}
                          revelada={carta.revelada}
                          posicion={carta.posicion}
                          onClick={() => onRevelarCarta(idx)}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-gold/25 bg-obsidian/50 p-3.5">
                  <p className="mb-3 text-center font-mono text-xs uppercase tracking-wider text-gold">
                    Camino B
                  </p>
                  <div className="grid grid-cols-1 place-items-center gap-4 sm:grid-cols-2">
                    {[3, 4].map((idx) => {
                      const carta = cartas[idx];
                      return (
                        <TarotCardSvg
                          key={`${carta.arcano.id}-${idx}`}
                          arcanoId={carta.arcano.id}
                          simbolo={carta.arcano.simboloSvg}
                          numeroRomano={carta.arcano.numeroRomano}
                          nombre={carta.arcano.nombre}
                          arquetipo={carta.arcano.arquetipo}
                          invertida={carta.invertida}
                          revelada={carta.revelada}
                          posicion={carta.posicion}
                          onClick={() => onRevelarCarta(idx)}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div
              className={`grid place-items-center gap-4 ${
                cartas.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'
              }`}
            >
              {cartas.map((carta, idx) => (
                <TarotCardSvg
                  key={`${carta.arcano.id}-${idx}`}
                  arcanoId={carta.arcano.id}
                  simbolo={carta.arcano.simboloSvg}
                  numeroRomano={carta.arcano.numeroRomano}
                  nombre={carta.arcano.nombre}
                  arquetipo={carta.arcano.arquetipo}
                  invertida={carta.invertida}
                  revelada={carta.revelada}
                  posicion={carta.posicion}
                  onClick={() => onRevelarCarta(idx)}
                />
              ))}
            </div>
          )}

          {fase === 'generando' && (
            <div className="mt-6 flex items-center justify-center gap-3 text-sm text-gold-bright">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-gold border-t-transparent" />
              <span>El espejo está procesando tu lectura...</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
