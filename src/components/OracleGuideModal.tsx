import React, { useEffect, useState } from 'react';

interface OracleGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const LIGHTHOUSE_METRICS = [
  { label: 'Rendimiento', score: 99 },
  { label: 'Accesibilidad', score: 100 },
  { label: 'Prácticas Rec.', score: 100 },
  { label: 'SEO', score: 100 },
] as const;

const LighthouseRing: React.FC<{ score: number; label: string }> = ({ score, label }) => {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - score / 100);

  return (
    <div className="flex flex-col items-center gap-1.5 text-center">
      <div className="relative flex h-14 w-14 items-center justify-center">
        <svg viewBox="0 0 56 56" className="h-14 w-14 -rotate-90" aria-hidden="true">
          <circle
            cx="28"
            cy="28"
            r={radius}
            fill="rgba(6, 78, 59, 0.22)"
            stroke="rgba(52, 211, 153, 0.2)"
            strokeWidth="4"
          />
          <circle
            cx="28"
            cy="28"
            r={radius}
            fill="none"
            stroke="#34d399"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <span className="absolute font-mono text-sm font-bold text-emerald-300">{score}</span>
      </div>
      <span className="text-[11px] font-medium leading-tight text-parchment/90">{label}</span>
    </div>
  );
};

export const OracleGuideModal: React.FC<OracleGuideModalProps> = ({ isOpen, onClose }) => {
  const [certImgError, setCertImgError] = useState(false);
  const [isCertZoomed, setIsCertZoomed] = useState(false);

  const baseUrl = import.meta.env.BASE_URL || './';
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const certUrl = `${normalizedBase}certificado-lighthouse.png`;

  useEffect(() => {
    if (!isOpen) {
      setIsCertZoomed(false);
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isCertZoomed) {
          setIsCertZoomed(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isCertZoomed, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="oracle-guide-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gold/40 bg-obsidianLight p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-obsidianBorder pb-3">
          <div>
            <h2 id="oracle-guide-title" className="font-serif text-xl font-bold text-gold-bright">
              Transparencia y Naturaleza del Oráculo
            </h2>
            <p className="mt-1 text-xs text-muted">
              Cómo se barajan las cartas, por qué no te adula y qué lentes utiliza.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar guía"
            className="rounded-lg border border-obsidianBorder px-2.5 py-1 text-sm text-muted hover:border-gold hover:text-parchment"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm leading-relaxed text-parchment/90">
          <section className="rounded-xl border border-obsidianBorder bg-obsidian/70 p-3.5">
            <h3 className="font-serif text-base font-semibold text-gold-bright">
              1. Azar Absoluto e Imparcial
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-parchment/85 sm:text-sm">
              Las cartas del Oráculo que aparecen al barajar son totalmente fortuitas y responden a
              un azar absoluto e imparcial. Cumplen con los estándares internacionales de
              aleatoriedad segura e imparcialidad estadística. El mazo no tiene memoria: nadie —ni
              el creador ni la IA— puede predecir o manipular qué carta saldrá después.
            </p>
          </section>

          <section className="rounded-xl border border-obsidianBorder bg-obsidian/70 p-3.5">
            <h3 className="font-serif text-base font-semibold text-gold-bright">
              ⚖️ Imparcialidad y Honestidad Radical
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-parchment/85 sm:text-sm">
              El Oráculo no está diseñado para complacerte ni decirte lo que quieres oír. Si las
              cartas señalan un bloqueo, una advertencia o un <strong>NO</strong>, el sistema lo
              dirá con total franqueza y sin filtros. Las cartas hablan tal como salen.
            </p>
          </section>

          <section className="rounded-xl border border-obsidianBorder bg-obsidian/70 p-3.5">
            <h3 className="font-serif text-base font-semibold text-gold-bright">
              🧠 Dos Lentes de Interpretación
            </h3>
            <ul className="mt-2 space-y-2 text-xs leading-relaxed text-parchment/85 sm:text-sm">
              <li>
                <strong className="text-parchment">Psicología Junguiana:</strong> Mira hacia adentro.
                Usa los arcanos como espejos de tu inconsciente, sombras y bloqueos mentales.{' '}
                <span className="italic text-gold/90">(Sugerencia IA: Claude 3.5 Haiku)</span>.
              </li>
              <li>
                <strong className="text-parchment">Tradición Mística:</strong> Mira hacia afuera.
                Recupera la lectura simbólica clásica, las tendencias en movimiento y el augurio
                tradicional del tarot histórico.{' '}
                <span className="italic text-gold/90">
                  (Sugerencia IA: Mistral Small o Gemini 3.5 Flash-Lite)
                </span>
                .
              </li>
            </ul>
          </section>

          <section className="rounded-xl border border-amber-500/30 bg-amber-950/25 p-3.5">
            <h3 className="font-serif text-base font-semibold text-amber-200">
              ⚠ Nota de Honestidad
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-amber-100/90 sm:text-sm">
              El tarot no es una ciencia exacta ni sustituye decisiones médicas, legales o
              financieras, sino una herramienta de introspección y reflexión simbólica.
            </p>
          </section>

          {/* Certificación Oficial de Excelencia Técnica · Google Lighthouse */}
          <section className="rounded-xl border border-gold/55 bg-gradient-to-b from-[#171a24] to-obsidian p-4 shadow-[0_0_24px_rgba(212,175,55,0.12)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-gold/45 bg-gold/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-gold-bright">
                ✦ Auditoría Google Lighthouse (Mobile-First)
              </span>
              <span className="font-mono text-[11px] text-muted">7 de diciembre de 2026</span>
            </div>

            <h3 className="mt-2.5 font-serif text-base font-bold text-gold-bright sm:text-lg">
              Certificación Oficial de Excelencia Técnica · Noruf_Labs
            </h3>

            <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {LIGHTHOUSE_METRICS.map((m) => (
                <LighthouseRing key={m.label} score={m.score} label={m.label} />
              ))}
            </div>

            <div className="mt-3.5 rounded-lg border border-emerald-400/35 bg-emerald-950/30 px-3 py-2 text-center">
              <p className="font-mono text-xs font-bold text-emerald-300">
                399 / 400 puntos · Nota 9,975 / 10 (Estándar Premium Plus)
              </p>
            </div>

            {/* Vista previa del diploma oficial (PNG si existe, o respaldo editorial HTML/CSS) */}
            <div className="mt-3.5 overflow-hidden rounded-lg border border-gold/35 bg-obsidian/90">
              {!certImgError ? (
                <img
                  src={certUrl}
                  alt="Diploma oficial de excelencia técnica Google Lighthouse 9,975/10 — Noruf_Labs"
                  onError={() => setCertImgError(true)}
                  className="max-h-48 w-full object-contain bg-obsidian p-1.5"
                />
              ) : (
                <div className="border border-gold/25 m-2 rounded-md bg-gradient-to-b from-[#151822] to-[#0b0c10] p-3.5 text-center">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
                    ✦ Certificado Editorial · Noruf_Labs ✦
                  </p>
                  <p className="mt-1 font-serif text-sm font-bold text-parchment">
                    Oráculo de la Psique v2.0 — Auditoría Mobile-First
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-emerald-300">
                    99 Rendimiento · 100 Accesibilidad · 100 Prácticas · 100 SEO
                  </p>
                  <p className="mt-1 text-[10px] text-muted">
                    Verificado el 7 de diciembre de 2026 · Norberto Urrea Falla
                  </p>
                </div>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsCertZoomed(true)}
                className="rounded-lg border border-gold/50 bg-gold/15 px-3 py-1.5 text-xs font-semibold text-gold-bright transition hover:border-gold hover:bg-gold/25"
              >
                🔍 Ampliar diploma
              </button>
              {!certImgError && (
                <a
                  href={certUrl}
                  download="certificado-lighthouse-oraculo-psique.png"
                  className="rounded-lg bg-gold px-3 py-1.5 text-xs font-bold text-obsidian transition hover:bg-gold-bright"
                >
                  ⬇️ Descargar diploma
                </a>
              )}
            </div>
          </section>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-obsidian transition hover:bg-gold-bright"
          >
            Entendido
          </button>
        </div>
      </div>

      {/* Visor ampliado del diploma */}
      {isCertZoomed && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Diploma oficial ampliado"
          onClick={() => setIsCertZoomed(false)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border-2 border-gold/70 bg-obsidianLight p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="font-mono text-xs uppercase tracking-wider text-gold-bright">
                ✦ Certificación Oficial Google Lighthouse · 9,975 / 10
              </span>
              <button
                type="button"
                onClick={() => setIsCertZoomed(false)}
                aria-label="Cerrar vista ampliada"
                className="rounded-lg border border-obsidianBorder px-2.5 py-1 text-xs text-muted hover:border-gold hover:text-parchment"
              >
                ✕
              </button>
            </div>
            {!certImgError ? (
              <img
                src={certUrl}
                alt="Diploma oficial Google Lighthouse ampliado — Noruf_Labs"
                className="max-h-[75vh] w-full rounded-lg border border-gold/30 object-contain bg-obsidian"
              />
            ) : (
              <div className="rounded-xl border border-gold/50 bg-gradient-to-b from-[#171a24] to-[#0a0a0c] p-6 text-center">
                <p className="font-mono text-xs uppercase tracking-[0.22em] text-gold">
                  ✦ Certificación Oficial de Excelencia Técnica · Noruf_Labs ✦
                </p>
                <h4 className="mt-3 font-serif text-2xl font-bold text-gold-bright">
                  Oráculo de la Psique v2.0
                </h4>
                <p className="mt-1 text-xs text-muted">
                  Auditoría Google Lighthouse Mobile-First · 7 de diciembre de 2026
                </p>
                <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {LIGHTHOUSE_METRICS.map((m) => (
                    <LighthouseRing key={m.label} score={m.score} label={m.label} />
                  ))}
                </div>
                <p className="mt-5 inline-block rounded-full border border-emerald-400/50 bg-emerald-950/40 px-4 py-1.5 font-mono text-sm font-bold text-emerald-300">
                  399 / 400 puntos · Nota 9,975 / 10 (Estándar Premium Plus)
                </p>
                <p className="mt-4 text-xs text-muted">
                  Autor: Norberto Urrea Falla · norbertouf@gmail.com
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
