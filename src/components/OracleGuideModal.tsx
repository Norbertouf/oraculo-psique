import React, { useEffect } from 'react';

interface OracleGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OracleGuideModal: React.FC<OracleGuideModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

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
              🎲 Azar Criptográfico Real (Sin trucos ni secuencias)
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-parchment/85 sm:text-sm">
              Las cartas se barajan usando entropía criptográfica real de tu sistema operativo (
              <code className="font-mono text-gold">crypto.getRandomValues</code> con{' '}
              <em>rejection sampling</em> sin sesgo). El mazo no tiene memoria: nadie —ni el creador
              ni la IA— puede predecir o manipular qué carta saldrá después. Cada tirada es
              matemáticamente única.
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
    </div>
  );
};
