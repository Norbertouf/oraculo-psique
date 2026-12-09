import React, { useCallback, useEffect, useState } from 'react';
import { drawArcanos } from './core/cryptoShuffle';
import { FULL_DECK, getDeckByMode } from './core/deckData';
import { generateLocalReading } from './core/localEngine';
import { buildMasterPrompt } from './core/promptBuilder';
import { isSilentQuestion, validateQuestionForShuffle } from './core/readingValidation';
import { getLLMAdapter, resolveByokTargetForVoice } from './services/llm/llmFactory';
import {
  generateCourtesyReading,
  getCourtesyRemaining,
  isCourtesyAvailable,
} from './services/llm/courtesyAdapter';
import {
  detectProviderFromApiKey,
  getDefaultModelForProvider,
} from './services/llm/modelsCatalog';
import { LLMError } from './services/llm/types';
import {
  clearAllUserHistory,
  deleteJournalEntry,
  getRememberKeyFlag,
  loadApiKey,
  loadByokUnlocked,
  loadJournal,
  loadLastProvider,
  saveApiKey,
  saveByokUnlocked,
  saveJournalEntry,
  saveLastProvider,
} from './services/storageService';
import {
  downloadJournalMarkdown,
  downloadReadingMarkdown,
  printReadingPdf,
} from './services/exportService';
import type {
  CartaExtraida,
  ConfiguracionOraculo,
  LecturaResultado,
} from './types/oracle';
import { Header } from './components/Header';
import { ConfigPanel } from './components/ConfigPanel';
import { ApiKeyGuideModal } from './components/ApiKeyGuideModal';
import { OracleGuideModal } from './components/OracleGuideModal';
import { ReadingRitual } from './components/ReadingRitual';
import { ReadingResult } from './components/ReadingResult';
import { JournalDrawer } from './components/JournalDrawer';
import { PrintableReading } from './components/PrintableReading';

function createReadingId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `lectura-${Date.now()}`;
}

const PROVIDER_SEARCH_ORDER: readonly ConfiguracionOraculo['proveedor'][] = [
  'openai',
  'gemini',
  'anthropic',
  'deepseek',
  'groq',
  'mistral',
];

function resolveInitialProviderAndKey(): {
  proveedor: ConfiguracionOraculo['proveedor'];
  modelo: string;
  apiKey: string;
} {
  const lastProvider = loadLastProvider();
  let proveedor: ConfiguracionOraculo['proveedor'] = lastProvider ?? 'gemini';
  let apiKey = lastProvider ? loadApiKey(lastProvider) : '';

  if (!apiKey.trim()) {
    for (const candidate of PROVIDER_SEARCH_ORDER) {
      const candidateKey = loadApiKey(candidate);
      if (candidateKey.trim()) {
        proveedor = candidate;
        apiKey = candidateKey;
        break;
      }
    }
  }

  if (apiKey.trim()) {
    const detected = detectProviderFromApiKey(apiKey, proveedor);
    if (detected && detected !== proveedor) {
      proveedor = detected;
    }
  }

  return {
    proveedor,
    modelo: getDefaultModelForProvider(proveedor),
    apiKey,
  };
}

export function App(): React.ReactElement {
  const [config, setConfig] = useState<ConfiguracionOraculo>(() => {
    const initialByok = resolveInitialProviderAndKey();
    return {
      motor: 'byok',
      enfoque: 'mistico',
      voz: 'directo',
      tipoMazo: 'mayores',
      tipoTirada: '1-carta',
      permitirInvertidas: false,
      proveedor: initialByok.proveedor,
      modelo: initialByok.modelo,
      apiKey: initialByok.apiKey,
      recordarClave: getRememberKeyFlag(),
    };
  });

  const [newReadingSeq, setNewReadingSeq] = useState(0);

  const [pregunta, setPregunta] = useState('');
  const [extraidaEnSilencio, setExtraidaEnSilencio] = useState(false);
  const [cartas, setCartas] = useState<CartaExtraida[]>([]);
  const [fase, setFase] = useState<'idle' | 'revelando' | 'generando' | 'resultado'>('idle');
  const [validationMsg, setValidationMsg] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [lecturaActual, setLecturaActual] = useState<LecturaResultado | null>(null);
  const [isReinterpreting, setIsReinterpreting] = useState(false);

  const [journal, setJournal] = useState<LecturaResultado[]>(() => loadJournal());
  const [isSaved, setIsSaved] = useState(false);
  const [isJournalOpen, setIsJournalOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isOracleGuideOpen, setIsOracleGuideOpen] = useState(false);
  const [advancedUnlocked, setAdvancedUnlocked] = useState<boolean>(() => loadByokUnlocked());

  const handleUnlockAdvanced = useCallback(() => {
    saveByokUnlocked(true);
    setAdvancedUnlocked(true);
  }, []);

  const handleConfigChange = useCallback((next: ConfiguracionOraculo) => {
    setConfig((prev) => {
      if (prev.proveedor !== next.proveedor) {
        const keyWasJustTypedOrPasted = next.apiKey !== prev.apiKey && next.apiKey.trim().length > 0;
        if (keyWasJustTypedOrPasted) {
          saveApiKey(next.proveedor, next.apiKey, next.recordarClave);
          return {
            ...next,
            modelo: next.modelo || getDefaultModelForProvider(next.proveedor),
          };
        }
        const storedKey = loadApiKey(next.proveedor);
        if (next.recordarClave || storedKey.trim()) {
          saveLastProvider(next.proveedor);
        }
        return {
          ...next,
          modelo: getDefaultModelForProvider(next.proveedor),
          apiKey: storedKey,
        };
      }
      saveApiKey(next.proveedor, next.apiKey, next.recordarClave);
      return next;
    });
  }, []);

  const buildLecturaObject = useCallback(
    (
      cartasList: readonly CartaExtraida[],
      markdown: string,
      motorUsado: LecturaResultado['motorUsado'],
      overrideConfig?: Pick<ConfiguracionOraculo, 'enfoque' | 'tipoTirada' | 'voz'>,
      overridePregunta?: string,
      overrideSilent?: boolean,
    ): LecturaResultado => ({
      id: createReadingId(),
      fechaIso: new Date().toISOString(),
      pregunta: (overridePregunta !== undefined ? overridePregunta : pregunta).trim(),
      extraidaEnSilencio: overrideSilent ?? extraidaEnSilencio,
      enfoque: overrideConfig?.enfoque ?? config.enfoque,
      voz: overrideConfig?.voz ?? config.voz,
      tipoTirada: overrideConfig?.tipoTirada ?? config.tipoTirada,
      motorUsado,
      cartas: cartasList.map((c) => ({
        id: c.arcano.id,
        nombre: c.arcano.nombre,
        numeroRomano: c.arcano.numeroRomano,
        arquetipo: c.arcano.arquetipo,
        invertida: c.invertida,
        posicion: c.posicion,
        simboloSvg: c.arcano.simboloSvg,
        palo: c.arcano.palo,
      })),
      markdown,
    }),
    [config.enfoque, config.tipoTirada, config.voz, extraidaEnSilencio, pregunta],
  );

  const ejecutarLectura = useCallback(
    async (cartasList: readonly CartaExtraida[], forceLocal = false) => {
      setApiError(null);
      setFallbackNotice(null);

      const missingApiKey = !forceLocal && config.motor === 'byok' && !config.apiKey.trim();
      if (missingApiKey && isCourtesyAvailable()) {
        setFase('generando');
        try {
          const prompt = buildMasterPrompt(pregunta, config.enfoque, cartasList, config.voz);
          const { text, remaining } = await generateCourtesyReading(prompt, config.voz);
          const res = buildLecturaObject(cartasList, text, 'courtesy');
          setLecturaActual(res);
          setFallbackNotice(
            `Lectura de cortesía con IA (${remaining} de 10 restantes en este dispositivo).`,
          );
          setIsSaved(false);
          setFase('resultado');
          return;
        } catch {
          // Si falla la cortesía o se agota, cae sin fricción al Motor Local
        }
      }

      if (forceLocal || config.motor === 'local' || missingApiKey) {
        if (missingApiKey) {
          setFallbackNotice(
            getCourtesyRemaining() === 0
              ? 'Has completado tus 10 lecturas de cortesía con IA: lectura generada con el Motor Local Gratuito.'
              : 'No se introdujo API Key: lectura generada con el Motor Local Gratuito.',
          );
        }
        const md = generateLocalReading(pregunta, config.enfoque, cartasList);
        const res = buildLecturaObject(cartasList, md, 'local');
        setLecturaActual(res);
        setIsSaved(false);
        setFase('resultado');
        return;
      }

      setFase('generando');
      try {
        const prompt = buildMasterPrompt(pregunta, config.enfoque, cartasList, config.voz);
        const target = resolveByokTargetForVoice(config, loadApiKey);
        const adapter = getLLMAdapter(target.provider);
        const md = await adapter.generate(prompt, target.apiKey, target.model);
        const res = buildLecturaObject(cartasList, md, target.provider);
        setLecturaActual(res);
        setIsSaved(false);
        setFase('resultado');
      } catch (err) {
        const msg =
          err instanceof LLMError
            ? err.message
            : 'Error inesperado al conectar con el proveedor de IA.';
        setApiError(msg);
        setFase('resultado');
      }
    },
    [buildLecturaObject, config, pregunta],
  );

  const handleReinterpretar = useCallback(
    async (nuevoConfig: ConfiguracionOraculo, overridePregunta?: string) => {
      if (cartas.length === 0 || isReinterpreting) return;

      const preguntaEfectiva = (overridePregunta !== undefined ? overridePregunta : pregunta).trim();
      const fueSilenciosa =
        extraidaEnSilencio || (overridePregunta !== undefined && isSilentQuestion(pregunta));

      if (overridePregunta !== undefined) {
        setPregunta(preguntaEfectiva);
      }

      saveApiKey(nuevoConfig.proveedor, nuevoConfig.apiKey, nuevoConfig.recordarClave);
      setConfig(nuevoConfig);
      setApiError(null);
      setFallbackNotice(null);
      setIsReinterpreting(true);

      const tipoActual: ConfiguracionOraculo['tipoTirada'] =
        cartas.length === 1 ? '1-carta' : cartas.length === 5 ? '5-decision' : '3-cartas';

      try {
        const missingApiKey = nuevoConfig.motor === 'byok' && !nuevoConfig.apiKey.trim();
        if (missingApiKey && isCourtesyAvailable()) {
          try {
            const prompt = buildMasterPrompt(
              preguntaEfectiva,
              nuevoConfig.enfoque,
              cartas,
              nuevoConfig.voz,
            );
            const { text, remaining } = await generateCourtesyReading(prompt, nuevoConfig.voz);
            const res = buildLecturaObject(
              cartas,
              text,
              'courtesy',
              {
                enfoque: nuevoConfig.enfoque,
                tipoTirada: tipoActual,
                voz: nuevoConfig.voz,
              },
              preguntaEfectiva,
              fueSilenciosa,
            );
            setLecturaActual(res);
            setFallbackNotice(
              `Lectura de cortesía con IA (${remaining} de 10 restantes en este dispositivo).`,
            );
            setIsSaved(false);
            return;
          } catch {
            // Caída limpia al motor local si el puente de cortesía falla
          }
        }

        if (nuevoConfig.motor === 'local' || missingApiKey) {
          if (missingApiKey) {
            setFallbackNotice(
              getCourtesyRemaining() === 0
                ? 'Has completado tus 10 lecturas de cortesía con IA: lectura generada con el Motor Local Gratuito.'
                : 'No se introdujo API Key: lectura generada con el Motor Local Gratuito.',
            );
          }
          const md = generateLocalReading(preguntaEfectiva, nuevoConfig.enfoque, cartas);
          const res = buildLecturaObject(
            cartas,
            md,
            'local',
            {
              enfoque: nuevoConfig.enfoque,
              tipoTirada: tipoActual,
              voz: nuevoConfig.voz,
            },
            preguntaEfectiva,
            fueSilenciosa,
          );
          setLecturaActual(res);
          setIsSaved(false);
          return;
        }

        const prompt = buildMasterPrompt(
          preguntaEfectiva,
          nuevoConfig.enfoque,
          cartas,
          nuevoConfig.voz,
        );
        const target = resolveByokTargetForVoice(nuevoConfig, loadApiKey);
        const adapter = getLLMAdapter(target.provider);
        const md = await adapter.generate(prompt, target.apiKey, target.model);
        const res = buildLecturaObject(
          cartas,
          md,
          target.provider,
          {
            enfoque: nuevoConfig.enfoque,
            tipoTirada: tipoActual,
            voz: nuevoConfig.voz,
          },
          preguntaEfectiva,
          fueSilenciosa,
        );
        setLecturaActual(res);
        setIsSaved(false);
      } catch (err) {
        const msg =
          err instanceof LLMError
            ? err.message
            : 'Error inesperado al conectar con el proveedor de IA.';
        setApiError(msg);
      } finally {
        setIsReinterpreting(false);
      }
    },
    [buildLecturaObject, cartas, extraidaEnSilencio, isReinterpreting, pregunta],
  );

  const handleAdaptSilentQuestion = useCallback(
    async (nuevaPregunta: string) => {
      const trimmed = nuevaPregunta.trim();
      if (!trimmed || cartas.length === 0 || isReinterpreting) return;
      await handleReinterpretar(config, trimmed);
    },
    [cartas.length, config, handleReinterpretar, isReinterpreting],
  );

  const handleBarajar = () => {
    const questionError = validateQuestionForShuffle(pregunta);
    if (questionError) {
      setValidationMsg(questionError);
      return;
    }

    setValidationMsg(null);
    setApiError(null);
    setFallbackNotice(null);
    setLecturaActual(null);
    setIsSaved(false);
    setExtraidaEnSilencio(isSilentQuestion(pregunta));

    const mazoActivo = getDeckByMode(config.tipoMazo);
    const extraidas = drawArcanos(mazoActivo, config.tipoTirada, config.permitirInvertidas);
    setCartas(extraidas);
    setFase('revelando');
  };

  const handleRevelarCarta = (index: number) => {
    if (fase !== 'revelando') return;
    setCartas((prev) =>
      prev.map((c, idx) => (idx === index ? { ...c, revelada: true } : c)),
    );
  };

  const handleRevelarTodas = () => {
    if (fase !== 'revelando') return;
    setCartas((prev) => prev.map((c) => ({ ...c, revelada: true })));
  };

  // Dispara la lectura automáticamente en cuanto todas las cartas son reveladas
  useEffect(() => {
    if (fase === 'revelando' && cartas.length > 0 && cartas.every((c) => c.revelada)) {
      void ejecutarLectura(cartas, false);
    }
  }, [cartas, ejecutarLectura, fase]);

  const handleNewReading = () => {
    setConfig((prev) => ({
      ...prev,
      tipoMazo: 'mayores',
      tipoTirada: '1-carta',
      enfoque: 'mistico',
      voz: 'directo',
      permitirInvertidas: false,
    }));
    setPregunta('');
    setExtraidaEnSilencio(false);
    setCartas([]);
    setLecturaActual(null);
    setApiError(null);
    setFallbackNotice(null);
    setValidationMsg(null);
    setIsSaved(false);
    setFase('idle');
    setNewReadingSeq((seq) => seq + 1);
  };

  const handleModifyQuestion = () => {
    setExtraidaEnSilencio(false);
    setCartas([]);
    setLecturaActual(null);
    setApiError(null);
    setFallbackNotice(null);
    setValidationMsg(null);
    setIsSaved(false);
    setFase('idle');
  };

  const handleClearAllHistory = () => {
    clearAllUserHistory();
    setJournal([]);
    setIsSaved(false);
  };

  const handleSaveToJournal = () => {
    if (!lecturaActual) return;
    const updated = saveJournalEntry(lecturaActual);
    setJournal(updated);
    setIsSaved(true);
  };

  const handleSelectJournalEntry = (entry: LecturaResultado) => {
    const reconstructed: CartaExtraida[] = entry.cartas.map((c) => {
      const found = FULL_DECK.find((a) => a.id === c.id) ?? FULL_DECK[0];
      return {
        arcano: found,
        invertida: c.invertida,
        posicion: c.posicion,
        revelada: true,
      };
    });
    setPregunta(entry.pregunta);
    setExtraidaEnSilencio(Boolean(entry.extraidaEnSilencio || isSilentQuestion(entry.pregunta)));
    setCartas(reconstructed);
    setLecturaActual(entry);
    setApiError(null);
    setFallbackNotice(null);
    setIsSaved(true);
    setFase('resultado');
  };

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-parchment">
      <Header
        journalCount={journal.length}
        onNewReading={handleNewReading}
        onOpenJournal={() => setIsJournalOpen(true)}
        onClearJournal={handleClearAllHistory}
        onOpenOracleGuide={() => setIsOracleGuideOpen(true)}
        onUnlockAdvanced={handleUnlockAdvanced}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-6 sm:py-8">
        {fase !== 'resultado' && (
          <ConfigPanel
            config={config}
            onChange={handleConfigChange}
            onOpenGuide={() => setIsGuideOpen(true)}
            disabled={fase === 'revelando' || fase === 'generando'}
            resetKey={newReadingSeq}
            advancedUnlocked={advancedUnlocked}
          />
        )}

        {fase !== 'resultado' && (
          <ReadingRitual
            pregunta={pregunta}
            onPreguntaChange={(v) => {
              setPregunta(v);
              if (validationMsg) setValidationMsg(null);
            }}
            cartas={cartas}
            deckSize={config.tipoMazo === 'completa' ? 78 : 22}
            fase={fase}
            validationMsg={validationMsg}
            onBarajar={handleBarajar}
            onModifyQuestion={handleModifyQuestion}
            onRevelarCarta={handleRevelarCarta}
            onRevelarTodas={handleRevelarTodas}
          />
        )}

        {fase === 'resultado' && (
          <ReadingResult
            lectura={lecturaActual}
            cartas={cartas}
            config={config}
            isReinterpreting={isReinterpreting}
            apiError={apiError}
            fallbackNotice={fallbackNotice}
            isSaved={isSaved}
            onReinterpretar={handleReinterpretar}
            onAdaptSilentQuestion={handleAdaptSilentQuestion}
            onRetryByok={() => {
              void handleReinterpretar(config);
            }}
            onOpenGuide={() => setIsGuideOpen(true)}
            onSaveToJournal={handleSaveToJournal}
            onExportPdf={printReadingPdf}
            onDownloadMarkdown={() => {
              if (lecturaActual) downloadReadingMarkdown(lecturaActual);
            }}
            onNewReading={handleNewReading}
            onFallbackLocal={() => {
              void ejecutarLectura(cartas, true);
            }}
            advancedUnlocked={advancedUnlocked}
          />
        )}

        <PrintableReading lectura={lecturaActual} />
      </main>

      <footer className="no-print border-t border-obsidianBorder/60 py-5 text-center text-xs text-muted">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-2 px-4">
          <p className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1 rounded-full border border-gold/35 bg-gold/10 px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-wide text-gold-bright">
              <span aria-hidden="true">✦</span>
              <span>Noruf_Labs</span>
            </span>
            <span>
              · Autor: Norberto Urrea Falla · norbertouf@gmail.com · WhatsApp: +34 693 79 77 77
            </span>
          </p>
          <button
            type="button"
            onClick={() => setIsOracleGuideOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-gold/35 bg-gold/5 px-3 py-1 font-mono text-[11px] font-medium text-gold-bright transition hover:border-gold hover:bg-gold/15"
          >
            <span aria-hidden="true">✦</span>
            <span>Auditado Google Lighthouse: 9,975 / 10</span>
          </button>
        </div>
      </footer>

      <JournalDrawer
        isOpen={isJournalOpen}
        entries={journal}
        onClose={() => setIsJournalOpen(false)}
        onSelectEntry={handleSelectJournalEntry}
        onDeleteEntry={(id) => setJournal(deleteJournalEntry(id))}
        onClearAll={handleClearAllHistory}
        onExportAll={() => downloadJournalMarkdown(journal)}
      />

      <ApiKeyGuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
      <OracleGuideModal isOpen={isOracleGuideOpen} onClose={() => setIsOracleGuideOpen(false)} />
    </div>
  );
}

export default App;
