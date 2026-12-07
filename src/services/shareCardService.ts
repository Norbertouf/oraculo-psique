import {
  extractFallbackHeadline,
  parseHeroVerdict,
  type VerdictBadge,
} from '../core/verdictParser';
import type { LecturaResultado, PaloArcanoMenor } from '../types/oracle';

export const SHARE_CARD_WIDTH = 1080;
export const SHARE_CARD_HEIGHT = 1350;

export interface ShareCardItem {
  id: string;
  imageUrl: string | null;
  palo?: PaloArcanoMenor;
  nombre: string;
  numeroRomano: string;
  posicion: string;
  invertida: boolean;
}

export interface ShareCardPayload {
  headerTitle: string;
  enfoqueLabel: string;
  tiradaLabel: string;
  badge: VerdictBadge;
  headline: string;
  cards: ShareCardItem[];
  filename: string;
  footerSeal: string;
}

function resolveCardBaseUrl(overrideBaseUrl?: string): string {
  const raw =
    overrideBaseUrl ??
    (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : './');
  return raw.endsWith('/') ? raw : `${raw}/`;
}

/**
 * Construye el modelo de datos puro para la tarjeta visual compartible (1080x1350).
 * Separado del renderizado en Canvas para permitir verificación por tests unitarios.
 */
export function buildShareCardPayload(
  lectura: LecturaResultado,
  overrideBaseUrl?: string,
): ShareCardPayload {
  const baseUrl = resolveCardBaseUrl(overrideBaseUrl);
  const hero = parseHeroVerdict(lectura.markdown);

  const badge: VerdictBadge = hero?.badge ?? {
    kind: 'cond',
    label: 'SÍ, CON ESTA CONDICIÓN',
  };

  const headline = (hero?.sentence || extractFallbackHeadline(lectura.markdown))
    .replace(/\s*\*\*Para comentar en la mesa:\*\*[\s\S]*$/i, '')
    .replace(/\s*Para comentar en la mesa:[\s\S]*$/i, '')
    .trim();

  const enfoqueLabel =
    lectura.enfoque === 'junguiano' ? 'PSICOLOGÍA JUNGUIANA' : 'TRADICIÓN MÍSTICA';

  const tiradaLabel =
    lectura.tipoTirada === '1-carta'
      ? 'Espejo Directo · 1 Carta'
      : lectura.tipoTirada === '5-decision'
        ? 'La Decisión · 5 Cartas'
        : 'Evolución Cruda · 3 Cartas';

  const cards: ShareCardItem[] = lectura.cartas.map((c) => {
    const isMajor = /^\d+$/.test(c.id);
    const inferredPalo: PaloArcanoMenor | undefined =
      c.palo ??
      (c.simboloSvg === 'bastos' ||
      c.simboloSvg === 'copas' ||
      c.simboloSvg === 'espadas' ||
      c.simboloSvg === 'oros'
        ? c.simboloSvg
        : undefined);

    return {
      id: c.id,
      imageUrl: isMajor ? `${baseUrl}cards/${c.id}.webp` : null,
      palo: inferredPalo,
      nombre: c.nombre,
      numeroRomano: c.numeroRomano,
      posicion: c.posicion,
      invertida: c.invertida,
    };
  });

  const dateSlug = lectura.fechaIso.slice(0, 10) || new Date().toISOString().slice(0, 10);

  return {
    headerTitle: 'ORÁCULO DE LA PSIQUE',
    enfoqueLabel,
    tiradaLabel,
    badge,
    headline,
    cards,
    filename: `oraculo-psique-tarjeta-${dateSlug}.png`,
    footerSeal: '✦ Noruf_Labs · Oráculo de la Psique',
  };
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) lines.push(current);

  if (lines.length > maxLines) {
    return lines.slice(0, maxLines);
  }
  return lines;
}

const SUIT_CANVAS_LABEL: Record<PaloArcanoMenor, string> = {
  bastos: 'BASTOS · FUEGO',
  copas: 'COPAS · AGUA',
  espadas: 'ESPADAS · AIRE',
  oros: 'OROS · TIERRA',
};

function drawMinorSuitEmblem(
  ctx: CanvasRenderingContext2D,
  palo: PaloArcanoMenor,
  cx: number,
  cy: number,
  scale: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#D4AF37';
  ctx.fillStyle = '#D4AF37';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (palo === 'bastos') {
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(0, 48);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -54);
    ctx.bezierCurveTo(10, -42, 10, -30, 0, -22);
    ctx.bezierCurveTo(-10, -30, -10, -42, 0, -54);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.quadraticCurveTo(-16, -10, -18, -22);
    ctx.moveTo(0, 12);
    ctx.quadraticCurveTo(16, 6, 18, -6);
    ctx.stroke();
  } else if (palo === 'copas') {
    ctx.beginPath();
    ctx.moveTo(-28, -28);
    ctx.lineTo(28, -28);
    ctx.bezierCurveTo(26, 4, 15, 16, 0, 18);
    ctx.bezierCurveTo(-15, 16, -26, 4, -28, -28);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(0, 42);
    ctx.moveTo(-18, 44);
    ctx.quadraticCurveTo(0, 38, 18, 44);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -46);
    ctx.bezierCurveTo(6, -38, 6, -33, 0, -30);
    ctx.bezierCurveTo(-6, -33, -6, -38, 0, -46);
    ctx.fill();
  } else if (palo === 'espadas') {
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.lineTo(7, -34);
    ctx.lineTo(4, 24);
    ctx.lineTo(-4, 24);
    ctx.lineTo(-7, -34);
    ctx.closePath();
    ctx.fillStyle = 'rgba(212, 175, 55, 0.22)';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -50);
    ctx.lineTo(0, 46);
    ctx.moveTo(-24, 24);
    ctx.quadraticCurveTo(0, 30, 24, 24);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 48, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#D4AF37';
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    const rOuter = 28;
    const rInner = 11;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? rOuter : rInner;
      const angle = (-Math.PI / 2) + (i * Math.PI) / 5;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(212, 175, 55, 0.22)';
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawTarotCardOnCanvas(
  ctx: CanvasRenderingContext2D,
  item: ShareCardItem,
  img: HTMLImageElement | null,
  cx: number,
  topY: number,
  cardW: number,
  cardH: number,
  compactLabel: boolean,
): void {
  const x = Math.round(cx - cardW / 2);
  const y = Math.round(topY);
  const pad = 8;

  // Outer card frame
  ctx.save();
  ctx.shadowColor = 'rgba(212, 175, 55, 0.22)';
  ctx.shadowBlur = 24;
  drawRoundedRect(ctx, x, y, cardW, cardH, 14);
  ctx.fillStyle = '#13151d';
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, x, y, cardW, cardH, 14);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.75)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const innerX = x + pad;
  const innerY = y + pad;
  const innerW = cardW - pad * 2;
  const innerH = cardH - pad * 2;

  if (img) {
    ctx.save();
    drawRoundedRect(ctx, innerX, innerY, innerW, innerH, 8);
    ctx.clip();
    ctx.filter = 'brightness(1.22) contrast(1.06) saturate(1.08)';

    if (item.invertida) {
      ctx.translate(innerX + innerW / 2, innerY + innerH / 2);
      ctx.rotate(Math.PI);
      ctx.drawImage(img, -innerW / 2, -innerH / 2, innerW, innerH);
    } else {
      ctx.drawImage(img, innerX, innerY, innerW, innerH);
    }
    ctx.restore();
  } else {
    // Editorial gold-on-obsidian vector plate for Minor Arcana
    const plateGrad = ctx.createLinearGradient(innerX, innerY, innerX, innerY + innerH);
    plateGrad.addColorStop(0, '#171b26');
    plateGrad.addColorStop(0.5, '#0b0c10');
    plateGrad.addColorStop(1, '#11131b');
    drawRoundedRect(ctx, innerX, innerY, innerW, innerH, 8);
    ctx.fillStyle = plateGrad;
    ctx.fill();

    drawRoundedRect(ctx, innerX + 8, innerY + 8, innerW - 16, innerH - 16, 5);
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'center';
    if (item.palo) {
      ctx.fillStyle = 'rgba(212, 175, 55, 0.85)';
      ctx.font = compactLabel ? '600 11px Consolas, monospace' : '600 14px Consolas, monospace';
      ctx.fillText(SUIT_CANVAS_LABEL[item.palo], cx, innerY + (compactLabel ? 28 : 38));

      ctx.save();
      const emblemCy = innerY + innerH * 0.48;
      if (item.invertida) {
        ctx.translate(cx, emblemCy);
        ctx.rotate(Math.PI);
        drawMinorSuitEmblem(ctx, item.palo, 0, 0, compactLabel ? 0.95 : 1.45);
      } else {
        drawMinorSuitEmblem(ctx, item.palo, cx, emblemCy, compactLabel ? 0.95 : 1.45);
      }
      ctx.restore();
    }

    ctx.fillStyle = '#f0d27a';
    ctx.font = compactLabel ? 'bold 18px Georgia, serif' : 'bold 26px Georgia, serif';
    ctx.fillText(item.numeroRomano, cx, innerY + innerH - (compactLabel ? 24 : 34));
  }

  // Card title under frame
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f0d27a';
  ctx.font = compactLabel ? 'bold 20px Georgia, serif' : 'bold 24px Georgia, serif';
  const titleText = `${item.numeroRomano} · ${item.nombre}`;
  ctx.fillText(titleText, cx, y + cardH + (compactLabel ? 28 : 34), cardW + 40);

  if (item.invertida) {
    ctx.fillStyle = '#fbbf24';
    ctx.font = compactLabel ? '600 14px Consolas, monospace' : '600 15px Consolas, monospace';
    ctx.fillText('INVERTIDA', cx, y + cardH + (compactLabel ? 48 : 56));
  }
}

/**
 * Renderiza la tarjeta visual compartible (1080x1350 px) en HTML5 Canvas 100 % local.
 */
export async function renderShareCardToPngBlob(lectura: LecturaResultado): Promise<Blob> {
  const payload = buildShareCardPayload(lectura);
  const canvas = document.createElement('canvas');
  canvas.width = SHARE_CARD_WIDTH;
  canvas.height = SHARE_CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el contexto Canvas 2D.');
  }

  // 1. Obsidian background + subtle radial golden aura
  ctx.fillStyle = '#0a0a0c';
  ctx.fillRect(0, 0, SHARE_CARD_WIDTH, SHARE_CARD_HEIGHT);

  const aura = ctx.createRadialGradient(540, 480, 40, 540, 480, 520);
  aura.addColorStop(0, 'rgba(212, 175, 55, 0.14)');
  aura.addColorStop(1, 'rgba(10, 10, 12, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, SHARE_CARD_WIDTH, SHARE_CARD_HEIGHT);

  // Double fine gold border
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.72)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(28, 28, SHARE_CARD_WIDTH - 56, SHARE_CARD_HEIGHT - 56);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(42, 42, SHARE_CARD_WIDTH - 84, SHARE_CARD_HEIGHT - 84);

  // 2. Header
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f0d27a';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText(payload.headerTitle, SHARE_CARD_WIDTH / 2, 118);

  ctx.fillStyle = '#D4AF37';
  ctx.font = '600 19px Consolas, monospace';
  ctx.fillText(`${payload.enfoqueLabel}  ·  ${payload.tiradaLabel.toUpperCase()}`, SHARE_CARD_WIDTH / 2, 158);

  // Thin gold divider
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(390, 184);
  ctx.lineTo(690, 184);
  ctx.stroke();

  // 3. Load and draw revealed cards
  const images = await Promise.all(
    payload.cards.map((c) => (c.imageUrl ? loadImage(c.imageUrl) : Promise.resolve(null))),
  );
  const count = payload.cards.length;

  if (count === 1) {
    drawTarotCardOnCanvas(ctx, payload.cards[0], images[0], 540, 232, 336, 504, false);
  } else if (count === 5) {
    // Card 1 centered top, Camino A (2 & 3) left, Camino B (4 & 5) right
    drawTarotCardOnCanvas(ctx, payload.cards[0], images[0], 540, 206, 172, 258, true);
    const row2Y = 532;
    const xs = [190, 395, 685, 890];
    [1, 2, 3, 4].forEach((idx, pos) => {
      drawTarotCardOnCanvas(ctx, payload.cards[idx], images[idx], xs[pos], row2Y, 172, 258, true);
    });
  } else {
    // 3 cards (or fallback row)
    const cardW = 266;
    const cardH = 399;
    const xs = count === 2 ? [360, 720] : [220, 540, 860];
    payload.cards.slice(0, 3).forEach((card, idx) => {
      drawTarotCardOnCanvas(ctx, card, images[idx], xs[idx] ?? 540, 278, cardW, cardH, false);
    });
  }

  // 4. Verdict editorial box
  const boxX = 84;
  const boxY = 890;
  const boxW = SHARE_CARD_WIDTH - 168;
  const boxH = 320;

  const boxGrad = ctx.createLinearGradient(0, boxY, 0, boxY + boxH);
  boxGrad.addColorStop(0, '#171a24');
  boxGrad.addColorStop(1, '#101218');
  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 22);
  ctx.fillStyle = boxGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.72)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Status badge pill
  const badgeColors: Record<
    VerdictBadge['kind'],
    { bg: string; border: string; text: string }
  > = {
    yes: { bg: 'rgba(6, 78, 59, 0.7)', border: 'rgba(52, 211, 153, 0.65)', text: '#6ee7b7' },
    no: { bg: 'rgba(136, 19, 55, 0.65)', border: 'rgba(251, 113, 133, 0.6)', text: '#fecdd3' },
    cond: { bg: 'rgba(212, 175, 55, 0.16)', border: 'rgba(212, 175, 55, 0.75)', text: '#f0d27a' },
  };
  const bc = badgeColors[payload.badge.kind];

  ctx.font = 'bold 18px Consolas, monospace';
  const badgeTextW = ctx.measureText(payload.badge.label).width;
  const pillW = badgeTextW + 44;
  const pillH = 40;
  const pillX = boxX + 36;
  const pillY = boxY + 32;

  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 20);
  ctx.fillStyle = bc.bg;
  ctx.fill();
  ctx.strokeStyle = bc.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = bc.text;
  ctx.fillText(payload.badge.label, pillX + 22, pillY + 26);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#9ca3af';
  ctx.font = '600 16px Consolas, monospace';
  ctx.fillText('VEREDICTO DEL ORÁCULO', boxX + boxW - 36, pillY + 26);

  // Verdict headline
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fffbeb';
  ctx.font = '600 36px Georgia, serif';
  const headlineLines = wrapLines(ctx, `“${payload.headline}”`, boxW - 72, 4);
  const startLineY = boxY + 132;
  headlineLines.forEach((line, idx) => {
    ctx.fillText(line, boxX + 36, startLineY + idx * 48);
  });

  // 5. Footer editorial seal
  ctx.textAlign = 'center';
  ctx.fillStyle = '#D4AF37';
  ctx.font = 'bold 22px Consolas, monospace';
  ctx.fillText(payload.footerSeal, SHARE_CARD_WIDTH / 2, 1278);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('No se pudo exportar la imagen PNG de la tarjeta.'));
        return;
      }
      resolve(blob);
    }, 'image/png');
  });
}

export async function downloadShareCardPng(lectura: LecturaResultado): Promise<void> {
  const payload = buildShareCardPayload(lectura);
  const blob = await renderShareCardToPngBlob(lectura);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = payload.filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
