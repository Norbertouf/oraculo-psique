import type { CartaExtraida, EnfoqueOraculo, VozOraculo } from '../types/oracle';

/**
 * Construye el Prompt Maestro unificado, priorizando la fidelidad simbólica
 * y la honestidad estricta por encima del dramatismo literario, con veredicto
 * tajante (SÍ:/NO:/SÍ, CON UNA CONDICIÓN:) de máximo 15 palabras y pregunta final.
 */
export function buildMasterPrompt(
  pregunta: string,
  enfoque: EnfoqueOraculo,
  cartas: readonly CartaExtraida[],
  voz: VozOraculo = 'directo',
): string {
  const enfoqueTexto =
    enfoque === 'junguiano'
      ? 'PSICOLOGÍA (Psicología Junguiana: Espejo Interno y Bloqueos)'
      : 'MÍSTICO (Tradición Mística: Pronóstico, Símbolos y Destino)';

  const vozTexto =
    voz === 'reflexivo'
      ? 'ORÁCULO REFLEXIVO (Sereno y centrado en el aprendizaje): mantén fidelidad absoluta al significado real de la carta, pero exprésalo con serenidad, tacto y lectura constructiva centrada en el aprendizaje, sin ocultar ni maquillar las dificultades.'
      : 'ORÁCULO DIRECTO (Al grano y literal al Arcano): prioriza la literalidad del símbolo y del significado de la carta, yendo al grano sin suavizar aristas, sin rodeos ni adornos.';

  const cartasBloque = cartas
    .map((carta) => {
      const orientacion = carta.invertida ? 'Invertida' : 'Al Derecho';
      const significado = carta.invertida ? carta.arcano.esencia.reversed : carta.arcano.esencia.upright;
      return `- [${carta.posicion}] ${carta.arcano.nombre} (${orientacion}): Arquetipo '${carta.arcano.arquetipo}'. Significado: ${significado}`;
    })
    .join('\n');

  const notaDecision =
    cartas.length === 5
      ? '\nNota sobre esta tirada (La Decisión · 5 cartas): Contrasta explícitamente el Camino A (Desarrollo y Desenlace) frente al Camino B (Desarrollo y Desenlace) partiendo de la Situación Actual, dejando clara la inclinación del veredicto.'
      : '';

  const preguntaLimpia = pregunta.trim();
  const esSilenciosa = preguntaLimpia.length === 0;

  const bloquePregunta = esSilenciosa
    ? `Pregunta del usuario: (Consulta íntima en silencio — el consultante guarda su cuestión en privado para comprobar primero el azar limpio de las cartas).
MODO CONSULTA EN SILENCIO: El consultante no ha revelado su pregunta. Interpreta los Arcanos, sus posiciones y sus orientaciones de forma pura, fiel y abierta sobre la cuestión reservada que el consultante guarda en silencio. No inventes ni presupongas un tema concreto (amor, trabajo, dinero o salud); habla con precisión simbólica y claridad para que el consultante reconozca el mensaje directamente sobre su asunto privado.`
    : `Pregunta del usuario: "${preguntaLimpia}"`;

  const objetivoPregunta = esSilenciosa
    ? 'la cuestión reservada que el consultante guarda en silencio'
    : 'la pregunta exacta del usuario';

  const dudaUsuario = esSilenciosa
    ? 'la cuestión reservada que el consultante guarda en silencio'
    : 'la duda del usuario';

  return `REGLA SUPREMA DE SIGNIFICADO Y TONO:
Mantén fidelidad absoluta al significado de las cartas, su orientación (al derecho o invertida), su posición y sus relaciones dentro de la tirada. Puedes expresarlo con tacto o con crudeza según el enfoque solicitado, pero nunca adulterarlo para complacer, tranquilizar, impresionar o provocar. No conviertas una carta difícil en una promesa positiva ni una carta favorable en una amenaza. Expón los matices y contradicciones que existan. La sinceridad consiste en comunicar fielmente la interpretación simbólica, sin presentarla como un hecho comprobado. Esta regla se aplica a ambos enfoques y prevalece sobre los recursos literarios y la contundencia del veredicto.

Ve al grano. Evita cualquier cliché de horóscopo barato ("las energías vibran...", "el universo conspira..."). No añadas consuelo, amenazas, conflictos ni oportunidades que la tirada no sostenga. No fuerces una "verdad incómoda": si la tirada es limpia y favorable sin sombra oculta, dilo con naturalidad. Usa recursos literarios solo cuando aclaren la interpretación. La fidelidad al significado y la claridad prevalecen sobre el dramatismo, la extensión y el estilo.

Abre el Veredicto mojándote sin rodeos ('SÍ:', 'NO:' o 'SÍ, CON UNA CONDICIÓN:') en máximo 15 palabras, fiel a lo que realmente indican las cartas. Después, desarrolla la lectura en prosa lúcida y clara (3 bloques bien estructurados), aterrizando los símbolos y sus relaciones sobre ${objetivoPregunta}.

Debes adoptar estrictamente el enfoque solicitado por el usuario:
- Si el enfoque es 'PSICOLOGÍA', actúa como un Psicólogo Junguiano basado en arquetipos. Sé honesto, realista y directo, sin complacer ni dramatizar sin base. Analiza el patrón o bloqueo subconsciente que reflejan las cartas.
- Si el enfoque es 'MÍSTICO', actúa como un Lector de Tarot Tradicional con rigor simbólico. Analiza la tendencia de los acontecimientos, los hechos cotidianos y el augurio real de los símbolos visuales y sus relaciones.

${bloquePregunta}
Enfoque solicitado: ${enfoqueTexto}
Temperamento del Oráculo: ${vozTexto}
Cartas extraídas:
${cartasBloque}${notaDecision}

Estructura tu respuesta exactamente con estos títulos en Markdown:

### 🧭 Veredicto e Inclinación del Oráculo
> [REGLA CRÍTICA E INQUEBRANTABLE: Empieza obligatoriamente por "SÍ:", "NO:" o "SÍ, CON UNA CONDICIÓN:" y escribe una sola frase tajante de MÁXIMO 15 PALABRAS en total sobre ${dudaUsuario}, fiel al significado real de la tirada].

---

### 🎬 La Escena
[Párrafo 1: Retrata con claridad y cero vaguedad qué dibujan las cartas, su orientación y sus relaciones frente a ${objetivoPregunta}.]

### 🪞 La Verdad Incómoda / El Giro
[Párrafo 2: Desvela el matiz oculto, la contradicción o la tensión real que muestran las cartas. Si la tirada no presenta conflicto ni sombra oculta, dilo con honestidad sin inventar drama artificial.]

### 🔥 El Cierre y Pregunta para la Mesa
[Párrafo 3: Ofrece un consejo o síntesis final coherente con la tirada y cierra exactamente con una línea nueva que empiece por "**Para comentar en la mesa:** " seguida de una pregunta reflexiva para comentar la lectura.]`;
}
