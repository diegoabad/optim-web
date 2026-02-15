import { jsPDF } from "jspdf";

// ============================================================
// CONFIGURACIÓN DE DISEÑO MODERNO
// ============================================================

// Dimensiones y espaciado
const FONT_SIZE_TITLE = 20;
const FONT_SIZE_SUBTITLE = 11;
const FONT_SIZE_HEADING = 15;
const FONT_SIZE_NORMAL = 10;
const FONT_SIZE_SMALL = 8;
const MARGIN = 20;
const LINE_HEIGHT = 6;
const PAGE_HEIGHT = 297; // A4
const PAGE_WIDTH = 210;

// Paleta moderna - jerarquía clara y gráficos vivos
const DARK_PRIMARY = [17, 24, 39] as const; // Texto principal
const DARK_SECONDARY = [30, 41, 59] as const; // Headers y bloques
const HEADER_BG = [22, 28, 40] as const; // Fondo cabecera (casi negro)
const ACCENT_PRIMARY = [251, 191, 36] as const; // Amarillo/dorado vivo para acentos
const ACCENT_WARM = [245, 158, 11] as const; // Naranja dorado
const GREY_TEXT = [71, 85, 105] as const; // Texto secundario
const GREY_LIGHT = [148, 163, 184] as const; // Texto terciario (fecha, etc.)
const BORDER_LIGHT = [226, 232, 240] as const; // Bordes
const CHART_PRIMARY = [14, 165, 233] as const; // Azul cielo vivo - gráficos
const CHART_SECONDARY = [56, 189, 248] as const; // Azul claro para gradientes
const CHART_TERTIARY = [34, 197, 94] as const; // Verde para variedad en gráficos
const ORANGE_ACCENT = [249, 115, 22] as const; // Naranja (badges, alertas)
// Criticidad y objetivos (igual que en pantalla)
const CRIT_BAJA = [34, 197, 94] as const;   // #22c55e
const CRIT_MEDIA = [234, 179, 8] as const; // #eab308
const CRIT_ALTA = [239, 68, 68] as const;  // #ef4444
const OBJETIVO_ROJO = [220, 38, 38] as const; // #dc2626
const CEP_AMBER = [245, 158, 11] as const; // #f59e0b
const LINE_BLUE = [2, 132, 199] as const;  // #0284c7

// ============================================================
// COMPONENTES DE DISEÑO
// ============================================================

/** Cabecera con franja oscura: OPTIM y subtítulo en blanco, título separado del borde */
function addModernHeader(doc: jsPDF, title: string, subtitle: string): number {
  const bandH = 26;
  doc.setFillColor(HEADER_BG[0], HEADER_BG[1], HEADER_BG[2]);
  doc.rect(0, 0, PAGE_WIDTH, bandH, "F");
  doc.setFillColor(ACCENT_PRIMARY[0], ACCENT_PRIMARY[1], ACCENT_PRIMARY[2]);
  doc.rect(0, 0, 4, bandH, "F");
  doc.setFontSize(24);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(255, 255, 255);
  doc.text("OPTIM", MARGIN + 2, 13);
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(255, 255, 255);
  doc.text("Sistema de Optimización de Inventarios", MARGIN + 2, 19.5);
  doc.setTextColor(0, 0, 0);
  return bandH + 10;
}

/** Añade número de página sutil abajo a la derecha en todas las hojas */
function addPageNumbers(doc: jsPDF): void {
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(160, 163, 167);
    doc.text(`${i}`, PAGE_WIDTH - MARGIN - 4, PAGE_HEIGHT - 10, { align: "right" });
  }
  doc.setTextColor(0, 0, 0);
}

/** Título de página: jerarquía clara y separación del encabezado */
function addPageTitle(doc: jsPDF, y: number, title: string, description: string): number {
  // Título del informe (bien separado de la cabecera)
  doc.setFontSize(FONT_SIZE_TITLE);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(DARK_PRIMARY[0], DARK_PRIMARY[1], DARK_PRIMARY[2]);
  doc.text(title, MARGIN, y);
  y += 3;
  // Línea de acento bajo el título (más visible)
  doc.setDrawColor(ACCENT_PRIMARY[0], ACCENT_PRIMARY[1], ACCENT_PRIMARY[2]);
  doc.setLineWidth(1.2);
  doc.line(MARGIN, y, MARGIN + 45, y);
  doc.setDrawColor(BORDER_LIGHT[0], BORDER_LIGHT[1], BORDER_LIGHT[2]);
  doc.setLineWidth(0.3);
  doc.line(MARGIN + 48, y, PAGE_WIDTH - MARGIN, y);
  y += 8;
  // Descripción (texto secundario)
  doc.setFontSize(FONT_SIZE_SUBTITLE);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(GREY_TEXT[0], GREY_TEXT[1], GREY_TEXT[2]);
  doc.text(description, MARGIN, y);
  y += 6;
  // Fecha (mismo color oscuro que el resto del texto)
  doc.setFontSize(FONT_SIZE_SMALL);
  doc.setTextColor(GREY_TEXT[0], GREY_TEXT[1], GREY_TEXT[2]);
  const now = new Date().toLocaleString("es-AR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  doc.text(`Generado: ${now}`, MARGIN, y);
  y += 8;
  // Línea que separa cabecera de contenido
  doc.setDrawColor(BORDER_LIGHT[0], BORDER_LIGHT[1], BORDER_LIGHT[2]);
  doc.setLineWidth(0.5);
  doc.line(MARGIN, y, PAGE_WIDTH - MARGIN, y);
  doc.setTextColor(0, 0, 0);
  return y + 10;
}

/** Sección con diseño de card moderno */
function addModernSection(
  doc: jsPDF,
  y: number,
  title: string,
  lines: { label: string; value: string; highlight?: boolean }[]
): number {
  if (y > PAGE_HEIGHT - 60) {
    doc.addPage();
    y = MARGIN;
  }
  
  const sectionWidth = PAGE_WIDTH - 2 * MARGIN;
  const startY = y;
  
  // Header de la sección con fondo oscuro
  doc.setFillColor(DARK_SECONDARY[0], DARK_SECONDARY[1], DARK_SECONDARY[2]);
  doc.rect(MARGIN, y, sectionWidth, 9, "F");
  
  // Acento sutil en el borde superior (línea delgada amarilla)
  doc.setFillColor(ACCENT_PRIMARY[0], ACCENT_PRIMARY[1], ACCENT_PRIMARY[2]);
  doc.rect(MARGIN, y, sectionWidth, 0.8, "F");
  
  y += 6.5;
  
  // Título de sección
  doc.setFontSize(FONT_SIZE_HEADING);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(255, 255, 255);
  doc.text(title, MARGIN + 3, y);
  
  y += 5;
  
  // Contenido con bordes
  doc.setDrawColor(BORDER_LIGHT[0], BORDER_LIGHT[1], BORDER_LIGHT[2]);
  doc.setLineWidth(0.3);
  
  doc.setFontSize(FONT_SIZE_NORMAL);
  doc.setFont("helvetica", "normal");
  
  for (let i = 0; i < lines.length; i++) {
    const { label, value, highlight } = lines[i];
    
    // Fila alternada sutil
    if (i % 2 === 0) {
      doc.setFillColor(250, 250, 250);
      doc.rect(MARGIN, y - 4, sectionWidth, LINE_HEIGHT, "F");
    }
    
    // Label
    doc.setTextColor(GREY_TEXT[0], GREY_TEXT[1], GREY_TEXT[2]);
    doc.setFont("helvetica", "normal");
    doc.text(label, MARGIN + 3, y);
    
    // Value - los valores importantes en negro bold, no amarillo
    if (highlight) {
      doc.setFont("helvetica", "bold");
      doc.setTextColor(DARK_PRIMARY[0], DARK_PRIMARY[1], DARK_PRIMARY[2]);
    } else {
      doc.setFont("helvetica", "normal");
      doc.setTextColor(DARK_PRIMARY[0], DARK_PRIMARY[1], DARK_PRIMARY[2]);
    }
    doc.text(value, MARGIN + 80, y);
    
    y += LINE_HEIGHT;
  }
  
  // Borde completo de la card
  const cardHeight = y - startY;
  doc.setDrawColor(BORDER_LIGHT[0], BORDER_LIGHT[1], BORDER_LIGHT[2]);
  doc.setLineWidth(0.3);
  doc.rect(MARGIN, startY, sectionWidth, cardHeight);
  
  doc.setTextColor(0, 0, 0);
  return y + 8;
}

/** Badge/pill para destacar valores importantes */
function addBadge(doc: jsPDF, x: number, y: number, text: string, type: "primary" | "warning" | "success" = "primary"): void {
  const colors = {
    primary: ACCENT_PRIMARY,
    warning: ORANGE_ACCENT,
    success: [34, 197, 94] as const,
  };
  
  const color = colors[type];
  const padding = 3;
  const textWidth = doc.getTextWidth(text);
  const badgeWidth = textWidth + padding * 2;
  
  // Fondo del badge
  doc.setFillColor(color[0], color[1], color[2]);
  doc.roundedRect(x, y - 4, badgeWidth, 6, 1.5, 1.5, "F");
  
  // Texto
  doc.setFontSize(FONT_SIZE_SMALL);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(255, 255, 255);
  doc.text(text, x + padding, y);
  
  doc.setTextColor(0, 0, 0);
}

// ============================================================
// COMPONENTES DE GRÁFICOS
// ============================================================

const CHART_WIDTH = 170;
const CHART_HEIGHT = 50;

/** Etiquetas de ejes X/Y: máximo los decimales indicados, sin ceros finales (ej. 10.5 en vez de 10.50) */
function axisLabel(val: number, decimals = 0): string {
  if (decimals <= 0) return String(Math.round(val));
  const r = Math.round(val * Math.pow(10, decimals)) / Math.pow(10, decimals);
  return r.toString();
}

function ticksFromData(values: number[], maxTicks: number, includeZero?: boolean): number[] {
  const uniq = [...new Set(values)].filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  if (includeZero && !uniq.includes(0)) uniq.unshift(0);
  uniq.sort((a, b) => a - b);
  if (uniq.length <= maxTicks) return uniq;
  const step = (uniq.length - 1) / (maxTicks - 1);
  const out: number[] = [];
  for (let i = 0; i < maxTicks; i++) {
    const idx = i === maxTicks - 1 ? uniq.length - 1 : Math.round(i * step);
    out.push(uniq[idx]);
  }
  return [...new Set(out)].sort((a, b) => a - b);
}

/** Gráfico de barras profesional con ejes bien definidos */
function drawModernBarChart(
  doc: jsPDF,
  y: number,
  title: string,
  data: { month: string; demanda: number }[]
): number {
  if (y > PAGE_HEIGHT - CHART_HEIGHT - 50) {
    doc.addPage();
    y = MARGIN;
  }
  
  // Título del gráfico
  doc.setFontSize(FONT_SIZE_HEADING);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(DARK_PRIMARY[0], DARK_PRIMARY[1], DARK_PRIMARY[2]);
  doc.text(title, MARGIN, y);
  
  y += 8;
  
  const leftMargin = 18; // Espacio para números del eje Y
  const bottomMargin = 8; // Espacio para labels del eje X
  const chartLeft = MARGIN + leftMargin;
  const chartTop = y;
  const chartW = CHART_WIDTH - leftMargin - 4;
  const chartH = CHART_HEIGHT - bottomMargin;
  
  const maxVal = Math.max(1, ...data.map((d) => d.demanda));
  
  // Calcular ticks del eje Y (valores redondeados)
  const yTickCount = 5;
  const stepSize = Math.ceil(maxVal / (yTickCount - 1) / 10) * 10; // Redondear a decenas
  const yTicks: number[] = [];
  for (let i = 0; i < yTickCount; i++) {
    yTicks.push(i * stepSize);
  }
  const chartMaxVal = yTicks[yTicks.length - 1];
  
  // GRID HORIZONTAL (líneas de fondo)
  doc.setDrawColor(BORDER_LIGHT[0], BORDER_LIGHT[1], BORDER_LIGHT[2]);
  doc.setLineWidth(0.3);
  for (const v of yTicks) {
    const yPos = chartTop + chartH - (v / chartMaxVal) * chartH;
    doc.line(chartLeft, yPos, chartLeft + chartW, yPos);
  }
  
  // EJE Y - Labels de valores
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(GREY_TEXT[0], GREY_TEXT[1], GREY_TEXT[2]);
  for (const v of yTicks) {
    const yPos = chartTop + chartH - (v / chartMaxVal) * chartH;
    doc.text(String(v), chartLeft - 4, yPos + 1, { align: "right" });
  }
  
  // Calcular ancho de barras
  const barW = (chartW / data.length) * 0.7; // 70% del espacio disponible
  const gap = (chartW / data.length) * 0.3; // 30% de espacio entre barras
  
  // BARRAS con gradiente azul
  for (let i = 0; i < data.length; i++) {
    const v = data[i].demanda;
    const h = chartMaxVal > 0 ? (v / chartMaxVal) * chartH : 0;
    const x = chartLeft + (i * chartW) / data.length + gap / 2;
    const barY = chartTop + chartH - h;
    doc.setFillColor(CHART_PRIMARY[0], CHART_PRIMARY[1], CHART_PRIMARY[2]);
    doc.rect(x, barY, barW, h, "F");
    doc.setDrawColor(DARK_PRIMARY[0], DARK_PRIMARY[1], DARK_PRIMARY[2]);
    doc.setLineWidth(0.3);
    doc.rect(x, barY, barW, h);
  }
  
  // EJE X - Labels de meses
  doc.setFontSize(7);
  doc.setTextColor(GREY_TEXT[0], GREY_TEXT[1], GREY_TEXT[2]);
  for (let i = 0; i < Math.min(data.length, 12); i++) {
    const x = chartLeft + (i * chartW) / data.length + gap / 2 + barW / 2;
    doc.text(data[i].month, x, chartTop + chartH + 5, { align: "center" });
  }
  
  // MARCO DEL GRÁFICO (ejes X e Y visibles)
  doc.setDrawColor(DARK_PRIMARY[0], DARK_PRIMARY[1], DARK_PRIMARY[2]);
  doc.setLineWidth(0.8);
  // Eje Y (izquierdo)
  doc.line(chartLeft, chartTop, chartLeft, chartTop + chartH);
  // Eje X (inferior)
  doc.line(chartLeft, chartTop + chartH, chartLeft + chartW, chartTop + chartH);
  
  doc.setTextColor(0, 0, 0);
  return y + CHART_HEIGHT + 6;
}

/** Opciones extendidas para gráficos con criticidad/objetivo */
export type LineChartExtraOptions = {
  xDecimals?: number;
  yDecimals?: number;
  /** Ticks del eje X (mismos que en pantalla). Si no se pasan, se calculan con ticksFromData. */
  xTicks?: number[];
  /** Ticks del eje Y (mismos que en pantalla). Si no se pasan, se calculan con ticksFromData. */
  yTicks?: number[];
  /** Leyenda arriba del gráfico (ej. criticidad o objetivo) */
  legendItems?: { label: string; color: [number, number, number]; dashed?: boolean }[];
  /** Líneas verticales de referencia (ej. 80%, 95%, 99.9% o CEP) */
  verticalRefs?: { x: number; color: [number, number, number]; dashed?: boolean; label?: string }[];
  /** Línea horizontal de referencia (ej. objetivo Poisson) */
  horizontalRef?: { y: number; color: [number, number, number]; dashed?: boolean };
  /** Color de la línea principal (RGB 0-255; por defecto azul CHART_PRIMARY) */
  lineColor?: [number, number, number];
};

/** Gráfico de líneas profesional con ejes bien definidos */
function drawModernLineChart(
  doc: jsPDF,
  y: number,
  title: string,
  data: { x: number; y: number }[],
  yLabel?: string,
  options?: LineChartExtraOptions
): number {
  const xDec = options?.xDecimals ?? 0;
  const yDec = options?.yDecimals ?? 1;
  const lineColor = options?.lineColor ?? CHART_PRIMARY;

  if (y > PAGE_HEIGHT - CHART_HEIGHT - 55) {
    doc.addPage();
    y = MARGIN;
  }

  // Título del gráfico
  doc.setFontSize(FONT_SIZE_HEADING);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(DARK_PRIMARY[0], DARK_PRIMARY[1], DARK_PRIMARY[2]);
  doc.text(title, MARGIN, y);

  y += 8;

  // Leyenda arriba (como en pantalla: trazo punteado + texto)
  if (options?.legendItems && options.legendItems.length > 0) {
    const legendY = y;
    doc.setFontSize(FONT_SIZE_SMALL);
    doc.setFont("helvetica", "normal");
    const segWidth = 8;
    const gap = 10;
    const centerChart = MARGIN + leftMarginForChart + (CHART_WIDTH - leftMarginForChart - rightMarginForChart) / 2;
    let totalLegendW = 0;
    for (const seg of options.legendItems) {
      totalLegendW += segWidth + gap + doc.getTextWidth(seg.label) + 2;
    }
    totalLegendW -= gap;
    let segX = Math.max(MARGIN, centerChart - totalLegendW / 2);
    for (const seg of options.legendItems) {
      doc.setDrawColor(seg.color[0], seg.color[1], seg.color[2]);
      doc.setLineWidth(0.45);
      if (seg.dashed) {
        doc.setLineDashPattern([3, 2], 0);
        doc.line(segX, legendY, segX + segWidth, legendY);
        doc.setLineDashPattern([], 0);
      } else {
        doc.line(segX, legendY, segX + segWidth, legendY);
      }
      doc.setTextColor(seg.color[0], seg.color[1], seg.color[2]);
      doc.text(seg.label, segX + segWidth + 2, legendY + 1.2);
      segX += segWidth + gap + doc.getTextWidth(seg.label) + 2;
    }
    doc.setTextColor(0, 0, 0);
    y += 10;
  }

  const leftMargin = 22;
  const bottomMargin = 10;
  const rightMargin = rightMarginForChart;
  const chartLeft = MARGIN + leftMargin;
  const chartTop = y;
  const chartW = CHART_WIDTH - leftMargin - rightMargin;
  const chartH = CHART_HEIGHT - bottomMargin;

  if (data.length < 2) return y + CHART_HEIGHT + 6;

  const xs = data.map((d) => d.x);
  const ys = data.map((d) => d.y);
  let minX = Math.min(...xs);
  let maxX = Math.max(...xs);
  let minY = Math.min(...ys);
  let maxY = Math.max(...ys);
  if (options?.verticalRefs) {
    for (const ref of options.verticalRefs) {
      minX = Math.min(minX, ref.x);
      maxX = Math.max(maxX, ref.x);
    }
  }
  if (options?.horizontalRef) {
    minY = Math.min(minY, options.horizontalRef.y);
    maxY = Math.max(maxY, options.horizontalRef.y);
  }
  const rangeX = maxX - minX || 1;
  const rangeY = maxY - minY || 1;

  const xTicks = (options?.xTicks && options.xTicks.length > 0) ? options.xTicks : ticksFromData(xs, 6);
  const yTicks = (options?.yTicks && options.yTicks.length > 0) ? options.yTicks : ticksFromData(ys, 6);

  // GRID
  doc.setDrawColor(BORDER_LIGHT[0], BORDER_LIGHT[1], BORDER_LIGHT[2]);
  doc.setLineWidth(0.3);
  for (const v of yTicks) {
    const yPos = chartTop + chartH - ((v - minY) / rangeY) * chartH;
    doc.line(chartLeft, yPos, chartLeft + chartW, yPos);
  }
  for (const v of xTicks) {
    const xPos = chartLeft + ((v - minX) / rangeX) * chartW;
    doc.line(xPos, chartTop, xPos, chartTop + chartH);
  }

  // EJE Y - Labels
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(GREY_TEXT[0], GREY_TEXT[1], GREY_TEXT[2]);
  for (const v of yTicks) {
    const yPos = chartTop + chartH - ((v - minY) / rangeY) * chartH;
    doc.text(axisLabel(v, yDec), chartLeft - 4, yPos + 1, { align: "right" });
  }
  for (const v of xTicks) {
    const xPos = chartLeft + ((v - minX) / rangeX) * chartW;
    doc.text(axisLabel(v, xDec), xPos, chartTop + chartH + 5, { align: "center" });
  }

  // Línea horizontal de referencia (objetivo Poisson)
  if (options?.horizontalRef) {
    const ref = options.horizontalRef;
    const yPos = chartTop + chartH - ((ref.y - minY) / rangeY) * chartH;
    if (yPos >= chartTop && yPos <= chartTop + chartH) {
      doc.setDrawColor(ref.color[0], ref.color[1], ref.color[2]);
      doc.setLineWidth(0.45);
      if (ref.dashed) doc.setLineDashPattern([3, 2], 0);
      doc.line(chartLeft, yPos, chartLeft + chartW, yPos);
      if (ref.dashed) doc.setLineDashPattern([], 0);
    }
  }

  // Líneas verticales de referencia (criticidad o CEP)
  if (options?.verticalRefs) {
    for (const ref of options.verticalRefs) {
      const xPos = chartLeft + ((ref.x - minX) / rangeX) * chartW;
      if (xPos >= chartLeft && xPos <= chartLeft + chartW) {
        doc.setDrawColor(ref.color[0], ref.color[1], ref.color[2]);
        doc.setLineWidth(0.45);
        if (ref.dashed) doc.setLineDashPattern([3, 2], 0);
        doc.line(xPos, chartTop, xPos, chartTop + chartH);
        if (ref.dashed) doc.setLineDashPattern([], 0);
        if (ref.label) {
          doc.setFontSize(7);
          doc.setFont("helvetica", "bold");
          doc.setTextColor(ref.color[0], ref.color[1], ref.color[2]);
          doc.text(ref.label, xPos, chartTop - 2, { align: "center" });
          doc.setTextColor(0, 0, 0);
        }
      }
    }
  }

  // Línea principal (azul como en pantalla)
  doc.setDrawColor(lineColor[0], lineColor[1], lineColor[2]);
  doc.setLineWidth(0.5);
  for (let i = 0; i < data.length - 1; i++) {
    const x0 = chartLeft + ((data[i].x - minX) / rangeX) * chartW;
    const y0 = chartTop + chartH - ((data[i].y - minY) / rangeY) * chartH;
    const x1 = chartLeft + ((data[i + 1].x - minX) / rangeX) * chartW;
    const y1 = chartTop + chartH - ((data[i + 1].y - minY) / rangeY) * chartH;
    doc.line(x0, y0, x1, y1);
  }

  const pointR = 1;
  doc.setFillColor(lineColor[0], lineColor[1], lineColor[2]);
  doc.setDrawColor(lineColor[0], lineColor[1], lineColor[2]);
  doc.setLineWidth(0.3);
  for (let i = 0; i < data.length; i++) {
    const px = chartLeft + ((data[i].x - minX) / rangeX) * chartW;
    const py = chartTop + chartH - ((data[i].y - minY) / rangeY) * chartH;
    doc.circle(px, py, pointR, "FD");
  }

  doc.setDrawColor(DARK_PRIMARY[0], DARK_PRIMARY[1], DARK_PRIMARY[2]);
  doc.setLineWidth(0.8);
  doc.line(chartLeft, chartTop, chartLeft, chartTop + chartH);
  doc.line(chartLeft, chartTop + chartH, chartLeft + chartW, chartTop + chartH);

  if (yLabel) {
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(GREY_TEXT[0], GREY_TEXT[1], GREY_TEXT[2]);
    doc.text(yLabel, MARGIN + 5, chartTop + chartH / 2, { angle: 90 });
  }

  doc.setTextColor(0, 0, 0);
  return y + CHART_HEIGHT + 6;
}

const leftMarginForChart = 22;
const rightMarginForChart = 26; // espacio derecho para que no se corten leyenda ni etiquetas (ej. 99.9%)

/** Tabla moderna de datos */
function addModernTable(
  doc: jsPDF,
  y: number,
  headers: [string, string],
  rows: [string, string][]
): number {
  if (y > PAGE_HEIGHT - 50) {
    doc.addPage();
    y = MARGIN;
  }
  
  y += 5;
  
  const colW = [85, 85];
  const rowH = 7;
  const tableLeft = MARGIN;
  const tableWidth = 170;
  
  // Header de tabla
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setFillColor(DARK_SECONDARY[0], DARK_SECONDARY[1], DARK_SECONDARY[2]);
  doc.rect(tableLeft, y - 5, tableWidth, rowH, "F");
  
  // Acento sutil en header (línea delgada amarilla)
  doc.setFillColor(ACCENT_PRIMARY[0], ACCENT_PRIMARY[1], ACCENT_PRIMARY[2]);
  doc.rect(tableLeft, y - 5, tableWidth, 0.8, "F");
  
  doc.setTextColor(255, 255, 255);
  doc.text(headers[0], tableLeft + 3, y);
  doc.text(headers[1], tableLeft + colW[0] + 3, y);
  
  y += rowH;
  
  // Filas
  doc.setFont("helvetica", "normal");
  doc.setTextColor(DARK_PRIMARY[0], DARK_PRIMARY[1], DARK_PRIMARY[2]);
  const maxRows = Math.min(rows.length, 20);
  
  for (let i = 0; i < maxRows; i++) {
    if (y > PAGE_HEIGHT - 20) {
      doc.addPage();
      y = MARGIN;
    }
    
    // Fila alternada
    if (i % 2 === 0) {
      doc.setFillColor(250, 250, 250);
      doc.rect(tableLeft, y - 5, tableWidth, rowH, "F");
    }
    
    doc.text(rows[i][0], tableLeft + 3, y);
    doc.text(rows[i][1], tableLeft + colW[0] + 3, y);
    
    // Línea divisoria sutil
    doc.setDrawColor(BORDER_LIGHT[0], BORDER_LIGHT[1], BORDER_LIGHT[2]);
    doc.setLineWidth(0.2);
    doc.line(tableLeft, y + 2, tableLeft + tableWidth, y + 2);
    
    y += rowH;
  }
  
  doc.setTextColor(0, 0, 0);
  return y + 8;
}

/** Tabla con N columnas para comparación de proyectos */
function addCompareTable(
  doc: jsPDF,
  y: number,
  headers: string[],
  rows: string[][]
): number {
  if (!headers.length || !rows.length) return y;
  if (y > PAGE_HEIGHT - 50) {
    doc.addPage();
    y = MARGIN;
  }
  y += 5;
  const tableLeft = MARGIN;
  const tableWidth = PAGE_WIDTH - 2 * MARGIN;
  const colCount = headers.length;
  const colW = tableWidth / colCount;
  const rowH = 6;
  const fontSize = colCount > 3 ? 7 : 9;
  doc.setFontSize(fontSize);
  doc.setFont("helvetica", "bold");
  doc.setFillColor(DARK_SECONDARY[0], DARK_SECONDARY[1], DARK_SECONDARY[2]);
  doc.rect(tableLeft, y - 4, tableWidth, rowH, "F");
  doc.setFillColor(ACCENT_PRIMARY[0], ACCENT_PRIMARY[1], ACCENT_PRIMARY[2]);
  doc.rect(tableLeft, y - 4, tableWidth, 0.6, "F");
  doc.setTextColor(255, 255, 255);
  headers.forEach((h, i) => {
    const x = tableLeft + i * colW + 2;
    doc.text(h.length > 10 ? h.slice(0, 9) + "…" : h, x, y);
  });
  y += rowH;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(DARK_PRIMARY[0], DARK_PRIMARY[1], DARK_PRIMARY[2]);
  const maxRows = Math.min(rows.length, 25);
  for (let i = 0; i < maxRows; i++) {
    if (y > PAGE_HEIGHT - 18) {
      doc.addPage();
      y = MARGIN;
    }
    if (i % 2 === 0) {
      doc.setFillColor(250, 250, 250);
      doc.rect(tableLeft, y - 4, tableWidth, rowH, "F");
    }
    const row = rows[i];
    row.forEach((cell, j) => {
      const x = tableLeft + j * colW + 2;
      doc.text(String(cell).slice(0, 14), x, y);
    });
    doc.setDrawColor(BORDER_LIGHT[0], BORDER_LIGHT[1], BORDER_LIGHT[2]);
    doc.setLineWidth(0.2);
    doc.line(tableLeft, y + 2, tableLeft + tableWidth, y + 2);
    y += rowH;
  }
  doc.setTextColor(0, 0, 0);
  return y + 8;
}

// ============================================================
// FUNCIONES DE EXPORTACIÓN
// ============================================================

export interface PDPPdfOptions {
  withCharts?: boolean;
  demandChartData?: { month: string; demanda: number }[];
  chartPPByConfidence?: { confidence: number; reorderPoint: number }[];
  chartNSByConfidence?: { confidence: number; serviceLevel: number }[];
  chartNSByLeadTime?: { days: number; serviceLevel: number }[];
}

export function exportPDPToPdf(
  results: {
    reorderPoint: number;
    serviceLevel: number;
    confidenceLevel: number;
    annualDemand: number;
    averageDailyDemand: number;
    averageLeadTime: number;
    mad: number;
    safetyStock: number;
    criticality: string;
  },
  filename = "OPTIM-Punto-de-Pedido.pdf",
  options: PDPPdfOptions = {}
): void {
  const doc = new jsPDF();
  let y = addModernHeader(doc, "Punto de Pedido", "Análisis de reorden optimizado");
  
  y = addPageTitle(
    doc,
    y,
    "Punto de Pedido",
    "Análisis de demanda y stock de seguridad optimizado"
  );
  
  // Sección de resultados principales (destacados)
  y = addModernSection(doc, y, "Resultados Principales", [
    { label: "Punto de Pedido", value: `${results.reorderPoint} piezas`, highlight: true },
    { label: "Nivel de Servicio", value: `${results.serviceLevel} %`, highlight: true },
    { label: "Nivel de Confianza", value: `${results.confidenceLevel} %` },
  ]);
  
  // Sección de detalles
  y = addModernSection(doc, y, "Detalles del Análisis", [
    { label: "Demanda Anual", value: `${results.annualDemand.toLocaleString()} unid.` },
    { label: "Demanda Diaria Promedio", value: `${results.averageDailyDemand.toFixed(2)} unid./día` },
    { label: "Tiempo de Entrega Promedio", value: `${Math.round(results.averageLeadTime)} días` },
    { label: "Stock de Seguridad", value: `${results.safetyStock} piezas`, highlight: true },
    { label: "MAD (Desviación Media Absoluta)", value: results.mad.toFixed(2) },
    { label: "Nivel de Criticidad", value: results.criticality },
  ]);
  
  // Gráficos y tablas
  if (options.withCharts) {
    doc.addPage();
    y = MARGIN + 10;
    
    if (options.demandChartData && options.demandChartData.length > 0) {
      y = drawModernBarChart(
        doc,
        y,
        "1. Distribución de Demanda Mensual",
        options.demandChartData
      );
      y = addModernTable(
        doc,
        y,
        ["Mes", "Demanda (unid.)"],
        options.demandChartData.map((r) => [r.month, String(r.demanda)])
      );
    }
    
    if (options.chartPPByConfidence && options.chartPPByConfidence.length > 0) {
      doc.addPage();
      y = MARGIN + 10;
      const ppData = options.chartPPByConfidence;
      const lineData = ppData.map((r) => ({ x: r.confidence, y: r.reorderPoint }));
      const ppMinY = Math.min(...ppData.map((r) => r.reorderPoint));
      const ppMaxY = Math.max(...ppData.map((r) => r.reorderPoint));
      const ppYTicks: number[] = [];
      for (let i = Math.floor(ppMinY); i <= Math.ceil(ppMaxY); i++) ppYTicks.push(i);
      y = drawModernLineChart(
        doc,
        y,
        "1. Punto de Pedido vs Nivel de Confianza",
        lineData,
        "P. pedido",
        {
          xDecimals: 0,
          yDecimals: 1,
          xTicks: [...new Set(ppData.map((r) => r.confidence))].sort((a, b) => a - b),
          yTicks: ppYTicks.length > 0 ? ppYTicks : undefined,
          lineColor: [...LINE_BLUE],
          legendItems: [
            { label: "Criticidad baja (80%)", color: [...CRIT_BAJA], dashed: true },
            { label: "Criticidad media (95%)", color: [...CRIT_MEDIA], dashed: true },
            { label: "Criticidad alta (99,9%)", color: [...CRIT_ALTA], dashed: true },
          ],
          verticalRefs: [
            { x: 80, color: [...CRIT_BAJA], dashed: true },
            { x: 95, color: [...CRIT_MEDIA], dashed: true },
            { x: 99.9, color: [...CRIT_ALTA], dashed: true },
          ],
        }
      );
      y = addModernTable(
        doc,
        y,
        ["Confianza (%)", "Punto de Pedido"],
        options.chartPPByConfidence.map((r) => [
          `${r.confidence}%`,
          r.reorderPoint.toFixed(2),
        ])
      );
    }
    
    if (options.chartNSByConfidence && options.chartNSByConfidence.length > 0) {
      doc.addPage();
      y = MARGIN + 10;
      const nsConfData = options.chartNSByConfidence;
      const lineData = nsConfData.map((r) => ({ x: r.confidence, y: r.serviceLevel }));
      y = drawModernLineChart(
        doc,
        y,
        "2. Nivel de Servicio vs Nivel de Confianza",
        lineData,
        "N. servicio %",
        {
          xDecimals: 0,
          yDecimals: 1,
          xTicks: [...new Set(nsConfData.map((r) => r.confidence))].sort((a, b) => a - b),
          yTicks: [...new Set(nsConfData.map((r) => r.serviceLevel))].sort((a, b) => a - b),
          lineColor: [...LINE_BLUE],
          legendItems: [
            { label: "Criticidad baja (80%)", color: [...CRIT_BAJA], dashed: true },
            { label: "Criticidad media (95%)", color: [...CRIT_MEDIA], dashed: true },
            { label: "Criticidad alta (99,9%)", color: [...CRIT_ALTA], dashed: true },
          ],
          verticalRefs: [
            { x: 80, color: [...CRIT_BAJA], dashed: true },
            { x: 95, color: [...CRIT_MEDIA], dashed: true },
            { x: 99.9, color: [...CRIT_ALTA], dashed: true },
          ],
        }
      );
      y = addModernTable(
        doc,
        y,
        ["Confianza (%)", "Nivel de Servicio (%)"],
        options.chartNSByConfidence.map((r) => [
          `${r.confidence}%`,
          r.serviceLevel.toFixed(2),
        ])
      );
    }
    
    if (options.chartNSByLeadTime && options.chartNSByLeadTime.length > 0) {
      doc.addPage();
      y = MARGIN + 10;
      const nsLtData = options.chartNSByLeadTime;
      const lineData = nsLtData.map((r) => ({ x: r.days, y: r.serviceLevel }));
      y = drawModernLineChart(
        doc,
        y,
        "3. Nivel de Servicio vs Tiempo de Entrega",
        lineData,
        "N. servicio %",
        {
          xDecimals: 0,
          yDecimals: 1,
          xTicks: [...new Set(nsLtData.map((r) => r.days))].sort((a, b) => a - b),
          yTicks: [...new Set(nsLtData.map((r) => r.serviceLevel))].sort((a, b) => a - b),
        }
      );
      y = addModernTable(
        doc,
        y,
        ["Días", "Nivel de Servicio (%)"],
        options.chartNSByLeadTime.map((r) => [
          String(Math.round(r.days)),
          r.serviceLevel.toFixed(2),
        ])
      );
    }
  }
  
  addPageNumbers(doc);
  doc.save(filename);
}

/** Exporta solo el gráfico y tabla actual del modal (un solo gráfico + su tabla a PDF) */
export function exportPDPModalChartToPdf(
  tab: "demand" | "trend" | "pp-confidence" | "ns-confidence" | "ns-leadtime",
  options: {
    demandChartData?: { month: string; demanda: number }[];
    chartPPByConfidence?: { confidence: number; reorderPoint: number }[];
    chartNSByConfidence?: { confidence: number; serviceLevel: number }[];
    chartNSByLeadTime?: { days: number; serviceLevel: number }[];
  },
  filename?: string
): void {
  const doc = new jsPDF();
  let y = addModernHeader(doc, "Punto de Pedido", "Gráfico del análisis");
  y += 6;

  if (tab === "demand" && options.demandChartData && options.demandChartData.length > 0) {
    y = drawModernBarChart(doc, y, "Distribución de Demanda Mensual", options.demandChartData);
    y = addModernTable(doc, y, ["Mes", "Demanda (unid.)"], options.demandChartData.map((r) => [r.month, String(r.demanda)]));
  } else if (tab === "trend" && options.demandChartData && options.demandChartData.length > 0) {
    const lineData = options.demandChartData.map((r, i) => ({ x: i + 1, y: r.demanda }));
    y = drawModernLineChart(doc, y, "Tendencia de Demanda Mensual", lineData, "Demanda (unid.)", { xDecimals: 0, yDecimals: 0 });
    y = addModernTable(doc, y, ["Mes", "Demanda (unid.)"], options.demandChartData.map((r) => [r.month, String(r.demanda)]));
  } else if (tab === "pp-confidence" && options.chartPPByConfidence && options.chartPPByConfidence.length > 0) {
    const ppData = options.chartPPByConfidence;
    const lineData = ppData.map((r) => ({ x: r.confidence, y: r.reorderPoint }));
    const ppMinY = Math.min(...ppData.map((r) => r.reorderPoint));
    const ppMaxY = Math.max(...ppData.map((r) => r.reorderPoint));
    const ppYTicks: number[] = [];
    for (let i = Math.floor(ppMinY); i <= Math.ceil(ppMaxY); i++) ppYTicks.push(i);
    y = drawModernLineChart(doc, y, "Punto de Pedido vs Nivel de Confianza", lineData, "P. pedido", {
      xDecimals: 0,
      yDecimals: 1,
      xTicks: [...new Set(ppData.map((r) => r.confidence))].sort((a, b) => a - b),
      yTicks: ppYTicks.length > 0 ? ppYTicks : undefined,
      lineColor: [...LINE_BLUE],
      legendItems: [
        { label: "Criticidad baja (80%)", color: [...CRIT_BAJA], dashed: true },
        { label: "Criticidad media (95%)", color: [...CRIT_MEDIA], dashed: true },
        { label: "Criticidad alta (99,9%)", color: [...CRIT_ALTA], dashed: true },
      ],
      verticalRefs: [
        { x: 80, color: [...CRIT_BAJA], dashed: true },
        { x: 95, color: [...CRIT_MEDIA], dashed: true },
        { x: 99.9, color: [...CRIT_ALTA], dashed: true },
      ],
    });
    y = addModernTable(doc, y, ["Confianza (%)", "Punto de Pedido"], options.chartPPByConfidence.map((r) => [`${r.confidence}%`, r.reorderPoint.toFixed(2)]));
  } else if (tab === "ns-confidence" && options.chartNSByConfidence && options.chartNSByConfidence.length > 0) {
    const nsConfData = options.chartNSByConfidence;
    const lineData = nsConfData.map((r) => ({ x: r.confidence, y: r.serviceLevel }));
    y = drawModernLineChart(doc, y, "Nivel de Servicio vs Nivel de Confianza", lineData, "N. servicio %", {
      xDecimals: 0,
      yDecimals: 1,
      xTicks: [...new Set(nsConfData.map((r) => r.confidence))].sort((a, b) => a - b),
      yTicks: [...new Set(nsConfData.map((r) => r.serviceLevel))].sort((a, b) => a - b),
      lineColor: [...LINE_BLUE],
      legendItems: [
        { label: "Criticidad baja (80%)", color: [...CRIT_BAJA], dashed: true },
        { label: "Criticidad media (95%)", color: [...CRIT_MEDIA], dashed: true },
        { label: "Criticidad alta (99,9%)", color: [...CRIT_ALTA], dashed: true },
      ],
      verticalRefs: [
        { x: 80, color: [...CRIT_BAJA], dashed: true },
        { x: 95, color: [...CRIT_MEDIA], dashed: true },
        { x: 99.9, color: [...CRIT_ALTA], dashed: true },
      ],
    });
    y = addModernTable(doc, y, ["Confianza (%)", "Nivel de Servicio (%)"], options.chartNSByConfidence.map((r) => [`${r.confidence}%`, r.serviceLevel.toFixed(2)]));
  } else if (tab === "ns-leadtime" && options.chartNSByLeadTime && options.chartNSByLeadTime.length > 0) {
    const nsLtData = options.chartNSByLeadTime;
    const lineData = nsLtData.map((r) => ({ x: r.days, y: r.serviceLevel }));
    y = drawModernLineChart(doc, y, "Nivel de Servicio vs Tiempo de Entrega", lineData, "N. servicio %", {
      xDecimals: 0,
      yDecimals: 1,
      xTicks: [...new Set(nsLtData.map((r) => r.days))].sort((a, b) => a - b),
      yTicks: [...new Set(nsLtData.map((r) => r.serviceLevel))].sort((a, b) => a - b),
    });
    y = addModernTable(doc, y, ["Días", "Nivel de Servicio (%)"], options.chartNSByLeadTime.map((r) => [String(Math.round(r.days)), r.serviceLevel.toFixed(2)]));
  }
  addPageNumbers(doc);
  doc.save(filename ?? "OPTIM-Grafico-Punto-de-Pedido.pdf");
}

export interface PoissonPdfOptions {
  withCharts?: boolean;
  chartTableData?: { stock: number; confidence: number }[];
}

export function exportPoissonToPdf(
  results: {
    stockMin: number;
    stockMax: number;
    targetConfidence: number;
    actualConfidence: number;
    lambda: number;
    criticality: string;
    table?: { stock: number; confidence: number }[];
  },
  filename = "OPTIM-Poisson-Baja-Rotacion.pdf",
  options: PoissonPdfOptions = {}
): void {
  const doc = new jsPDF();
  let y = addModernHeader(doc, "Baja Rotación (Poisson)", "Modelo probabilístico");
  
  y = addPageTitle(
    doc,
    y,
    "Baja Rotación (Poisson)",
    "Análisis probabilístico para productos de baja rotación"
  );
  
  y = addModernSection(doc, y, "Resultados del Análisis", [
    { label: "Stock Mínimo Recomendado", value: `${results.stockMin} piezas`, highlight: true },
    { label: "Stock Máximo Recomendado", value: `${results.stockMax} piezas`, highlight: true },
    { label: "Nivel de Confianza Objetivo", value: `${results.targetConfidence} %` },
    { label: "Nivel de Confianza Real", value: `${results.actualConfidence} %` },
    { label: "Lambda (λ)", value: results.lambda.toFixed(4) },
    { label: "Nivel de Criticidad", value: results.criticality },
  ]);
  
  if (options.withCharts && options.chartTableData && options.chartTableData.length > 0) {
    doc.addPage();
    y = MARGIN + 10;
    const lineData = options.chartTableData.map((r) => ({ x: r.stock, y: r.confidence }));
    y = drawModernLineChart(
      doc,
      y,
      "Curva de Nivel de Confianza",
      lineData,
      "Confianza (%)",
      {
        xDecimals: 0,
        yDecimals: 2,
        lineColor: [...LINE_BLUE],
        legendItems: [{ label: `Objetivo ${results.targetConfidence}%`, color: [...OBJETIVO_ROJO], dashed: true }],
        horizontalRef: { y: results.targetConfidence, color: [...OBJETIVO_ROJO], dashed: true },
      }
    );
    y = addModernTable(
      doc,
      y,
      ["Stock (repuestos)", "Confianza (%)"],
      options.chartTableData.map((r) => [String(r.stock), r.confidence.toFixed(2)])
    );
  }
  
  addPageNumbers(doc);
  doc.save(filename);
}

export interface CEPPdfOptions {
  withCharts?: boolean;
  chartData?: { cantidad: number; costoOrden: number; costoAlmacenamiento: number; costoTotal: number }[];
}

export function exportCEPToPdf(
  results: {
    eoq: number;
    ordersPerYear: number;
    daysBetweenOrders: number;
    totalOrderingCost: number;
    totalHoldingCost: number;
    totalCost: number;
    purchaseCostEOQ?: number;
    serviceLevel?: number;
  },
  filename = "OPTIM-Cantidad-Economica-Pedido.pdf",
  options: CEPPdfOptions = {}
): void {
  const doc = new jsPDF();
  let y = addModernHeader(doc, "Cantidad Económica de Pedido", "Optimización de costos");
  
  y = addPageTitle(
    doc,
    y,
    "Cantidad Económica de Pedido (CEP)",
    "Optimización del tamaño de lote para minimizar costos totales"
  );
  
  const resultRows: { label: string; value: string; highlight?: boolean }[] = [
    { label: "Cantidad Económica de Pedido (CEP)", value: `${results.eoq} unidades`, highlight: true },
    { label: "Tiempo entre pedidos", value: `${Math.round(results.daysBetweenOrders)} días` },
    { label: "Número de pedidos al año", value: String(results.ordersPerYear) },
  ];
  if (results.serviceLevel != null) resultRows.push({ label: "Nivel de servicio", value: `${results.serviceLevel}%` });
  y = addModernSection(doc, y, "Resultados de Optimización", resultRows);
  
  const costRows: { label: string; value: string; highlight?: boolean }[] = [
    { label: "Costo de mantener en inventario (CEP)", value: `$ ${results.totalHoldingCost.toLocaleString("es-AR", { minimumFractionDigits: 2 })}` },
    { label: "Costo de compra (CEP)", value: results.purchaseCostEOQ != null ? `$ ${results.purchaseCostEOQ.toLocaleString("es-AR", { minimumFractionDigits: 2 })}` : "—" },
    { label: "Costo total anual (CEP)", value: `$ ${results.totalCost.toLocaleString("es-AR", { minimumFractionDigits: 2 })}`, highlight: true },
  ];
  y = addModernSection(doc, y, "Análisis de Costos", costRows);
  
  if (options.withCharts && options.chartData && options.chartData.length > 0) {
    doc.addPage();
    y = MARGIN + 10;
    const lineData = options.chartData.map((r) => ({ x: r.cantidad, y: r.costoTotal }));
    y = drawModernLineChart(
      doc,
      y,
      "Costo total vs Cantidad de pedido",
      lineData,
      "Costo total ($)",
      {
        xDecimals: 0,
        yDecimals: 2,
        lineColor: [...CEP_AMBER],
        verticalRefs: [
          {
            x: results.eoq,
            color: [...CEP_AMBER],
            dashed: true,
            label: `CEP óptimo = ${results.eoq.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} unid.`,
          },
        ],
      }
    );
    y = addModernTable(
      doc,
      y,
      ["Cantidad (unid.)", "Costo total ($)"],
      options.chartData.map((r) => [
        String(r.cantidad),
        r.costoTotal.toLocaleString("es-AR", { minimumFractionDigits: 2 }),
      ])
    );
  }

  addPageNumbers(doc);
  doc.save(filename);
}

/** Exporta solo el gráfico y tabla del modal Poisson (curva de confianza) */
export function exportPoissonModalChartToPdf(
  tableData: { stock: number; confidence: number }[],
  filename = "OPTIM-Grafico-Poisson.pdf",
  options?: { targetConfidence?: number }
): void {
  if (!tableData?.length) return;
  const targetConfidence = options?.targetConfidence ?? 95;
  const doc = new jsPDF();
  let y = addModernHeader(doc, "Baja Rotación (Poisson)", "Gráfico del análisis");
  y += 6;
  const lineData = tableData.map((r) => ({ x: r.stock, y: r.confidence }));
  y = drawModernLineChart(doc, y, "Curva de Nivel de Confianza", lineData, "Confianza (%)", {
    xDecimals: 0,
    yDecimals: 2,
    lineColor: [...LINE_BLUE],
    legendItems: [{ label: `Objetivo ${targetConfidence}%`, color: [...OBJETIVO_ROJO], dashed: true }],
    horizontalRef: { y: targetConfidence, color: [...OBJETIVO_ROJO], dashed: true },
  });
  y = addModernTable(
    doc,
    y,
    ["Stock (repuestos)", "Confianza (%)"],
    tableData.map((r) => [String(r.stock), r.confidence.toFixed(2)])
  );
  addPageNumbers(doc);
  doc.save(filename);
}

/** Exporta solo el gráfico y tabla del modal CEP (curva de costos) */
export function exportCEPModalChartToPdf(
  chartData: { cantidad: number; costoOrden: number; costoAlmacenamiento: number; costoTotal: number }[],
  filename = "OPTIM-Grafico-CEP.pdf",
  options?: { eoq?: number }
): void {
  if (!chartData?.length) return;
  const eoq = options?.eoq;
  const doc = new jsPDF();
  let y = addModernHeader(doc, "Cantidad Económica de Pedido", "Gráfico del análisis");
  y += 6;
  const lineData = chartData.map((r) => ({ x: r.cantidad, y: r.costoTotal }));
  y = drawModernLineChart(doc, y, "Curva de Costos Totales", lineData, "Costo total ($)", {
    xDecimals: 0,
    yDecimals: 2,
    lineColor: [...CEP_AMBER],
    verticalRefs:
      eoq != null
        ? [{ x: eoq, color: [...CEP_AMBER], dashed: true, label: `CEP óptimo = ${Number(eoq).toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} unid.` }]
        : undefined,
  });
  y = addModernTable(
    doc,
    y,
    ["Cantidad (unid.)", "Costo orden ($)", "Costo almac. ($)", "Costo total ($)"],
    chartData.map((r) => [
      String(r.cantidad),
      r.costoOrden.toFixed(2),
      r.costoAlmacenamiento.toFixed(2),
      r.costoTotal.toFixed(2),
    ])
  );
  addPageNumbers(doc);
  doc.save(filename);
}

/** Tipos de datos de gráficos del modal de comparación */
export type CompareChartData = {
  demandChartData: Record<string, string | number>[];
  poissonChartData: Record<string, string | number>[];
  cepChartData: Record<string, string | number>[];
  ppConfidenceData: Record<string, string | number>[];
  nsConfidenceData: Record<string, string | number>[];
  nsLeadTimeData: Record<string, string | number>[];
};

function getShortName(name: string, index: number): string {
  return name.length > 12 ? `P${index + 1}` : name;
}

/** Exporta la comparación actual (gráfico/tabla) a PDF */
export function exportCompareToPdf(
  projects: { id: number; name: string; type: string; payload: Record<string, unknown> }[],
  type: "pdp" | "poisson" | "cep",
  effectiveChartId: string,
  data: CompareChartData,
  filename?: string
): void {
  const doc = new jsPDF();
  const title = "Comparación: " + projects.map((p, i) => getShortName(p.name, i)).join(" vs ");
  let y = addModernHeader(doc, "Comparación de proyectos", title);
  y += 6;
  doc.setFontSize(FONT_SIZE_HEADING);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(DARK_PRIMARY[0], DARK_PRIMARY[1], DARK_PRIMARY[2]);
  doc.text("Datos del gráfico: " + effectiveChartId, MARGIN, y);
  y += 10;

  const headersFirstCol =
    effectiveChartId === "demand" || effectiveChartId === "trend"
      ? "Mes"
      : effectiveChartId === "pp-confidence" || effectiveChartId === "ns-confidence"
        ? "Conf. (%)"
        : effectiveChartId === "ns-leadtime"
          ? "Días"
          : effectiveChartId === "cep-costs" || type === "cep"
            ? "Cant."
            : "Stock";
  const headers = [headersFirstCol, ...projects.map((p, i) => getShortName(p.name, i))];

  if ((type === "pdp" && (effectiveChartId === "demand" || effectiveChartId === "trend")) && data.demandChartData.length > 0) {
    const rows = data.demandChartData.map((r) => [String(r.month), ...projects.map((_, idx) => String(r[`demanda_${idx}`] ?? ""))]);
    y = addCompareTable(doc, y, headers, rows);
  } else if (type === "pdp" && effectiveChartId === "pp-confidence" && data.ppConfidenceData.length > 0) {
    const rows = data.ppConfidenceData.map((r) => [String(Number(r.confidence).toFixed(0)) + "%", ...projects.map((_, idx) => Number(r[`pp_${idx}`]).toFixed(2))]);
    y = addCompareTable(doc, y, headers, rows);
  } else if (type === "pdp" && effectiveChartId === "ns-confidence" && data.nsConfidenceData.length > 0) {
    const rows = data.nsConfidenceData.map((r) => [String(Number(r.confidence).toFixed(0)) + "%", ...projects.map((_, idx) => Number(r[`ns_${idx}`]).toFixed(2) + "%")]);
    y = addCompareTable(doc, y, headers, rows);
  } else if (type === "pdp" && effectiveChartId === "ns-leadtime" && data.nsLeadTimeData.length > 0) {
    const rows = data.nsLeadTimeData.map((r) => [String(Number(r.days).toFixed(0)), ...projects.map((_, idx) => Number(r[`ns_${idx}`]).toFixed(2) + "%")]);
    y = addCompareTable(doc, y, headers, rows);
  } else if ((type === "cep" || effectiveChartId === "cep-costs") && data.cepChartData.length > 0) {
    const rows = data.cepChartData.slice(0, 25).map((r) => [String(r.cantidad), ...projects.map((_, idx) => "$" + Number(r[`costo_${idx}`]).toFixed(2))]);
    y = addCompareTable(doc, y, headers, rows);
  } else if (type === "poisson" && data.poissonChartData.length > 0) {
    const rows = data.poissonChartData.slice(0, 25).map((r) => [String(r.stock), ...projects.map((_, idx) => Number(r[`conf_${idx}`]).toFixed(2))]);
    y = addCompareTable(doc, y, headers, rows);
  }

  addPageNumbers(doc);
  doc.save(filename ?? "OPTIM-Comparacion.pdf");
}