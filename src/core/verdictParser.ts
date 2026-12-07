export type VerdictBadge =
  | { kind: 'yes'; label: 'SÍ · CAMINO ABIERTO' }
  | { kind: 'no'; label: 'NO · FRENO ACTIVO' }
  | { kind: 'cond'; label: 'SÍ, CON ESTA CONDICIÓN' };

export interface ParsedVerdict {
  badge: VerdictBadge;
  sentence: string;
  bodyMarkdown: string;
}

function stripInlineFormatting(text: string): string {
  return text
    .replace(/^>\s*/, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^[«"“]+|[»"”]+$/g, '')
    .trim();
}

export function classifyBadge(raw: string): { badge: VerdictBadge; cleanSentence: string } {
  const cleaned = stripInlineFormatting(raw);

  const condMatch = cleaned.match(
    /^S[IÍ]\s*,?\s*CON\s+(?:UNA|ESTA)\s+CONDICI[OÓ]N\s*[:.\-–—]?\s*(.*)$/i,
  );
  if (condMatch) {
    return {
      badge: { kind: 'cond', label: 'SÍ, CON ESTA CONDICIÓN' },
      cleanSentence: stripInlineFormatting(condMatch[1] || cleaned),
    };
  }

  const noMatch = cleaned.match(/^NO\s*[:.\-–—]\s*(.*)$/i);
  if (noMatch) {
    return {
      badge: { kind: 'no', label: 'NO · FRENO ACTIVO' },
      cleanSentence: stripInlineFormatting(noMatch[1] || cleaned),
    };
  }

  const yesMatch = cleaned.match(/^S[IÍ]\s*[:.\-–—]\s*(.*)$/i);
  if (yesMatch) {
    return {
      badge: { kind: 'yes', label: 'SÍ · CAMINO ABIERTO' },
      cleanSentence: stripInlineFormatting(yesMatch[1] || cleaned),
    };
  }

  return {
    badge: { kind: 'cond', label: 'SÍ, CON ESTA CONDICIÓN' },
    cleanSentence: cleaned,
  };
}

/**
 * Extrae el bloque de "Veredicto e Inclinación del Oráculo" tanto si viene con
 * cita (`>`) como en texto plano o negritas (formato habitual de OpenAI/LLMs),
 * y devuelve el resto del cuerpo sin esa cabecera para evitar duplicados.
 */
export function parseHeroVerdict(markdown: string): ParsedVerdict | null {
  const regex =
    /(?:^|\n)(?:#{1,4}\s*|\*\*\s*)?[^\n]*?Veredicto(?:\s+e\s+Inclinaci[oó]n)?(?:\s+del\s+Or[aá]culo)?[^\n]*\n+(?:[ \t]*\n)*[ \t]*(?:>\s*)?([^\n]+)(?:\s*\n+(?:---|___|\*\*\*)\s*)?/i;

  const match = markdown.match(regex);
  if (!match || !match[1]?.trim()) return null;

  const { badge, cleanSentence } = classifyBadge(match[1]);
  const bodyMarkdown = markdown.replace(match[0], '\n').replace(/^\s*(?:---|___|\*\*\*)\s*\n+/, '').trim();
  return { badge, sentence: cleanSentence, bodyMarkdown };
}

export function extractFallbackHeadline(markdown: string): string {
  const cleaned = markdown
    .replace(/\*\*Para comentar en la mesa:\*\*[\s\S]*$/i, '')
    .replace(/Para comentar en la mesa:[\s\S]*$/i, '')
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter((block) => block && !block.startsWith('#') && !block.startsWith('---'))
    .map((block) => stripInlineFormatting(block.replace(/\s+/g, ' ')))
    .find(Boolean);

  if (!cleaned) return 'Observa las cartas reveladas y confía en tu criterio.';
  const firstSentence = cleaned.match(/[^.!?]+[.!?]+/)?.[0]?.trim();
  return firstSentence || cleaned;
}
