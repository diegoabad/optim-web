// Cálculos alineados con OPTIM (optim) - mismas fórmulas y criterios

/** Consecuencia PDP: valores numéricos como en optim (1, 2, 4) */
export type ConsequencePDP = "baja" | "media" | "alta";
/** Consecuencia Poisson: valores numéricos como en optim (1, 3, 5) */
export type ConsequencePoisson = "baja" | "media" | "alta";

/** Mapeo consecuencia PDP → confianza (optim: 1→80%, 2→95%, 4→99.9%). Exportado para CEP. */
export const CONFIANZA_PDP: Record<ConsequencePDP, number> = {
  baja: 80,
  media: 95,
  alta: 99.9,
};

/** Mapeo consecuencia Poisson → confianza deseada (optim: 1→80%, 3→90%, 5→99%) */
const CONFIANZA_POISSON: Record<ConsequencePoisson, number> = {
  baja: 80,
  media: 90,
  alta: 99,
};

/**
 * Criticidad PDP (ndap): como en optim, según indisponibilidad (1,2,4) y tiempo de entrega.
 * Devuelve 1, 2 o 4 (factor de stock de seguridad).
 */
function criticidadPDP(
  indisponibilidad: 1 | 2 | 4,
  tiempoEntregaDias: number
): 1 | 2 | 4 {
  if (tiempoEntregaDias <= 0 || indisponibilidad === 0) return 1;
  if (tiempoEntregaDias > 0 && tiempoEntregaDias < 10) {
    if (indisponibilidad === 1 || indisponibilidad === 2) return 1;
    return 2; // 4 → 2
  }
  if (tiempoEntregaDias >= 10 && tiempoEntregaDias <= 30) {
    if (indisponibilidad === 1) return 1;
    if (indisponibilidad === 2) return 2;
    return 4;
  }
  // tiempo > 30
  if (indisponibilidad === 1) return 2;
  return 4; // 2 o 4
}

/**
 * Punto de Pedido (PDP) - Misma lógica que optim/vistas/pdp.php
 * - Tiempos de entrega: solo días (promedio simple de 1 a 3 pedidos).
 * - Cantidad comprada por pedido (cp) usada para nivel de servicio.
 */
export function calculatePDP(
  monthlyDemand: number[],
  deliveryTimesDays: number[],
  consequence: ConsequencePDP,
  orderQuantityPerOrder: number
): {
  reorderPoint: number;
  serviceLevel: number;
  confidenceLevel: number;
  annualDemand: number;
  averageDailyDemand: number;
  averageLeadTime: number;
  mad: number;
  safetyStock: number;
  criticality: "alta" | "media" | "baja";
  ndap: 1 | 2 | 4;
  /** Para gráficos: PP en función del nivel de confianza */
  chartPPByConfidence: { confidence: number; reorderPoint: number; label?: string }[];
  /** Para gráficos: NS en función del nivel de confianza */
  chartNSByConfidence: { confidence: number; serviceLevel: number; label?: string }[];
  /** Para gráficos: NS en función del tiempo de entrega (días) */
  chartNSByLeadTime: { days: number; serviceLevel: number }[];
} {
  const annualDemand = monthlyDemand.reduce((sum, d) => sum + d, 0);
  const tpum = annualDemand / 12; // promedio mensual
  const validTimes = deliveryTimesDays.filter((t) => t > 0);
  const numPedidos = Math.max(1, validTimes.length);
  const averageLeadTime =
    validTimes.length > 0
      ? validTimes.reduce((a, b) => a + b, 0) / numPedidos
      : 0;

  // Indisponibilidad numérica como en optim: baja=1, media=2, alta=4
  const indisponibilidad: 1 | 2 | 4 =
    consequence === "alta" ? 4 : consequence === "media" ? 2 : 1;
  const confianza = CONFIANZA_PDP[consequence];
  const ndap = criticidadPDP(indisponibilidad, averageLeadTime);

  // MAD (dap) = (1/12) * sum(|mes[i] - tpum|)
  const mad =
    monthlyDemand.reduce((sum, d) => sum + Math.abs(d - tpum), 0) / 12;

  const stockMinimo = averageLeadTime * (annualDemand / 365);
  const stockSeguridad = (stockMinimo * ndap * mad) / tpum;
  const reorderPoint = stockMinimo + stockSeguridad;
  const averageDailyDemand = annualDemand / 365;

  // Nivel de servicio: 100 - ((100-confianza)*tiempoentrega*demandanual)/(cp*365)
  const serviceLevel =
    orderQuantityPerOrder > 0
      ? 100 -
        ((100 - confianza) * averageLeadTime * annualDemand) /
          (orderQuantityPerOrder * 365)
      : 0;

  // Gráfico: Puntos de pedido en función del nivel de confianza (como optim gchart4)
  const confianzas2 = [50, 80, 95, 99, 99.9, 99.99];
  const chartPPByConfidence = confianzas2.map((c) => {
    let criticidad2 = 0;
    let label: string | undefined;
    switch (c) {
      case 50:
        break;
      case 80:
        criticidad2 = 1;
        label = "Baja Criticidad";
        break;
      case 95:
        criticidad2 = 2;
        label = "Media Criticidad";
        break;
      case 99:
        criticidad2 = 3;
        break;
      case 99.9:
        criticidad2 = 4;
        label = "Alta Criticidad";
        break;
      case 99.99:
        criticidad2 = 5;
        break;
    }
    const sm = averageLeadTime * (annualDemand / 365);
    const pp = (sm * criticidad2 * mad) / tpum + sm;
    return { confidence: c, reorderPoint: Math.round(pp * 1000) / 1000, label };
  });

  // Gráfico: Nivel de servicio en función del nivel de confianza (como optim gchart3)
  const confianzas3 = [80, 95, 99, 99.9];
  const chartNSByConfidence = confianzas3.map((c) => {
    const ns =
      orderQuantityPerOrder > 0
        ? 100 -
          ((100 - c) * averageLeadTime * annualDemand) /
            (orderQuantityPerOrder * 365)
        : 0;
    let label: string | undefined;
    if (c === 80) label = "Baja Criticidad";
    else if (c === 95) label = "Media Criticidad";
    else if (c === 99.9) label = "Alta Criticidad";
    return { confidence: c, serviceLevel: ns, label };
  });

  // Gráfico: Nivel de servicio en función del tiempo de entrega (como optim gchartpdp)
  const limite = Math.ceil(averageLeadTime / 10 + 1) * 10;
  const chartNSByLeadTime: { days: number; serviceLevel: number }[] = [];
  for (let i = 1; i <= limite; i++) {
    const ns =
      orderQuantityPerOrder > 0
        ? 100 -
          ((100 - confianza) * i * annualDemand) /
            (orderQuantityPerOrder * 365)
        : 0;
    chartNSByLeadTime.push({ days: i, serviceLevel: ns });
  }

  const criticalityLabel: "alta" | "media" | "baja" =
    ndap === 4 ? "alta" : ndap === 2 ? "media" : "baja";

  return {
    reorderPoint: Math.round(reorderPoint * 100) / 100,
    serviceLevel: Math.round(serviceLevel * 100) / 100,
    confidenceLevel: confianza,
    annualDemand,
    averageDailyDemand: Math.round(averageDailyDemand * 100) / 100,
    averageLeadTime: Math.round(averageLeadTime),
    mad: Math.round(mad * 100) / 100,
    safetyStock: Math.round(stockSeguridad * 100) / 100,
    criticality: criticalityLabel,
    ndap,
    chartPPByConfidence,
    chartNSByConfidence,
    chartNSByLeadTime,
  };
}

/**
 * Poisson CDF: P(X ≤ k) = 1 - GammaCDF(λ, k+1).
 * Equivalente a optim: poisson(Z, Lam) = 1 - Gammacdf(Lam, Z+1).
 * GammaCDF(λ, k+1) = P(shape=k+1, scale=1) lower tail at λ = regularizedGammaP(k+1, λ).
 */
function poissonCDF(k: number, lambda: number): number {
  if (lambda <= 0) return 0;
  if (k < 0) return 0;
  const x = Math.floor(k);
  const p = regularizedGammaP(x + 1, lambda);
  return Math.round((1 - p) * 100000) / 100000;
}

/** Lower regularized incomplete gamma P(a,x) = γ(a,x)/Γ(a). Como optim: Gser para x<a+1, 1-Gcf para x>=a+1. */
function regularizedGammaP(a: number, x: number): number {
  if (x <= 0 || a <= 0) return 0;
  if (x < a + 1) return gser(x, a);
  return 1 - gcf(x, a);
}

/** Gser(X,A) - Good for X<A+1. Devuelve P(A,X). */
function gser(x: number, a: number): number {
  let t9 = 1 / a;
  let g = t9;
  let i = 1;
  while (t9 > g * 1e-5) {
    t9 = (t9 * x) / (a + i);
    g += t9;
    i += 1;
  }
  return g * Math.exp(a * Math.log(x) - x - logGamma(a));
}

/** Gcf(X,A) - Good for X>A+1. Devuelve 1-P(A,X) (cola superior). */
function gcf(x: number, a: number): number {
  let a0 = 0,
    b0 = 1,
    a1 = 1,
    b1 = x,
    aold = 0,
    n = 0;
  while (Math.abs((a1 - aold) / a1) > 1e-10) {
    aold = a1;
    n += 1;
    a0 = a1 + (n - a) * a0;
    b0 = b1 + (n - a) * b0;
    a1 = x * a0 + n * a1;
    b1 = x * b0 + n * b1;
    a0 /= b1;
    b0 /= b1;
    a1 /= b1;
    b1 = 1;
  }
  const prob = Math.exp(a * Math.log(x) - x - logGamma(a)) * a1;
  return Math.min(1, Math.max(0, prob));
}

function logGamma(z: number): number {
  const s =
    1 +
    76.18009173 / z -
    86.50532033 / (z + 1) +
    24.01409822 / (z + 2) -
    1.231739516 / (z + 3) +
    0.00120858003 / (z + 4) -
    0.00000536382 / (z + 5);
  return (z - 0.5) * Math.log(z + 4.5) - (z + 4.5) + Math.log(s * 2.50662827465);
}

/**
 * Criticidad Poisson: como en optim (1, 3, 5) según indisponibilidad y tiempo.
 */
function criticidadPoisson(
  indisponibilidad: 1 | 3 | 5,
  tiempoDias: number
): 1 | 3 | 5 {
  if (tiempoDias <= 0 || indisponibilidad === 0) return 1;
  if (tiempoDias > 0 && tiempoDias < 10) {
    if (indisponibilidad === 1 || indisponibilidad === 3) return 1;
    return 3; // 5 → 3
  }
  if (tiempoDias >= 10 && tiempoDias <= 30) {
    if (indisponibilidad === 1) return 1;
    if (indisponibilidad === 3) return 3;
    return 5;
  }
  if (indisponibilidad === 1) return 3;
  return 5;
}

/**
 * Cálculo Poisson para baja rotación - Misma lógica que optim/vistas/poisson.php
 * lambda = partesOperando * (tiempoEntrega * 24 / mttf); confianza 80/90/99.
 */
export function calculatePoisson(
  partsOperating: number,
  mttf: number,
  leadTimeDays: number,
  consequence: ConsequencePoisson
): {
  stockMin: number;
  stockMax: number;
  targetConfidence: number;
  actualConfidence: number;
  lambda: number;
  table: { stock: number; confidence: number }[];
  criticality: "alta" | "media" | "baja";
} {
  // lambda = partes * (leadTimeDays*24 / mttf) como en optim
  const lambda = partsOperating * ((leadTimeDays * 24) / mttf);
  const targetConfidence = CONFIANZA_POISSON[consequence];
  const indisponibilidad: 1 | 3 | 5 =
    consequence === "alta" ? 5 : consequence === "media" ? 3 : 1;
  criticidadPoisson(indisponibilidad, leadTimeDays); // no usado en resultado pero coherente

  const table: { stock: number; confidence: number }[] = [];
  let stockMin = 0; // mínimo k >= 1 que alcanza la confianza (no se representa 0 piezas en el gráfico)
  let actualConfidence = 0;

  // Eje: desde 1 pieza (no 0). Encontrar mínimo k tal que P(X ≤ k) >= targetConfidence/100
  const ejex = 50;
  for (let k = 1; k <= ejex; k++) {
    const cdf = poissonCDF(k, lambda);
    const confidencePercent = Math.round(cdf * 10000) / 100;
    table.push({ stock: k, confidence: confidencePercent });
    if (confidencePercent >= targetConfidence && stockMin === 0) {
      stockMin = k;
      actualConfidence = confidencePercent;
    }
    if (confidencePercent >= 99.99) break;
  }

  // Stock máximo recomendado = stockMin + 1 (como optim: recomendado = repuestosnecesarios+1)
  const stockMax = stockMin + 1;

  return {
    stockMin,
    stockMax,
    targetConfidence,
    actualConfidence,
    lambda: Math.round(lambda * 1000) / 1000,
    table,
    criticality: consequence,
  };
}

/**
 * Cantidad Económica de Pedido (CEP) - Fórmula de Wilson
 * unitCost opcional: si se pasa, se calcula costo de compra de la CEP.
 * confidenceLevel y averageLeadTimeDays opcionales: si se pasan (desde PDP), se calcula
 * el nivel de servicio con la misma fórmula que PDP: 100 - ((100-confianza)*leadTime*demanda)/(eoq*365).
 */
export function calculateCEP(
  annualDemand: number,
  orderCost: number,
  holdingCostPerUnit: number,
  unitCost?: number,
  confidenceLevel?: number,
  averageLeadTimeDays?: number
): {
  eoq: number;
  ordersPerYear: number;
  daysBetweenOrders: number;
  totalOrderingCost: number;
  totalHoldingCost: number;
  totalCost: number;
  /** Costo de comprar la cantidad económica de pedido (eoq * unitCost) */
  purchaseCostEOQ: number;
  /** Nivel de servicio: calculado con fórmula PDP si se pasan confianza y lead time; si no, 100 % teórico */
  serviceLevel: number;
} {
  const eoq = Math.sqrt((2 * annualDemand * orderCost) / holdingCostPerUnit);
  const eoq2Dec = Math.round(eoq * 100) / 100; // cantidad económica con 2 decimales
  const ordersPerYear = annualDemand / eoq2Dec;
  const daysBetweenOrders = 365 / ordersPerYear;
  // Teoría CEP: en la cantidad económica, costo de ordenar = costo de mantener (usamos EOQ exacto).
  const totalOrderingCost = (annualDemand / eoq) * orderCost;
  const totalHoldingCost = (eoq / 2) * holdingCostPerUnit;
  const sumCosts = totalOrderingCost + totalHoldingCost;
  const purchaseCostEOQ = unitCost != null && unitCost > 0 ? eoq2Dec * unitCost : 0;

  // Misma fórmula que PDP: nivel de servicio = 100 - ((100-confianza)*tiempoentrega*demanda)/(cp*365)
  // Aquí cp = eoq (cantidad por pedido en CEP). Si no hay datos PDP, 100 % teórico.
  let serviceLevel: number;
  if (
    confidenceLevel != null &&
    confidenceLevel > 0 &&
    averageLeadTimeDays != null &&
    averageLeadTimeDays > 0 &&
    eoq2Dec > 0
  ) {
    serviceLevel =
      100 -
      ((100 - confidenceLevel) * averageLeadTimeDays * annualDemand) /
        (eoq2Dec * 365);
    serviceLevel = Math.round(serviceLevel * 100) / 100; // 2 decimales, sin redondear a 100
  } else {
    serviceLevel = 100;
  }

  return {
    eoq: eoq2Dec,
    ordersPerYear: Math.round(ordersPerYear * 100) / 100,
    daysBetweenOrders: Math.round(daysBetweenOrders * 100) / 100,
    totalOrderingCost: Math.round(totalOrderingCost * 100) / 100,
    totalHoldingCost: Math.round(totalHoldingCost * 100) / 100,
    totalCost: Math.round(sumCosts * 100) / 100,
    purchaseCostEOQ: Math.round(purchaseCostEOQ * 100) / 100,
    serviceLevel,
  };
}

export function generateDemandChartData(monthlyDemand: number[]) {
  const months = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
  ];
  return months.map((month, i) => ({
    month,
    demanda: monthlyDemand[i] ?? 0,
  }));
}

export function generateCEPChartData(
  annualDemand: number,
  orderCost: number,
  holdingCostPerUnit: number,
  eoq: number
) {
  const data: { cantidad: number; costoOrden: number; costoAlmacenamiento: number; costoTotal: number }[] = [];
  const minQ = Math.max(1, Math.floor(eoq * 0.2));
  const maxQ = Math.ceil(eoq * 2); // rango hasta 2× la CEP (ej. CEP 7 → 1 a 14)
  const step = Math.max(1, Math.floor((maxQ - minQ) / 30));
  for (let q = minQ; q <= maxQ; q += step) {
    const orderingCost = (annualDemand / q) * orderCost;
    const holdingCost = (q / 2) * holdingCostPerUnit;
    data.push({
      cantidad: q,
      costoOrden: Math.round(orderingCost * 100) / 100,
      costoAlmacenamiento: Math.round(holdingCost * 100) / 100,
      costoTotal: Math.round(orderingCost * 100) / 100 + Math.round(holdingCost * 100) / 100,
    });
  }
  // Incluir el punto exacto de la CEP; en la CEP ambos costos son iguales (teoría). Si uno da ,88 y otro ,90, usamos el del medio: ,89
  const orderingAtEOQ = (annualDemand / eoq) * orderCost;
  const holdingAtEOQ = (eoq / 2) * holdingCostPerUnit;
  const costAtEOQRounded = Math.round(((orderingAtEOQ + holdingAtEOQ) / 2) * 100) / 100;
  data.push({
    cantidad: eoq,
    costoOrden: costAtEOQRounded,
    costoAlmacenamiento: costAtEOQRounded,
    costoTotal: Math.round((orderingAtEOQ + holdingAtEOQ) * 100) / 100,
  });
  data.sort((a, b) => a.cantidad - b.cantidad);
  return data;
}
