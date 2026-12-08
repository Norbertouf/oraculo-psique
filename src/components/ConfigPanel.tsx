import React, { useEffect, useState } from 'react';
import {
  detectProviderFromApiKey,
  getDefaultModelForProvider,
  LLM_MODELS_BY_PROVIDER,
} from '../services/llm/modelsCatalog';
import type {
  ConfiguracionOraculo,
  EnfoqueOraculo,
  MotorLectura,
  ProveedorLLM,
  TipoMazo,
  TipoTirada,
  VozOraculo,
} from '../types/oracle';

const PROVIDER_META: Record<
  ProveedorLLM,
  { optionLabel: string; keyLabel: string; placeholder: string }
> = {
  gemini: {
    optionLabel: 'Google Gemini (Gratis)',
    keyLabel: 'GEMINI',
    placeholder: 'AIza...',
  },
  openai: {
    optionLabel: 'OpenAI (gpt-4o-mini)',
    keyLabel: 'OPENAI',
    placeholder: 'sk-...',
  },
  groq: {
    optionLabel: 'Groq (Llama 3.3 70B)',
    keyLabel: 'GROQ',
    placeholder: 'gsk_...',
  },
  anthropic: {
    optionLabel: 'Anthropic (Claude 3.5)',
    keyLabel: 'ANTHROPIC',
    placeholder: 'sk-ant-...',
  },
  deepseek: {
    optionLabel: 'DeepSeek (deepseek-chat)',
    keyLabel: 'DEEPSEEK',
    placeholder: 'sk-...',
  },
  mistral: {
    optionLabel: 'Mistral (mistral-small)',
    keyLabel: 'MISTRAL',
    placeholder: 'Clave API de Mistral...',
  },
};

const PROVIDER_LIST: ProveedorLLM[] = [
  'gemini',
  'openai',
  'groq',
  'anthropic',
  'deepseek',
  'mistral',
];

interface ConfigPanelProps {
  config: ConfiguracionOraculo;
  onChange: (next: ConfiguracionOraculo) => void;
  onOpenGuide: () => void;
  disabled?: boolean;
  resetKey?: number;
  advancedUnlocked?: boolean;
}

export const ConfigPanel: React.FC<ConfigPanelProps> = ({
  config,
  onChange,
  onOpenGuide,
  disabled = false,
  resetKey = 0,
  advancedUnlocked = false,
}) => {
  const [showKey, setShowKey] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(advancedUnlocked);
  const [autoDetectedNotice, setAutoDetectedNotice] = useState<string | null>(null);

  useEffect(() => {
    setShowKey(false);
  }, [resetKey]);

  useEffect(() => {
    if (advancedUnlocked) {
      setShowAdvanced(true);
    } else {
      setShowAdvanced(false);
    }
  }, [advancedUnlocked]);

  const update = <K extends keyof ConfiguracionOraculo>(
    key: K,
    value: ConfiguracionOraculo[K],
  ) => {
    onChange({ ...config, [key]: value });
  };

  const handleApiKeyChange = (nextKey: string) => {
    const detected = detectProviderFromApiKey(nextKey, config.proveedor);
    if (detected && detected !== config.proveedor) {
      setAutoDetectedNotice(
        `✨ Proveedor detectado automáticamente por el formato de tu clave (${PROVIDER_META[detected].keyLabel}).`,
      );
      onChange({
        ...config,
        proveedor: detected,
        modelo: getDefaultModelForProvider(detected),
        apiKey: nextKey,
      });
      return;
    }

    if (!nextKey.trim()) {
      setAutoDetectedNotice(null);
    }
    update('apiKey', nextKey);
  };

  return (
    <section
      aria-label="Configuración del Oráculo"
      className="no-print rounded-2xl border border-obsidianBorder bg-obsidianLight p-4 shadow-lg sm:p-5"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Selector de Mazo */}
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs font-mono uppercase tracking-wider text-gold">
            Mazo del Oráculo
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {(
              [
                {
                  id: 'mayores',
                  label: 'Arcanos Mayores (22)',
                  sub: 'Decisiones esenciales y arquetípicas',
                },
                {
                  id: 'completa',
                  label: 'Baraja Completa (78)',
                  sub: 'Matices cotidianos, tiempos y acciones concretas',
                },
              ] as Array<{ id: TipoMazo; label: string; sub: string }>
            ).map((opt) => {
              const active = config.tipoMazo === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => update('tipoMazo', opt.id)}
                  className={`rounded-xl border px-3 py-2 text-left transition ${
                    active
                      ? 'border-gold bg-gold/15 text-gold-bright'
                      : 'border-obsidianBorder bg-obsidian text-muted hover:border-gold/40 hover:text-parchment'
                  } disabled:opacity-50`}
                >
                  <div className="text-xs font-semibold sm:text-sm">{opt.label}</div>
                  <div className="text-[11px] opacity-80">{opt.sub}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selector de Tirada */}
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs font-mono uppercase tracking-wider text-gold">
            Disposición de la Tirada
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {(
              [
                { id: '1-carta', label: 'Espejo Directo', sub: '1 Carta · Eje Central' },
                { id: '3-cartas', label: 'Evolución Cruda', sub: '3 Cartas · Proceso' },
                { id: '5-decision', label: 'La Decisión', sub: '5 Cartas · Dos Caminos' },
              ] as Array<{ id: TipoTirada; label: string; sub: string }>
            ).map((opt) => {
              const active = config.tipoTirada === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => update('tipoTirada', opt.id)}
                  className={`rounded-xl border px-3 py-2 text-left transition ${
                    active
                      ? 'border-gold bg-gold/15 text-gold-bright'
                      : 'border-obsidianBorder bg-obsidian text-muted hover:border-gold/40 hover:text-parchment'
                  } disabled:opacity-50`}
                >
                  <div className="text-xs font-semibold sm:text-sm">{opt.label}</div>
                  <div className="text-[11px] opacity-80">{opt.sub}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selector de Enfoque */}
        <div className="sm:col-span-2">
          <span
            id="enfoque-label"
            className="mb-1.5 block text-xs font-mono uppercase tracking-wider text-gold"
          >
            Enfoque del Tarotista
          </span>
          <div
            role="group"
            aria-labelledby="enfoque-label"
            className="grid grid-cols-1 gap-2 sm:grid-cols-2"
          >
            {(
              [
                {
                  id: 'mistico',
                  label: '✨ Tradición Mística',
                  desc: 'Lectura simbólica clásica, tendencias y augurio tradicional.',
                },
                {
                  id: 'junguiano',
                  label: '🧠 Psicología Junguiana',
                  desc: 'Espejo interno, análisis directo de bloqueos, sin complacencia.',
                },
              ] as Array<{ id: EnfoqueOraculo; label: string; desc: string }>
            ).map((opt) => {
              const active = config.enfoque === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={disabled}
                  aria-pressed={active}
                  onClick={() => update('enfoque', opt.id)}
                  className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
                    active
                      ? 'border-gold bg-gold/15 text-gold-bright'
                      : 'border-obsidianBorder bg-obsidian text-muted hover:border-gold/40 hover:text-parchment'
                  } disabled:opacity-50`}
                >
                  <div className="text-sm font-semibold">{opt.label}</div>
                  <div className="mt-0.5 text-xs opacity-80">{opt.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selector de Temperamento del Oráculo */}
        <div className="sm:col-span-2">
          <span
            id="temperamento-label"
            className="mb-1.5 block text-xs font-mono uppercase tracking-wider text-gold"
          >
            Temperamento del Oráculo
          </span>
          <div
            role="group"
            aria-labelledby="temperamento-label"
            className="grid grid-cols-1 gap-2 sm:grid-cols-2"
          >
            {(
              [
                {
                  id: 'directo',
                  label: '⚖️ Oráculo Directo',
                  desc: 'Al grano y literal al Arcano',
                },
                {
                  id: 'reflexivo',
                  label: '🕊️ Oráculo Reflexivo',
                  desc: 'Sereno y centrado en el aprendizaje',
                },
              ] as Array<{ id: VozOraculo; label: string; desc: string }>
            ).map((opt) => {
              const active = config.voz === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={disabled}
                  aria-pressed={active}
                  onClick={() => update('voz', opt.id)}
                  className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
                    active
                      ? 'border-gold bg-gold/15 text-gold-bright'
                      : 'border-obsidianBorder bg-obsidian text-muted hover:border-gold/40 hover:text-parchment'
                  } disabled:opacity-50`}
                >
                  <div className="text-sm font-semibold">{opt.label}</div>
                  <div className="mt-0.5 text-xs opacity-80">{opt.desc}</div>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            Ante una misma tirada, el Oráculo Directo prioriza la literalidad del símbolo y el
            Reflexivo su lectura constructiva; sus veredictos pueden diferir.
          </p>
        </div>
      </div>

      {/* Toggle de invertidas */}
      <div className="mt-4 flex items-center justify-between border-t border-obsidianBorder pt-3.5">
        <label htmlFor="toggle-invertidas" className="cursor-pointer pr-3 text-xs sm:text-sm">
          <span className="font-medium text-parchment">Permitir cartas invertidas</span>
          <span className="block text-xs text-muted">
            25% de probabilidad de inversión simbólica cuando está activo.
          </span>
        </label>
        <input
          id="toggle-invertidas"
          type="checkbox"
          disabled={disabled}
          checked={config.permitirInvertidas}
          onChange={(e) => update('permitirInvertidas', e.target.checked)}
          className="h-5 w-5 cursor-pointer accent-gold"
        />
      </div>

      {/* Sala de máquinas oculta para visitantes; desbloqueable con 5 toques en Noruf_Labs */}
      {advancedUnlocked && (
        <div className="mt-3.5 border-t border-obsidianBorder/70 pt-3">
          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            aria-expanded={showAdvanced}
            className="flex w-full items-center justify-between text-left text-xs font-medium text-muted transition hover:text-gold-bright"
          >
            <span>⚙️ Configuración avanzada</span>
            <span className="font-mono text-[11px]">{showAdvanced ? '▴' : '▾'}</span>
          </button>

          {showAdvanced && (
          <div className="mt-3.5 space-y-4">
            {/* Selector de Motor */}
            <div>
              <label className="mb-1.5 block text-xs font-mono uppercase tracking-wider text-gold">
                Motor de Lectura
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'byok', label: 'IA (BYOK)', sub: 'Tu propia clave' },
                    { id: 'local', label: 'Local Gratuito', sub: 'Offline · 0 €' },
                  ] as Array<{ id: MotorLectura; label: string; sub: string }>
                ).map((opt) => {
                  const active = config.motor === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => update('motor', opt.id)}
                      className={`rounded-xl border px-3 py-2 text-left transition ${
                        active
                          ? 'border-gold bg-gold/15 text-gold-bright'
                          : 'border-obsidianBorder bg-obsidian text-muted hover:border-gold/40 hover:text-parchment'
                      } disabled:opacity-50`}
                    >
                      <div className="text-xs font-semibold sm:text-sm">{opt.label}</div>
                      <div className="text-[11px] opacity-80">{opt.sub}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Panel BYOK */}
            {config.motor === 'byok' && (
              <div className="space-y-3 rounded-xl border border-gold/30 bg-obsidian/80 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-mono uppercase tracking-wider text-gold">
                    Configuración BYOK (Tu Navegador → Proveedor)
                  </span>
                  <button
                    type="button"
                    onClick={onOpenGuide}
                    className="text-xs font-medium text-gold underline hover:text-gold-bright"
                  >
                    ¿Cómo conseguir clave gratis?
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="llm-provider" className="mb-1 block text-xs text-muted">
                      Proveedor
                    </label>
                    <select
                      id="llm-provider"
                      disabled={disabled}
                      value={config.proveedor}
                      onChange={(e) => {
                        setAutoDetectedNotice(null);
                        update('proveedor', e.target.value as ProveedorLLM);
                      }}
                      className="w-full rounded-lg border border-obsidianBorder bg-obsidianLight px-3 py-2 text-sm text-parchment focus:border-gold focus:outline-none"
                    >
                      {PROVIDER_LIST.map((p) => (
                        <option key={p} value={p}>
                          {PROVIDER_META[p].optionLabel}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="llm-model" className="mb-1 block text-xs text-muted">
                      Modelo
                    </label>
                    <select
                      id="llm-model"
                      disabled={disabled}
                      value={config.modelo || getDefaultModelForProvider(config.proveedor)}
                      onChange={(e) => update('modelo', e.target.value)}
                      className="w-full rounded-lg border border-obsidianBorder bg-obsidianLight px-3 py-2 text-sm text-parchment focus:border-gold focus:outline-none"
                    >
                      {LLM_MODELS_BY_PROVIDER[config.proveedor].map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="llm-apikey" className="mb-1 block text-xs text-muted">
                      API Key ({PROVIDER_META[config.proveedor].keyLabel})
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="llm-apikey"
                        type={showKey ? 'text' : 'password'}
                        disabled={disabled}
                        value={config.apiKey}
                        onChange={(e) => handleApiKeyChange(e.target.value)}
                        placeholder={PROVIDER_META[config.proveedor].placeholder}
                        autoComplete="off"
                        spellCheck={false}
                        className="w-full rounded-lg border border-obsidianBorder bg-obsidianLight px-3 py-2 font-mono text-sm text-parchment placeholder:text-muted/50 focus:border-gold focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowKey((prev) => !prev)}
                        className="rounded-lg border border-obsidianBorder bg-obsidianLight px-3 py-2 text-xs text-muted hover:border-gold hover:text-parchment"
                      >
                        {showKey ? 'Ocultar' : 'Ver'}
                      </button>
                    </div>
                    {autoDetectedNotice && (
                      <p role="status" className="mt-1.5 text-xs text-gold-bright">
                        {autoDetectedNotice}
                      </p>
                    )}
                  </div>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-muted">
                  <input
                    type="checkbox"
                    checked={config.recordarClave}
                    onChange={(e) => update('recordarClave', e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-gold"
                  />
                  <span>
                    Recordar clave en este dispositivo bajo mi responsabilidad (por defecto se borra
                    al cerrar la pestaña).
                  </span>
                </label>
              </div>
            )}
          </div>
        )}
        </div>
      )}
    </section>
  );
};
