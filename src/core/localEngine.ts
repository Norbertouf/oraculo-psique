import type { CartaExtraida, EnfoqueOraculo, OrientacionContenido } from '../types/oracle';

/**
 * Garantiza que una frase no supere maxWords palabras.
 */
export function enforceMaxWords(text: string, maxWords = 15): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) {
    return words.join(' ');
  }
  const clipped = words.slice(0, maxWords).join(' ').replace(/[,;:\-]+$/, '');
  return clipped.endsWith('.') ? clipped : `${clipped}.`;
}

function getContenido(carta: CartaExtraida, enfoque: EnfoqueOraculo): OrientacionContenido {
  const bloque = enfoque === 'junguiano' ? carta.arcano.junguiano : carta.arcano.mistico;
  return carta.invertida ? bloque.reversed : bloque.upright;
}

function formatEtiquetaCarta(carta: CartaExtraida): string {
  const orientacion = carta.invertida ? 'Invertida' : 'Al Derecho';
  return `**${carta.arcano.nombre}** (*${carta.arcano.arquetipo}*, ${orientacion})`;
}

function getSombraOAdvertencia(carta: CartaExtraida): string {
  return carta.invertida ? carta.arcano.esencia.upright : carta.arcano.esencia.reversed;
}

function lowerFirst(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  return `${trimmed.charAt(0).toLowerCase()}${trimmed.slice(1)}`;
}

/**
 * Motor Heurístico Offline (100% local, 0 peticiones de red).
 * Construye una lectura literaria en 3 bloques pensada para leer en voz alta
 * más el bloque protagonista de Veredicto (<= 15 palabras).
 */
export function generateLocalReading(
  pregunta: string,
  enfoque: EnfoqueOraculo,
  cartas: readonly CartaExtraida[],
): string {
  if (cartas.length === 0) {
    throw new Error('Se requiere al menos una carta para generar la lectura local.');
  }

  const preguntaLimpia = pregunta.trim() || 'la cuestión que guardas en silencio';
  const esJunguiano = enfoque === 'junguiano';

  if (cartas.length === 1) {
    const carta = cartas[0];
    const contenido = getContenido(carta, enfoque);
    const sombra = getSombraOAdvertencia(carta);
    const veredicto = enforceMaxWords(contenido.veredictoBase, 15);

    const escena = esJunguiano
      ? `Frente a tu pregunta (*"${preguntaLimpia}"*), lo visible sobre la mesa lo marca ${formatEtiquetaCarta(carta)}: ${contenido.presente} ${contenido.ejeCentral}`
      : `Ante lo que pones en juego (*"${preguntaLimpia}"*), el tablero muestra en primer plano a ${formatEtiquetaCarta(carta)}: ${contenido.presente} ${contenido.ejeCentral}`;

    const giro = carta.invertida
      ? esJunguiano
        ? `La sombra que suele pasarse por alto es el potencial que estás dejando bloqueado: ${sombra} Si no corriges el rumbo, ${lowerFirst(contenido.desenlace)}`
        : `El reverso oculto de esta señal recuerda lo que queda en suspenso mientras persiste el bloqueo: ${sombra} Hacia delante, ${lowerFirst(contenido.desenlace)}`
      : esJunguiano
        ? `La advertencia bajo la superficie está en la sombra de este mismo arquetipo —${lowerFirst(sombra)}— si confías demasiado en la inercia. En perspectiva, ${lowerFirst(contenido.desenlace)}`
        : `El giro que conviene no ignorar es la cara adversa que acecha tras la señal —${lowerFirst(sombra)}— si bajas la guardia. A medio plazo, ${lowerFirst(contenido.desenlace)}`;

    const cierre = `${contenido.consejo}\n\n**Para comentar en la mesa:** ${contenido.preguntaMesa}`;

    return [
      '### 🧭 Veredicto e Inclinación del Oráculo',
      `> ${veredicto}`,
      '',
      '---',
      '',
      '### 🎬 La Escena',
      escena,
      '',
      '### 🪞 La Verdad Incómoda / El Giro',
      giro,
      '',
      '### 🔥 El Cierre y Pregunta para la Mesa',
      cierre,
    ].join('\n');
  }

  if (cartas.length === 5) {
    // Tirada de 5 cartas (La Decisión): Situación Actual + Camino A (Desarrollo/Desenlace) + Camino B (Desarrollo/Desenlace)
    const [c1, c2, c3, c4, c5] = cartas;
    const k1 = getContenido(c1, enfoque);
    const k2 = getContenido(c2, enfoque);
    const k3 = getContenido(c3, enfoque);
    const k4 = getContenido(c4, enfoque);
    const k5 = getContenido(c5, enfoque);
    const sombraCentral = getSombraOAdvertencia(c1);

    const veredictoBase =
      c3.invertida && !c5.invertida
        ? k5.veredictoBase
        : !c3.invertida && c5.invertida
          ? k3.veredictoBase
          : k1.veredictoBase;
    const veredicto = enforceMaxWords(veredictoBase, 15);

    const escena = esJunguiano
      ? `Ante tu encrucijada (*"${preguntaLimpia}"*), la **Situación Actual** la dibuja ${formatEtiquetaCarta(c1)}: ${k1.presente} Si eliges el **Camino A**, el recorrido pasa por ${formatEtiquetaCarta(c2)} (${k2.ejeCentral}) y desemboca en ${formatEtiquetaCarta(c3)}: ${k3.desenlace}`
      : `Frente a tu decisión (*"${preguntaLimpia}"*), la **Situación Actual** se abre bajo ${formatEtiquetaCarta(c1)}: ${k1.presente} El **Camino A** avanza guiado por ${formatEtiquetaCarta(c2)} (${k2.ejeCentral}) y culmina en ${formatEtiquetaCarta(c3)}: ${k3.desenlace}`;

    const giro = esJunguiano
      ? `El ángulo incómodo aparece al contrastarlo con el **Camino B**, marcado por ${formatEtiquetaCarta(c4)} (${k4.presente}) hacia ${formatEtiquetaCarta(c5)}: ${k5.desenlace} La advertencia oculta en tu punto de partida (${c1.arcano.nombre}) —${lowerFirst(sombraCentral)}— revela qué precio estás evitando mirar al comparar ${c3.arcano.nombre} frente a ${c5.arcano.nombre}.`
      : `La cara menos evidente del tablero surge en el **Camino B**, que se despliega con ${formatEtiquetaCarta(c4)} (${k4.presente}) y cierra con ${formatEtiquetaCarta(c5)}: ${k5.desenlace} La sombra que ronda tu posición inicial (${c1.arcano.nombre}) —${lowerFirst(sombraCentral)}— advierte cuál de los dos destinos (${c3.arcano.nombre} o ${c5.arcano.nombre}) esconde un peaje mayor.`;

    const preguntaDebate = k1.preguntaMesa || k3.preguntaMesa || k5.preguntaMesa;
    const cierre = `${k3.consejo} ${k5.consejo}\n\n**Para comentar en la mesa:** ${preguntaDebate}`;

    return [
      '### 🧭 Veredicto e Inclinación del Oráculo',
      `> ${veredicto}`,
      '',
      '---',
      '',
      '### 🎬 La Escena',
      escena,
      '',
      '### 🪞 La Verdad Incómoda / El Giro',
      giro,
      '',
      '### 🔥 El Cierre y Pregunta para la Mesa',
      cierre,
    ].join('\n');
  }

  // Tirada de 3 cartas: Posición 1 (Origen / Bloqueo), Posición 2 (Realidad Presente), Posición 3 (Desenlace Potencial)
  const [c1, c2, c3] = cartas;
  const k1 = getContenido(c1, enfoque);
  const k2 = getContenido(c2, enfoque);
  const k3 = getContenido(c3, enfoque);
  const sombraPresente = getSombraOAdvertencia(c2);

  const veredicto = enforceMaxWords(c3.invertida && !c2.invertida ? k2.veredictoBase : k3.veredictoBase, 15);

  const escena = esJunguiano
    ? `Cuando preguntas *"${preguntaLimpia}"*, el relato arranca en el **Origen / Bloqueo** con ${formatEtiquetaCarta(c1)}: ${k1.origen} Ese punto de partida explica por qué hoy, en la **Realidad Presente**, te planta cara ${formatEtiquetaCarta(c2)}: ${k2.presente}`
    : `Al poner sobre la mesa *"${preguntaLimpia}"*, la historia viene marcada en su **Origen / Bloqueo** por ${formatEtiquetaCarta(c1)}: ${k1.origen} Ese antecedente desemboca directo en tu **Realidad Presente**, regida por ${formatEtiquetaCarta(c2)}: ${k2.presente}`;

  const giro = esJunguiano
    ? `La advertencia oculta en ${c2.arcano.nombre} —${lowerFirst(sombraPresente)}— cobra sentido al cruzarla con el **Desenlace Potencial** que anuncia ${formatEtiquetaCarta(c3)}: ${k3.desenlace} Lo que parece un obstáculo externo es en realidad el peaje pendiente desde ${c1.arcano.nombre}.`
    : `El matiz oculto tras ${c2.arcano.nombre} —${lowerFirst(sombraPresente)}— se revela al confrontarlo con el **Desenlace Potencial**, donde aguarda ${formatEtiquetaCarta(c3)}: ${k3.desenlace} Entre lo sembrado en ${c1.arcano.nombre} y este cierre, el tablero deja a la vista dónde está la grieta.`;

  const preguntaDebate = k3.preguntaMesa || k2.preguntaMesa;
  const cierre = `${k2.consejo} ${k3.consejo}\n\n**Para comentar en la mesa:** ${preguntaDebate}`;

  return [
    '### 🧭 Veredicto e Inclinación del Oráculo',
    `> ${veredicto}`,
    '',
    '---',
    '',
    '### 🎬 La Escena',
    escena,
    '',
    '### 🪞 La Verdad Incómoda / El Giro',
    giro,
    '',
    '### 🔥 El Cierre y Pregunta para la Mesa',
    cierre,
  ].join('\n');
}
