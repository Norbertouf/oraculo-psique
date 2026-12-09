import React, { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  extractFallbackHeadline,
  parseHeroVerdict,
  type VerdictBadge,
} from '../core/verdictParser';
import { downloadShareCardPng } from '../services/shareCardService';
import {
  detectProviderFromApiKey,
  getDefaultModelForProvider,
  LLM_MODELS_BY_PROVIDER,
} from '../services/llm/modelsCatalog';
import { loadApiKey } from '../services/storageService';
import type {
  CartaExtraida,
  ConfiguracionOraculo,
  EnfoqueOraculo,
  LecturaResultado,
  MotorLectura,
  ProveedorLLM,
  VozOraculo,
} from '../types/oracle';
import { TarotCardSvg } from './TarotCardSvg';

const PROVIDER_META: Record<
  ProveedorLLM,
  { optionLabel: string; keyLabel: string; placeholder: string }
> = {
  gemini: { optionLabel: 'Google Gemini (Gratis)', keyLabel: 'GEMINI', placeholder: 'AIza...' },
  openai: { optionLabel: 'OpenAI (gpt-4o-mini)', keyLabel: 'OPENAI', placeholder: 'sk-...' },
  groq: { optionLabel: 'Groq (Llama 3.3 70B)', keyLabel: 'GROQ', placeholder: 'gsk_...' },
  anthropic: { optionLabel: 'Anthropic (Claude 3.5)', keyLabel: 'ANTHROPIC', placeholder: 'sk-ant-...' },
  deepseek: { optionLabel: 'DeepSeek (deepseek-chat)', keyLabel: 'DEEPSEEK', placeholder: 'sk-...' },
  mistral: { optionLabel: 'Mistral (mistral-small)', keyLabel: 'MISTRAL', placeholder: 'Clave API de Mistral...' },
};

const PROVIDER_LIST: ProveedorLLM[] = [
  'gemini',
  'openai',
  'groq',
  'anthropic',
  'deepseek',
  'mistral',
];

interface ReadingResultProps {
  lectura: LecturaResultado | null;
  cartas: CartaExtraida[];
  config: ConfiguracionOraculo;
  isReinterpreting: boolean;
  apiError: string | null;
  fallbackNotice: string | null;
  isSaved: boolean;
  onReinterpretar: (nuevoConfig: ConfiguracionOraculo) => void | Promise<void>;
  onAdaptSilentQuestion?: (nuevaPregunta: string) => void | Promise<void>;
  onRetryByok: () => void;
  onOpenGuide: () => void;
  onSaveToJournal: () => void;
  onExportPdf: () => void;
  onDownloadMarkdown: () => void;
  onNewReading: () => void;
  onFallbackLocal: () => void;
  advancedUnlocked?: boolean;
}

export const ReadingResult: React.FC<ReadingResultProps> = ({
  lectura,
  cartas,
  config,
  isReinterpreting,
  apiError,
  fallbackNotice,
  isSaved,
  onReinterpretar,
  onAdaptSilentQuestion,
  onRetryByok,
  onOpenGuide,
  onSaveToJournal,
  onExportPdf,
  onDownloadMarkdown,
  onNewReading,
  onFallbackLocal,
  advancedUnlocked = false,
}) => {
  const [showFullReading, setShowFullReading] = useState(false);
  const [isExportingCard, setIsExportingCard] = useState(false);
  const [isBarOpen, setIsBarOpen] = useState(false);
  const [showReintAdvanced, setShowReintAdvanced] = useState(advancedUnlocked);
  const [showKey, setShowKey] = useState(false);
  const [draftConfig, setDraftConfig] = useState<ConfiguracionOraculo>(config);
  const [autoDetectedNotice, setAutoDetectedNotice] = useState<string | null>(null);
  const [silentQuestionDraft, setSilentQuestionDraft] = useState('');

  useEffect(() => {
    setDraftConfig(config);
  }, [config]);

  useEffect(() => {
    setShowFullReading(false);
    if (lectura?.pregunta.trim()) {
      setSilentQuestionDraft('');
    }
  }, [lectura?.id, lectura?.fechaIso, lectura?.pregunta]);

  useEffect(() => {
    setShowReintAdvanced(advancedUnlocked);
  }, [advancedUnlocked]);

  if (!lectura && !apiError) return null;

  const handleDraftProviderChange = (nextProvider: ProveedorLLM) => {
    setAutoDetectedNotice(null);
    setDraftConfig((prev) => ({
      ...prev,
      proveedor: nextProvider,
      modelo: getDefaultModelForProvider(nextProvider),
      apiKey: loadApiKey(nextProvider),
    }));
  };

  const handleDraftApiKeyChange = (nextKey: string) => {
    const detected = detectProviderFromApiKey(nextKey, draftConfig.proveedor);
    if (detected && detected !== draftConfig.proveedor) {
      setAutoDetectedNotice(
        `✨ Proveedor detectado automáticamente por el formato de tu clave (${PROVIDER_META[detected].keyLabel}).`,
      );
      setDraftConfig((prev) => ({
        ...prev,
        proveedor: detected,
        modelo: getDefaultModelForProvider(detected),
        apiKey: nextKey,
      }));
      return;
    }

    if (!nextKey.trim()) {
      setAutoDetectedNotice(null);
    }
    setDraftConfig((prev) => ({ ...prev, apiKey: nextKey }));
  };

  const hero = lectura ? parseHeroVerdict(lectura.markdown) : null;
  const verdictHeadline = lectura
    ? (hero?.sentence || extractFallbackHeadline(lectura.markdown))
        .replace(/\s*\*\*Para comentar en la mesa:\*\*[\s\S]*$/i, '')
        .replace(/\s*Para comentar en la mesa:[\s\S]*$/i, '')
        .trim()
    : '';

  const badgeStyles: Record<VerdictBadge['kind'], string> = {
    yes: 'border-emerald-400/50 bg-emerald-950/60 text-emerald-300',
    no: 'border-rose-400/50 bg-rose-950/60 text-rose-200',
    cond: 'border-gold/70 bg-gold/15 text-gold-bright',
  };

  return (
    <section aria-label="Resultado de la Lectura" className="no-print space-y-6">
      {/* 1. CARTAS REVELADAS EN PRIMER PLANO */}
      {cartas.length > 0 && (
        <div className="rounded-2xl border border-gold/30 bg-obsidianLight/70 p-4 sm:p-6">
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
                  revelada={true}
                  posicion={cartas[0].posicion}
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
                          revelada={true}
                          posicion={carta.posicion}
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
                          revelada={true}
                          posicion={carta.posicion}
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
                  revelada={true}
                  posicion={carta.posicion}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. VEREDICTO DEL ORÁCULO EN PRIMER PLANO (DEBAJO DE LAS CARTAS) */}
      {lectura && (
        <div className="animate-card-reveal rounded-2xl border border-gold/60 bg-gradient-to-b from-[#171a24] to-obsidianLight p-5 shadow-[0_0_28px_rgba(212,175,55,0.12)] sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {hero ? (
              <span
                className={`inline-flex items-center rounded-full border px-3.5 py-1 font-mono text-xs font-bold tracking-wider ${
                  badgeStyles[hero.badge.kind]
                }`}
              >
                {hero.badge.label}
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full border border-gold/60 bg-gold/15 px-3.5 py-1 font-mono text-xs font-bold tracking-wider text-gold-bright">
                SÍ, CON ESTA CONDICIÓN
              </span>
            )}
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
              VEREDICTO DEL ORÁCULO
            </span>
          </div>

          <p className="mt-4 font-serif text-2xl font-semibold leading-snug text-amber-50 sm:text-3xl">
            &ldquo;{verdictHeadline}&rdquo;
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <p>
              Consulta:{' '}
              {lectura.pregunta.trim() ? (
                <span className="italic text-parchment/80">&ldquo;{lectura.pregunta}&rdquo;</span>
              ) : (
                <span className="italic text-gold/85">
                  🤫 Consulta íntima en silencio (cuestión reservada)
                </span>
              )}
            </p>
            {lectura.extraidaEnSilencio && lectura.pregunta.trim() && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-2.5 py-0.5 font-mono text-[11px] text-gold-bright">
                <span aria-hidden="true">🔒</span>
                <span>Cartas extraídas previamente en silencio (Azar verificado)</span>
              </span>
            )}
          </div>
        </div>
      )}

      {/* Aviso informativo transparente cuando BYOK cae a Motor Local por falta de API Key */}
      {fallbackNotice && (
        <div
          role="status"
          className="rounded-xl border border-amber-500/35 bg-amber-950/25 px-4 py-2.5 text-xs text-amber-200/95 sm:text-sm"
        >
          ℹ️ {fallbackNotice}
        </div>
      )}

      {/* Error BYOK + Reintentar o Fallback al Motor Local */}
      {apiError && (
        <div
          role="alert"
          className="rounded-2xl border border-red-500/40 bg-red-950/30 p-4 text-sm text-red-200 sm:p-5"
        >
          <p className="font-semibold text-red-100">No se pudo completar la lectura con IA externa</p>
          <p className="mt-1 text-xs leading-relaxed text-red-200/90">{apiError}</p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={isReinterpreting}
              onClick={onRetryByok}
              className="rounded-xl border border-gold/50 bg-obsidian px-4 py-2 text-xs font-semibold text-gold-bright transition hover:bg-gold/10 disabled:opacity-50 sm:text-sm"
            >
              {isReinterpreting ? 'Reintentando...' : '🔄 Reintentar con IA'}
            </button>
            <button
              type="button"
              disabled={isReinterpreting}
              onClick={onFallbackLocal}
              className="rounded-xl bg-gold px-4 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-bright disabled:opacity-50 sm:text-sm"
            >
              ⚡ Generar ahora con Motor Local Gratuito
            </button>
            <button
              type="button"
              onClick={onNewReading}
              className="rounded-xl border border-obsidianBorder bg-obsidian px-4 py-2 text-xs font-medium text-parchment hover:border-gold"
            >
              Nueva Consulta
            </button>
          </div>
        </div>
      )}

      {/* 3. EXPLICACIÓN PROFUNDA DESPLEGABLE + BOTONES DE ACCIÓN */}
      {lectura && (
        <article className="rounded-2xl border border-gold/40 bg-obsidianLight shadow-xl">
          <button
            type="button"
            onClick={() => setShowFullReading((prev) => !prev)}
            aria-expanded={showFullReading}
            className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-obsidian/40 sm:px-7"
          >
            <div>
              <span className="font-serif text-base font-semibold text-gold-bright sm:text-lg">
                📖 Profundizar en la explicación de la lectura
              </span>
              <span className="mt-0.5 block text-xs text-muted">
                La Escena · La Verdad Incómoda / El Giro · El Consejo y Pregunta para la Mesa
              </span>
            </div>
            <span className="shrink-0 font-mono text-sm text-gold">
              {showFullReading ? '▴' : '▾'}
            </span>
          </button>

          {showFullReading && (
            <div className="border-t border-obsidianBorder px-5 pb-5 pt-4 sm:px-7 sm:pb-6">
              <div className="mb-4 space-y-1.5 border-b border-obsidianBorder pb-3 text-xs text-muted">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>
                      Motor:{' '}
                      <strong className="font-mono text-gold">
                        {lectura.motorUsado === 'local'
                          ? 'Motor Local Gratuito (Offline)'
                          : lectura.motorUsado === 'courtesy'
                            ? 'IA de Cortesía (Noruf_Labs)'
                            : `BYOK · ${lectura.motorUsado.toUpperCase()}`}
                      </strong>
                    </span>
                    <span>
                      Enfoque:{' '}
                      <strong className="text-parchment/90">
                        {lectura.enfoque === 'junguiano'
                          ? 'Psicología Junguiana'
                          : 'Tradición Mística'}
                      </strong>
                    </span>
                    {lectura.voz && (
                      <span>
                        Temperamento:{' '}
                        <strong className="text-parchment/90">
                          {lectura.voz === 'reflexivo'
                            ? 'Oráculo Reflexivo'
                            : 'Oráculo Directo'}
                        </strong>
                      </span>
                    )}
                  </div>
                  <span>
                    {new Date(lectura.fechaIso).toLocaleString('es-ES', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                </div>
                {lectura.motorUsado === 'local' && (
                  <p className="text-[11px] italic text-muted/85">
                    Síntesis arquetípica básica offline · Conecta una clave gratuita de Google
                    Gemini o Groq para una lectura profunda con IA.
                  </p>
                )}
              </div>

              <div className="space-y-4 text-sm leading-relaxed text-parchment/95 sm:text-base">
                <ReactMarkdown
                  components={{
                    h3: ({ children }) => (
                      <h3 className="mt-5 font-serif text-lg font-bold text-gold-bright sm:text-xl">
                        {children}
                      </h3>
                    ),
                    blockquote: ({ children }) => (
                      <blockquote className="rounded-r-xl border-l-4 border-gold bg-obsidian/70 px-4 py-3 font-serif text-base italic text-gold-bright">
                        {children}
                      </blockquote>
                    ),
                    p: ({ children }) => <p className="leading-7 text-parchment/90">{children}</p>,
                    hr: () => <hr className="my-4 border-obsidianBorder" />,
                    strong: ({ children }) => (
                      <strong className="font-semibold text-gold-bright">{children}</strong>
                    ),
                  }}
                >
                  {hero ? hero.bodyMarkdown : lectura.markdown}
                </ReactMarkdown>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2.5 border-t border-obsidianBorder px-5 py-4 sm:px-7">
            <button
              type="button"
              onClick={onSaveToJournal}
              disabled={isSaved}
              className={`rounded-xl px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${
                isSaved
                  ? 'border border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                  : 'bg-gold text-obsidian hover:bg-gold-bright'
              }`}
            >
              {isSaved ? '✓ Guardado en Diario' : '💾 Guardar en Diario'}
            </button>

            <button
              type="button"
              disabled={isExportingCard}
              onClick={async () => {
                if (!lectura || isExportingCard) return;
                setIsExportingCard(true);
                try {
                  await downloadShareCardPng(lectura);
                } finally {
                  setIsExportingCard(false);
                }
              }}
              aria-label="Guardar tarjeta visual en PNG para compartir"
              className="rounded-xl border border-gold/50 bg-gold/10 px-4 py-2.5 text-xs font-semibold text-gold-bright transition hover:border-gold hover:bg-gold/20 disabled:opacity-60 sm:text-sm"
            >
              {isExportingCard ? '⏳ Generando tarjeta...' : '🖼️ Guardar tarjeta visual'}
            </button>

            <button
              type="button"
              onClick={onExportPdf}
              className="rounded-xl border border-gold/40 bg-obsidian px-4 py-2.5 text-xs font-medium text-gold-bright transition hover:bg-gold/10 sm:text-sm"
            >
              🖨️ Exportar PDF / Imprimir
            </button>

            <button
              type="button"
              onClick={onDownloadMarkdown}
              className="rounded-xl border border-gold/40 bg-obsidian px-4 py-2.5 text-xs font-medium text-gold-bright transition hover:bg-gold/10 sm:text-sm"
            >
              ⬇️ Descargar .md
            </button>

            <button
              type="button"
              onClick={onNewReading}
              className="ml-auto rounded-xl border border-obsidianBorder bg-obsidian px-4 py-2.5 text-xs font-medium text-parchment transition hover:border-gold sm:text-sm"
            >
              🔄 Nueva Consulta
            </button>
          </div>
        </article>
      )}

      {/* 3B. TARJETA DE REVELACIÓN OPCIONAL TRAS CONSULTA EN SILENCIO */}
      {lectura && !lectura.pregunta.trim() && cartas.length > 0 && onAdaptSilentQuestion && (
        <section
          aria-label="Revelar cuestión sobre estas mismas cartas"
          className="rounded-2xl border border-gold/60 bg-gradient-to-b from-[#171a24] to-obsidian p-5 shadow-[0_0_24px_rgba(212,175,55,0.12)] sm:p-6"
        >
          <p className="font-serif text-base leading-relaxed text-gold-bright sm:text-lg">
            🤫 Has consultado en silencio: tus cartas salieron al azar sin conocer tu cuestión.
            ¿Quieres escribir ahora tu pregunta y adapto el significado Directo o Reflexivo de
            estas mismas cartas?
          </p>

          <div className="mt-4 space-y-3">
            <label htmlFor="silent-question-reveal" className="sr-only">
              Escribe ahora tu pregunta reservada
            </label>
            <textarea
              id="silent-question-reveal"
              rows={2}
              value={silentQuestionDraft}
              disabled={isReinterpreting}
              onChange={(e) => setSilentQuestionDraft(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === 'Enter' &&
                  !e.shiftKey &&
                  silentQuestionDraft.trim() &&
                  !isReinterpreting
                ) {
                  e.preventDefault();
                  void onAdaptSilentQuestion(silentQuestionDraft);
                }
              }}
              placeholder="Escribe ahora tu pregunta reservada..."
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="w-full resize-none rounded-xl border border-gold/40 bg-obsidian px-4 py-3 text-sm text-parchment placeholder:text-muted/60 focus:border-gold focus:outline-none disabled:opacity-60"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-[11px] text-gold/80">
                Temperamento activo:{' '}
                <strong className="text-gold-bright">
                  {config.voz === 'reflexivo' ? '🕊️ Oráculo Reflexivo' : '⚖️ Oráculo Directo'}
                </strong>
              </span>

              <button
                type="button"
                disabled={isReinterpreting || !silentQuestionDraft.trim()}
                onClick={() => {
                  void onAdaptSilentQuestion(silentQuestionDraft);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-gold px-4 py-2.5 text-xs font-bold text-obsidian shadow-md transition hover:bg-gold-bright disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
              >
                {isReinterpreting ? (
                  <>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-obsidian border-t-transparent" />
                    Adaptando lectura...
                  </>
                ) : (
                  'Adaptar lectura a mi cuestión (sin volver a barajar)'
                )}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 4. BARRA COMPACTA: REINTERPRETAR ESTA MISMA TIRADA */}
      {cartas.length > 0 && (
        <div className="rounded-2xl border border-obsidianBorder bg-obsidianLight/90 shadow-md">
          <button
            type="button"
            onClick={() => setIsBarOpen((prev) => !prev)}
            aria-expanded={isBarOpen}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-obsidian/40 sm:px-5"
          >
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-medium text-gold-bright sm:text-sm">
                🔄 Reinterpretar esta misma tirada con otro enfoque
              </span>
              {isReinterpreting && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-2.5 py-0.5 font-mono text-[10px] text-gold-bright">
                  <span className="h-2.5 w-2.5 animate-spin rounded-full border border-gold border-t-transparent" />
                  Reinterpretando...
                </span>
              )}
            </div>
            <span className="font-mono text-xs text-muted">{isBarOpen ? '▴' : '▾'}</span>
          </button>

          {isBarOpen && (
            <div className="space-y-3.5 border-t border-obsidianBorder px-4 py-4 sm:px-5">
              {/* Enfoque compacto (siempre visible al abrir) */}
              <div>
                <span className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-gold">
                  Enfoque
                </span>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {(
                    [
                      { id: 'mistico', label: '✨ Tradición Mística' },
                      { id: 'junguiano', label: '🧠 Psicología Junguiana' },
                    ] as Array<{ id: EnfoqueOraculo; label: string }>
                  ).map((opt) => {
                    const active = draftConfig.enfoque === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isReinterpreting}
                        aria-pressed={active}
                        onClick={() => setDraftConfig((prev) => ({ ...prev, enfoque: opt.id }))}
                        className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition ${
                          active
                            ? 'border-gold bg-gold/15 text-gold-bright'
                            : 'border-obsidianBorder bg-obsidian text-muted hover:border-gold/40 hover:text-parchment'
                        } disabled:opacity-50`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Temperamento compacto */}
              <div>
                <span className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-gold">
                  Temperamento del Oráculo
                </span>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {(
                    [
                      {
                        id: 'directo',
                        label: '⚖️ Oráculo Directo',
                        sub: 'Al grano y literal al Arcano',
                      },
                      {
                        id: 'reflexivo',
                        label: '🕊️ Oráculo Reflexivo',
                        sub: 'Sereno y centrado en el aprendizaje',
                      },
                    ] as Array<{ id: VozOraculo; label: string; sub: string }>
                  ).map((opt) => {
                    const active = draftConfig.voz === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isReinterpreting}
                        aria-pressed={active}
                        onClick={() => setDraftConfig((prev) => ({ ...prev, voz: opt.id }))}
                        className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition ${
                          active
                            ? 'border-gold bg-gold/15 text-gold-bright'
                            : 'border-obsidianBorder bg-obsidian text-muted hover:border-gold/40 hover:text-parchment'
                        } disabled:opacity-50`}
                      >
                        <div>{opt.label}</div>
                        <div className="mt-0.5 text-[11px] opacity-80">{opt.sub}</div>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                  Ante una misma tirada, el Oráculo Directo prioriza la literalidad del símbolo y el
                  Reflexivo su lectura constructiva; sus veredictos pueden diferir.
                </p>
              </div>

              {/* Desplegable discreto para Motor / Proveedor / Modelo / API Key (solo si está desbloqueado) */}
              {advancedUnlocked && (
                <div className="border-t border-obsidianBorder/60 pt-2.5">
                  <button
                    type="button"
                    onClick={() => setShowReintAdvanced((prev) => !prev)}
                    aria-expanded={showReintAdvanced}
                    className="flex w-full items-center justify-between text-left text-[11px] font-medium text-muted transition hover:text-gold-bright"
                  >
                    <span>⚙️ Opciones avanzadas de motor e IA</span>
                    <span className="font-mono">{showReintAdvanced ? '▴' : '▾'}</span>
                  </button>

                  {showReintAdvanced && (
                  <div className="mt-3 space-y-3">
                    <div>
                      <span className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-gold">
                        Motor
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(
                          [
                            { id: 'byok', label: 'IA (BYOK)' },
                            { id: 'local', label: 'Local Gratuito' },
                          ] as Array<{ id: MotorLectura; label: string }>
                        ).map((opt) => {
                          const active = draftConfig.motor === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={isReinterpreting}
                              onClick={() => setDraftConfig((prev) => ({ ...prev, motor: opt.id }))}
                              className={`rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition ${
                                active
                                  ? 'border-gold bg-gold/15 text-gold-bright'
                                  : 'border-obsidianBorder bg-obsidian text-muted hover:border-gold/40 hover:text-parchment'
                              } disabled:opacity-50`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {draftConfig.motor === 'byok' && (
                      <div className="space-y-2.5 rounded-xl border border-gold/25 bg-obsidian/70 p-3">
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="reint-provider"
                              className="mb-1 block text-[11px] text-muted"
                            >
                              Proveedor
                            </label>
                            <select
                              id="reint-provider"
                              disabled={isReinterpreting}
                              value={draftConfig.proveedor}
                              onChange={(e) =>
                                handleDraftProviderChange(e.target.value as ProveedorLLM)
                              }
                              className="w-full rounded-lg border border-obsidianBorder bg-obsidianLight px-2.5 py-1.5 text-xs text-parchment focus:border-gold focus:outline-none disabled:opacity-50"
                            >
                              {PROVIDER_LIST.map((p) => (
                                <option key={p} value={p}>
                                  {PROVIDER_META[p].optionLabel}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label
                              htmlFor="reint-model"
                              className="mb-1 block text-[11px] text-muted"
                            >
                              Modelo
                            </label>
                            <select
                              id="reint-model"
                              disabled={isReinterpreting}
                              value={
                                draftConfig.modelo ||
                                getDefaultModelForProvider(draftConfig.proveedor)
                              }
                              onChange={(e) =>
                                setDraftConfig((prev) => ({ ...prev, modelo: e.target.value }))
                              }
                              className="w-full rounded-lg border border-obsidianBorder bg-obsidianLight px-2.5 py-1.5 text-xs text-parchment focus:border-gold focus:outline-none disabled:opacity-50"
                            >
                              {LLM_MODELS_BY_PROVIDER[draftConfig.proveedor].map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <label htmlFor="reint-apikey" className="text-[11px] text-muted">
                              API Key ({PROVIDER_META[draftConfig.proveedor].keyLabel})
                            </label>
                            <button
                              type="button"
                              onClick={onOpenGuide}
                              className="text-[11px] text-gold underline hover:text-gold-bright"
                            >
                              ¿Cómo conseguir clave gratis?
                            </button>
                          </div>
                          <div className="flex gap-1.5">
                            <input
                              id="reint-apikey"
                              type={showKey ? 'text' : 'password'}
                              disabled={isReinterpreting}
                              value={draftConfig.apiKey}
                              onChange={(e) => handleDraftApiKeyChange(e.target.value)}
                              placeholder={PROVIDER_META[draftConfig.proveedor].placeholder}
                              autoComplete="off"
                              spellCheck={false}
                              className="w-full rounded-lg border border-obsidianBorder bg-obsidianLight px-2.5 py-1.5 font-mono text-xs text-parchment placeholder:text-muted/50 focus:border-gold focus:outline-none disabled:opacity-50"
                            />
                            <button
                              type="button"
                              onClick={() => setShowKey((prev) => !prev)}
                              className="rounded-lg border border-obsidianBorder bg-obsidianLight px-2.5 py-1.5 text-[11px] text-muted hover:border-gold hover:text-parchment"
                            >
                              {showKey ? 'Ocultar' : 'Ver'}
                            </button>
                          </div>
                          {autoDetectedNotice && (
                            <p role="status" className="mt-1 text-[11px] text-gold-bright">
                              {autoDetectedNotice}
                            </p>
                          )}
                          {!draftConfig.apiKey.trim() && (
                            <p className="mt-1 text-[11px] text-muted">
                              Sin API Key se usará automáticamente el Motor Local Gratuito.
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
                </div>
              )}

              <div className="flex items-center justify-end">
                <button
                  type="button"
                  disabled={isReinterpreting}
                  onClick={() => {
                    void onReinterpretar(draftConfig);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-gold px-4 py-2 text-xs font-bold text-obsidian transition hover:bg-gold-bright disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
                >
                  {isReinterpreting ? (
                    <>
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-obsidian border-t-transparent" />
                      Reinterpretando...
                    </>
                  ) : (
                    'Reinterpretar tirada'
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
