import { useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BarChart3, FileText, Zap, Calculator } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { generateCEPChartData } from "@/lib/calculations";

export interface ProjectForView {
  id: number;
  name: string;
  type: "pdp" | "poisson" | "cep";
  payload: Record<string, unknown>;
}

const COMPARE_COLORS = ["#0284c7", "#f59e0b", "#22c55e"];
const monthsShort = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const monthsFull = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

function getShortName(name: string, index: number) {
  return name.length > 12 ? `P${index + 1}` : name;
}

export function CompareProjectsModal({
  projects,
  open,
  onOpenChange,
}: {
  projects: ProjectForView[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [selectedChartId, setSelectedChartId] = useState<string>("");
  const [showTableInModal, setShowTableInModal] = useState(false);

  const type = projects[0]?.type ?? "pdp";
  const n = projects.length;

  const chartOptions = useMemo(() => {
    if (type === "pdp") {
      const opts: { id: string; label: string }[] = [];
      opts.push({ id: "demand", label: "Demanda mensual" });
      opts.push({ id: "trend", label: "Tendencia" });
      const firstResults = projects[0]?.payload?.results as Record<string, unknown> | undefined;
      if ((firstResults?.chartPPByConfidence as unknown[] | undefined)?.length) opts.push({ id: "pp-confidence", label: "P. pedido vs Confianza" });
      if ((firstResults?.chartNSByConfidence as unknown[] | undefined)?.length) opts.push({ id: "ns-confidence", label: "N. servicio vs Confianza" });
      if ((firstResults?.chartNSByLeadTime as unknown[] | undefined)?.length) opts.push({ id: "ns-leadtime", label: "N. servicio vs T. entrega" });
      const hasCep = projects.some((p) => (p.payload?.cep as Record<string, unknown> | undefined)?.results);
      if (hasCep) opts.push({ id: "cep-costs", label: "CEP: Curva de costos" });
      return opts;
    }
    if (type === "poisson") return [{ id: "curve", label: "Curva de confianza" }];
    if (type === "cep") return [{ id: "costs", label: "Curva de costos totales" }];
    return [];
  }, [type, projects]);

  const effectiveChartId = chartOptions.length > 0 && (!selectedChartId || !chartOptions.some((o) => o.id === selectedChartId))
    ? chartOptions[0].id
    : selectedChartId;

  const demandChartData = useMemo(() => {
    if (type !== "pdp" || n === 0) return [];
    const monthly = (projects[0].payload.monthlyDemand as number[] | undefined);
    if (!monthly || monthly.length !== 12) return [];
    const months = monthsFull;
    const rows = months.map((month, i) => {
      const row: Record<string, string | number> = { month };
      projects.forEach((p, idx) => {
        const md = (p.payload.monthlyDemand as number[] | undefined) ?? [];
        row[`demanda_${idx}`] = md[i] ?? 0;
      });
      return row;
    });
    return rows;
  }, [type, projects, n]);

  const poissonChartData = useMemo(() => {
    if (type !== "poisson" || n === 0) return [];
    const allStocks = new Set<number>();
    projects.forEach((p) => {
      const table = (p.payload?.results as Record<string, unknown> | undefined)?.table as { stock: number; confidence: number }[] | undefined;
      table?.forEach((r) => allStocks.add(r.stock));
    });
    const stocks = Array.from(allStocks).sort((a, b) => a - b);
    return stocks.map((stock) => {
      const row: Record<string, string | number> = { stock };
      projects.forEach((p, idx) => {
        const table = (p.payload?.results as Record<string, unknown> | undefined)?.table as { stock: number; confidence: number }[] | undefined;
        const point = table?.find((r) => r.stock === stock);
        const prev = table?.filter((r) => r.stock < stock).pop();
        const next = table?.filter((r) => r.stock > stock)[0];
        let confidence: number | null = point?.confidence ?? null;
        if (confidence == null && prev != null && next != null)
          confidence = prev.confidence + (next.confidence - prev.confidence) * (stock - prev.stock) / (next.stock - prev.stock);
        else if (confidence == null && prev != null) confidence = prev.confidence;
        else if (confidence == null && next != null) confidence = next.confidence;
        row[`conf_${idx}`] = confidence ?? 0;
      });
      return row;
    });
  }, [type, projects, n]);

  const cepChartData = useMemo(() => {
    if ((type !== "cep" && type !== "pdp") || n === 0) return [];
    const isPdpCep = type === "pdp" && effectiveChartId === "cep-costs";
    const quantities = new Set<number>();
    projects.forEach((p) => {
      const pl = p.payload;
      let ad: number, oc: number, hc: number, eoq: number;
      const getHc = (cep: Record<string, unknown>) => {
        const u = cep.unitCost as number | undefined;
        const pct = cep.holdingCostPercent as number | undefined;
        if (u != null && pct != null && u > 0 && pct >= 0) return (u * pct) / 100;
        return Number(cep.holdingCostPerUnit ?? 0);
      };
      if (isPdpCep) {
        const cep = pl.cep as Record<string, unknown> | undefined;
        const res = cep?.results as Record<string, unknown> | undefined;
        if (!res?.eoq || cep?.annualDemand == null || cep?.orderCost == null) return;
        ad = Number(cep.annualDemand);
        oc = Number(cep.orderCost);
        hc = getHc(cep);
        if (hc <= 0) return;
        eoq = Number(res.eoq);
      } else {
        if (pl.annualDemand == null || pl.orderCost == null || !(pl.results as Record<string, unknown>)?.eoq) return;
        ad = Number(pl.annualDemand);
        oc = Number(pl.orderCost);
        hc = getHc(pl as Record<string, unknown>);
        if (hc <= 0) return;
        eoq = Number((pl.results as Record<string, unknown>).eoq);
      }
      const data = generateCEPChartData(ad, oc, hc, eoq);
      data.forEach((d) => quantities.add(d.cantidad));
    });
    const qtyArr = Array.from(quantities).sort((a, b) => a - b);
    const getHc = (cep: Record<string, unknown>) => {
      const u = cep.unitCost as number | undefined;
      const pct = cep.holdingCostPercent as number | undefined;
      if (u != null && pct != null && u > 0 && pct >= 0) return (u * pct) / 100;
      return Number(cep.holdingCostPerUnit ?? 0);
    };
    const getCostAt = (p: ProjectForView, q: number, idx: number) => {
      const pl = p.payload;
      let ad: number, oc: number, hc: number;
      if (isPdpCep) {
        const cep = pl.cep as Record<string, unknown> | undefined;
        if (!cep?.annualDemand || !cep?.orderCost) return 0;
        ad = Number(cep.annualDemand);
        oc = Number(cep.orderCost);
        hc = getHc(cep);
      } else {
        ad = Number(pl.annualDemand);
        oc = Number(pl.orderCost);
        hc = getHc(pl as Record<string, unknown>);
      }
      if (hc <= 0) return 0;
      const order = (ad / q) * oc;
      const hold = (q / 2) * hc;
      return Math.round((order + hold) * 100) / 100;
    };
    return qtyArr.map((cantidad) => {
      const row: Record<string, string | number> = { cantidad };
      projects.forEach((p, idx) => { row[`costo_${idx}`] = getCostAt(p, cantidad, idx); });
      return row;
    });
  }, [type, projects, n, effectiveChartId]);

  const ppConfidenceData = useMemo(() => {
    if (type !== "pdp" || effectiveChartId !== "pp-confidence" || n === 0) return [];
    const allConf = new Set<number>();
    projects.forEach((p) => {
      const arr = (p.payload?.results as Record<string, unknown> | undefined)?.chartPPByConfidence as { confidence: number; reorderPoint: number }[] | undefined;
      arr?.forEach((r) => allConf.add(r.confidence));
    });
    const confArr = Array.from(allConf).sort((a, b) => a - b);
    return confArr.map((confidence) => {
      const row: Record<string, string | number> = { confidence };
      projects.forEach((p, idx) => {
        const arr = (p.payload?.results as Record<string, unknown> | undefined)?.chartPPByConfidence as { confidence: number; reorderPoint: number }[] | undefined;
        const point = arr?.find((r) => r.confidence === confidence);
        const prev = arr?.filter((r) => r.confidence < confidence).pop();
        const next = arr?.filter((r) => r.confidence > confidence)[0];
        let pp = point?.reorderPoint ?? null;
        if (pp == null && prev != null && next != null)
          pp = prev.reorderPoint + (next.reorderPoint - prev.reorderPoint) * (confidence - prev.confidence) / (next.confidence - prev.confidence);
        else if (pp == null && prev != null) pp = prev.reorderPoint;
        else if (pp == null && next != null) pp = next.reorderPoint;
        row[`pp_${idx}`] = pp ?? 0;
      });
      return row;
    });
  }, [type, projects, n, effectiveChartId]);

  const nsConfidenceData = useMemo(() => {
    if (type !== "pdp" || effectiveChartId !== "ns-confidence" || n === 0) return [];
    const allConf = new Set<number>();
    projects.forEach((p) => {
      const arr = (p.payload?.results as Record<string, unknown> | undefined)?.chartNSByConfidence as { confidence: number; serviceLevel: number }[] | undefined;
      arr?.forEach((r) => allConf.add(r.confidence));
    });
    const confArr = Array.from(allConf).sort((a, b) => a - b);
    return confArr.map((confidence) => {
      const row: Record<string, string | number> = { confidence };
      projects.forEach((p, idx) => {
        const arr = (p.payload?.results as Record<string, unknown> | undefined)?.chartNSByConfidence as { confidence: number; serviceLevel: number }[] | undefined;
        const point = arr?.find((r) => r.confidence === confidence);
        const prev = arr?.filter((r) => r.confidence < confidence).pop();
        const next = arr?.filter((r) => r.confidence > confidence)[0];
        let sl = point?.serviceLevel ?? null;
        if (sl == null && prev != null && next != null)
          sl = prev.serviceLevel + (next.serviceLevel - prev.serviceLevel) * (confidence - prev.confidence) / (next.confidence - prev.confidence);
        else if (sl == null && prev != null) sl = prev.serviceLevel;
        else if (sl == null && next != null) sl = next.serviceLevel;
        row[`ns_${idx}`] = sl ?? 0;
      });
      return row;
    });
  }, [type, projects, n, effectiveChartId]);

  const nsLeadTimeData = useMemo(() => {
    if (type !== "pdp" || effectiveChartId !== "ns-leadtime" || n === 0) return [];
    const allDays = new Set<number>();
    projects.forEach((p) => {
      const arr = (p.payload?.results as Record<string, unknown> | undefined)?.chartNSByLeadTime as { days: number; serviceLevel: number }[] | undefined;
      arr?.forEach((r) => allDays.add(r.days));
    });
    const daysArr = Array.from(allDays).sort((a, b) => a - b);
    return daysArr.map((days) => {
      const row: Record<string, string | number> = { days };
      projects.forEach((p, idx) => {
        const arr = (p.payload?.results as Record<string, unknown> | undefined)?.chartNSByLeadTime as { days: number; serviceLevel: number }[] | undefined;
        const point = arr?.find((r) => r.days === days);
        const prev = arr?.filter((r) => r.days < days).pop();
        const next = arr?.filter((r) => r.days > days)[0];
        let sl = point?.serviceLevel ?? null;
        if (sl == null && prev != null && next != null)
          sl = prev.serviceLevel + (next.serviceLevel - prev.serviceLevel) * (days - prev.days) / (next.days - prev.days);
        else if (sl == null && prev != null) sl = prev.serviceLevel;
        else if (sl == null && next != null) sl = next.serviceLevel;
        row[`ns_${idx}`] = sl ?? 0;
      });
      return row;
    });
  }, [type, projects, n, effectiveChartId]);

  /** Dominio Y con margen: si todos los valores están en un rango estrecho (ej. 60–100), mostramos ese rango */
  const domainWithPadding = (values: number[], padPct = 0.05, clamp?: [number, number]): [number, number] => {
    if (!values.length) return [0, 100];
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;
    const pad = range * padPct;
    let low = min - pad;
    let high = max + pad;
    if (clamp) {
      low = Math.max(clamp[0], low);
      high = Math.min(clamp[1], high);
    }
    return [low, high];
  };

  const demandYDomain = useMemo(() => {
    if (demandChartData.length === 0) return undefined;
    const all = demandChartData.flatMap((r) => projects.map((_, i) => Number(r[`demanda_${i}`]) ?? 0));
    const max = Math.max(...all, 1);
    return [0, Math.ceil(max * 1.05)] as [number, number];
  }, [demandChartData, projects]);

  const ppConfidenceDomains = useMemo(() => {
    if (ppConfidenceData.length === 0) return { x: [0, 100] as [number, number], y: [0, 200] as [number, number] };
    const xVals = ppConfidenceData.map((r) => Number(r.confidence));
    const yVals = ppConfidenceData.flatMap((r) => projects.map((_, i) => Number(r[`pp_${i}`]) ?? 0));
    return {
      x: [Math.min(...xVals), Math.max(...xVals)] as [number, number],
      y: domainWithPadding(yVals, 0.05) as [number, number],
    };
  }, [ppConfidenceData, projects]);

  const nsConfidenceDomains = useMemo(() => {
    if (nsConfidenceData.length === 0) return { x: [0, 100] as [number, number], y: [0, 100] as [number, number] };
    const xVals = nsConfidenceData.map((r) => Number(r.confidence));
    const yVals = nsConfidenceData.flatMap((r) => projects.map((_, i) => Number(r[`ns_${i}`]) ?? 0));
    return {
      x: [Math.min(...xVals), Math.max(...xVals)] as [number, number],
      y: domainWithPadding(yVals, 0.05, [0, 100]) as [number, number],
    };
  }, [nsConfidenceData, projects]);

  const nsLeadTimeDomains = useMemo(() => {
    if (nsLeadTimeData.length === 0) return { x: [0, 30] as [number, number], y: [0, 100] as [number, number] };
    const xVals = nsLeadTimeData.map((r) => Number(r.days));
    const yVals = nsLeadTimeData.flatMap((r) => projects.map((_, i) => Number(r[`ns_${i}`]) ?? 0));
    return {
      x: [Math.min(...xVals), Math.max(...xVals)] as [number, number],
      y: domainWithPadding(yVals, 0.05, [0, 100]) as [number, number],
    };
  }, [nsLeadTimeData, projects]);

  const cepYDomain = useMemo(() => {
    if (cepChartData.length === 0) return undefined;
    const all = cepChartData.flatMap((r) => projects.map((_, i) => Number(r[`costo_${i}`]) ?? 0));
    return domainWithPadding(all, 0.05) as [number, number];
  }, [cepChartData, projects]);

  const poissonYDomain = useMemo(() => {
    if (poissonChartData.length === 0) return [0, 100] as [number, number];
    const all = poissonChartData.flatMap((r) => projects.map((_, i) => Number(r[`conf_${i}`]) ?? 0));
    return domainWithPadding(all, 0.05, [0, 100]) as [number, number];
  }, [poissonChartData, projects]);

  if (projects.length < 2 || projects.length > 3) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!max-w-[1400px] w-[96vw] max-h-[90vh] h-[90vh] flex flex-col rounded-2xl pb-6 overflow-hidden">
        <DialogHeader className="shrink-0">
          <DialogTitle className="flex items-center gap-2 truncate">
            Comparación: {projects.map((p) => p.name).join(" · ")}
          </DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="graficos" className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <TabsList className="grid w-full grid-cols-3 shrink-0">
            <TabsTrigger value="resultados">Resultados</TabsTrigger>
            <TabsTrigger value="datos">Datos</TabsTrigger>
            <TabsTrigger value="graficos">Gráficos</TabsTrigger>
          </TabsList>
          <ScrollArea className="flex-1 min-h-0 mt-4 pb-2 overflow-auto">
            <TabsContent value="resultados" className="mt-0 flex-1 flex flex-col min-h-0 data-[state=active]:flex data-[state=active]:min-h-[60vh]">
              <div className={`grid gap-5 flex-1 min-h-0 ${n === 2 ? "grid-cols-2" : "grid-cols-3"}`} style={{ minHeight: "55vh" }}>
                {projects.map((p, idx) => {
                  const pl = p.payload as Record<string, unknown>;
                  const res = pl.results as Record<string, unknown> | undefined;
                  const color = COMPARE_COLORS[idx];
                  return (
                    <div key={p.id} className="rounded-2xl border-2 p-5 space-y-4 flex flex-col min-h-[52vh] overflow-auto" style={{ borderColor: color }}>
                      <p className="font-semibold text-sm truncate pb-2 border-b border-border" style={{ color }}>{p.name}</p>
                      {type === "pdp" && res && (
                        <>
                          <div className="space-y-3 w-full">
                            <div className="rounded-xl bg-blue-500/15 border border-blue-500/40 p-3 w-full">
                              <p className="text-xs text-muted-foreground mb-0.5">Punto de Pedido</p>
                              <p className="text-xl font-bold font-mono">{Number(res.reorderPoint)} <span className="text-xs">pzas</span></p>
                            </div>
                            <div className="rounded-xl bg-green-500/15 border border-green-500/40 p-3 w-full">
                              <p className="text-xs text-muted-foreground mb-0.5">Nivel de Servicio</p>
                              <p className="text-xl font-bold font-mono">{Number(res.serviceLevel)}%</p>
                            </div>
                          </div>
                          <div className="rounded-xl bg-muted/50 border border-border p-3">
                            <p className="text-xs font-semibold text-muted-foreground mb-2">Detalles del cálculo</p>
                            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
                              <div><span className="text-muted-foreground">Confianza:</span> <span className="font-mono font-semibold">{Number(res.confidenceLevel)}%</span></div>
                              <div><span className="text-muted-foreground">Stock seg.:</span> <span className="font-mono font-semibold">{Number(res.safetyStock)}</span></div>
                              <div><span className="text-muted-foreground">Dem. diaria prom.:</span> <span className="font-mono font-semibold">{Number(res.averageDailyDemand)}</span></div>
                              <div><span className="text-muted-foreground">T. entrega prom.:</span> <span className="font-mono font-semibold">{Number(res.averageLeadTime)} d</span></div>
                              <div><span className="text-muted-foreground">Criticidad:</span> <span className="font-semibold capitalize">{res.criticality != null ? String(res.criticality) : "—"}</span></div>
                            </div>
                          </div>
                          {(pl.cep as Record<string, unknown> | undefined)?.results && (() => {
                            const cepRes = (pl.cep as Record<string, unknown>).results as Record<string, unknown> | undefined;
                            if (!cepRes) return null;
                            return (
                              <div className="pt-3 border-t border-border space-y-2">
                                <p className="text-xs font-semibold text-muted-foreground">CEP (desde CEP)</p>
                                <div className="rounded-xl bg-violet-500/10 border border-violet-500/30 p-3">
                                  <p className="text-xs text-muted-foreground mb-0.5">Cantidad óptima</p>
                                  <p className="text-lg font-bold font-mono">{Number(cepRes.eoq)} unid.</p>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                  <div><span className="text-muted-foreground">Pedidos/año:</span> <span className="font-mono font-semibold">{Number(cepRes.ordersPerYear)}</span></div>
                                  <div><span className="text-muted-foreground">Días entre ped.:</span> <span className="font-mono font-semibold">{Number(cepRes.daysBetweenOrders)}</span></div>
                                  <div><span className="text-muted-foreground">Costo ordenar:</span> <span className="font-mono font-semibold">${Number(cepRes.totalOrderingCost).toLocaleString("es-AR", { minimumFractionDigits: 2 })}</span></div>
                                  <div><span className="text-muted-foreground">Costo almac.:</span> <span className="font-mono font-semibold">${Number(cepRes.totalHoldingCost).toLocaleString("es-AR", { minimumFractionDigits: 2 })}</span></div>
                                  <div className="col-span-2"><span className="text-muted-foreground">Costo total anual:</span> <span className="font-mono font-bold">${Number(cepRes.totalCost).toLocaleString("es-AR", { minimumFractionDigits: 2 })}</span></div>
                                </div>
                              </div>
                            );
                          })()}
                        </>
                      )}
                      {type === "poisson" && res && (
                        <>
                          <div className="grid grid-cols-2 gap-2">
                            <div className="rounded-xl bg-amber-500/15 border border-amber-500/40 p-3">
                              <p className="text-xs text-muted-foreground mb-0.5">Confianza deseada</p>
                              <p className="text-lg font-bold">{Number(res.targetConfidence)}%</p>
                            </div>
                            <div className="rounded-xl bg-muted/60 border border-border p-3">
                              <p className="text-xs text-muted-foreground mb-0.5">Confianza real</p>
                              <p className="text-lg font-bold font-mono">{(res.actualConfidence as number)?.toFixed?.(2) ?? res.actualConfidence}%</p>
                            </div>
                            <div className="rounded-xl bg-blue-500/15 border border-blue-500/40 p-3">
                              <p className="text-xs text-muted-foreground mb-0.5">Stock Mínimo</p>
                              <p className="text-lg font-bold">{Number(res.stockMin)} pzas</p>
                            </div>
                            <div className="rounded-xl bg-green-500/15 border border-green-500/40 p-3">
                              <p className="text-xs text-muted-foreground mb-0.5">Stock Máximo</p>
                              <p className="text-lg font-bold">{Number(res.stockMax)} pzas</p>
                            </div>
                          </div>
                          <div className="rounded-xl bg-muted/50 border border-border p-3 flex flex-wrap justify-between items-center gap-2">
                            <div>
                              <p className="text-xs text-muted-foreground">Lambda (λ)</p>
                              <p className="text-xl font-bold font-mono">{Number(res.lambda)}</p>
                            </div>
                            {res.criticality != null && (
                              <div className="text-right">
                                <p className="text-xs text-muted-foreground">Criticidad</p>
                                <p className="font-semibold capitalize">{String(res.criticality)}</p>
                              </div>
                            )}
                          </div>
                        </>
                      )}
                      {type === "cep" && res && (
                        <>
                          <div className="rounded-xl bg-violet-500/15 border-2 border-violet-500/40 p-4">
                            <p className="text-xs text-muted-foreground mb-0.5">Cantidad Económica (CEP)</p>
                            <p className="text-2xl font-bold font-mono">{Number(res.eoq)} <span className="text-sm text-muted-foreground">unidades</span></p>
                          </div>
                          <div className="rounded-xl bg-muted/50 border border-border p-3">
                            <div className="grid grid-cols-2 gap-2 text-sm mb-2">
                              <div><span className="text-muted-foreground">Pedidos/año:</span> <span className="font-mono font-semibold">{Number(res.ordersPerYear)}</span></div>
                              <div><span className="text-muted-foreground">Días entre pedidos:</span> <span className="font-mono font-semibold">{Number(res.daysBetweenOrders)}</span></div>
                            </div>
                            <p className="text-xs font-semibold text-muted-foreground mb-2">Desglose costos anuales</p>
                            <div className="grid grid-cols-1 gap-1.5 text-sm">
                              <div><span className="text-muted-foreground">Costo ordenar:</span> <span className="font-mono font-semibold">${Number(res.totalOrderingCost).toLocaleString("es-AR", { minimumFractionDigits: 2 })}</span></div>
                              <div><span className="text-muted-foreground">Costo almacenamiento:</span> <span className="font-mono font-semibold">${Number(res.totalHoldingCost).toLocaleString("es-AR", { minimumFractionDigits: 2 })}</span></div>
                              <div className="rounded-lg bg-violet-500/10 border border-violet-500/30 px-2 py-1"><span className="text-muted-foreground">Costo total anual:</span> <span className="font-mono font-bold">${Number(res.totalCost).toLocaleString("es-AR", { minimumFractionDigits: 2 })}</span></div>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </TabsContent>
            <TabsContent value="datos" className="mt-0 flex-1 flex flex-col min-h-0 data-[state=active]:flex">
              <div className={`grid gap-5 flex-1 min-h-0 ${n === 2 ? "grid-cols-2" : "grid-cols-3"}`} style={{ minHeight: "50vh" }}>
                {type === "pdp" && projects.map((p, idx) => {
                  const pl = p.payload as Record<string, unknown>;
                  const color = COMPARE_COLORS[idx];
                  const md = (pl.monthlyDemand as number[] | undefined) ?? [];
                  return (
                    <div key={p.id} className="rounded-2xl border-2 p-4 flex flex-col overflow-auto min-h-0" style={{ borderColor: color }}>
                      <p className="font-semibold text-sm truncate pb-2 border-b border-border mb-3" style={{ color }}>{p.name}</p>
                      <div className="space-y-3">
                        <div>
                          <p className="text-xs text-muted-foreground mb-1.5">Demanda mensual</p>
                          <div className="grid grid-cols-4 gap-1.5">
                            {monthsFull.map((month, i) => (
                              <div key={i} className="rounded-lg bg-muted/60 px-2 py-1.5 text-center">
                                <p className="text-[10px] text-muted-foreground">{month}</p>
                                <p className="text-sm font-mono font-semibold">{md[i] ?? 0}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="grid grid-cols-1 gap-3 text-sm">
                          <div className="flex justify-between items-center rounded-lg bg-muted/50 px-3 py-2.5"><span className="text-muted-foreground">T. entrega (días)</span><span className="font-mono font-semibold">{(pl.deliveryTimesDays as number[] | undefined)?.join(", ") ?? "—"}</span></div>
                          <div className="flex justify-between items-center rounded-lg bg-muted/50 px-3 py-2.5"><span className="text-muted-foreground">Cant. por pedido</span><span className="font-mono font-semibold">{Number(pl.orderQuantityPerOrder) ?? "—"} unid.</span></div>
                          <div className="flex justify-between items-center rounded-lg bg-muted/50 px-3 py-2.5"><span className="text-muted-foreground">Consecuencia</span><span className="font-semibold capitalize">{pl.consequence != null ? String(pl.consequence) : "—"}</span></div>
                        </div>
                        {(pl.cep as Record<string, unknown> | undefined)?.annualDemand != null && (
                          <div className="pt-3 border-t border-border space-y-1.5">
                            <p className="text-xs font-semibold text-muted-foreground">CEP</p>
                            <div className="flex justify-between text-sm"><span className="text-muted-foreground">Demanda anual</span><span className="font-mono font-semibold">{Number((pl.cep as Record<string, unknown>).annualDemand)?.toLocaleString() ?? "—"}</span></div>
                            <div className="flex justify-between text-sm"><span className="text-muted-foreground">Costo pedido</span><span className="font-mono font-semibold">${Number((pl.cep as Record<string, unknown>).orderCost)?.toLocaleString("es-AR", { minimumFractionDigits: 2 }) ?? "—"}</span></div>
                            <div className="flex justify-between text-sm"><span className="text-muted-foreground">Costo almac.</span><span className="font-mono font-semibold">${Number((pl.cep as Record<string, unknown>).holdingCostPerUnit)?.toLocaleString("es-AR", { minimumFractionDigits: 2 }) ?? "—"}</span></div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                {type === "poisson" && projects.map((p, idx) => {
                  const pl = p.payload as Record<string, unknown>;
                  const color = COMPARE_COLORS[idx];
                  return (
                    <div key={p.id} className="rounded-2xl border-2 p-4 flex flex-col overflow-auto min-h-0" style={{ borderColor: color }}>
                      <p className="font-semibold text-sm truncate pb-2 border-b border-border mb-3" style={{ color }}>{p.name}</p>
                      <div className="grid grid-cols-1 gap-3 text-sm">
                        <div className="flex justify-between items-center rounded-lg bg-muted/50 px-3 py-2.5"><span className="text-muted-foreground">Partes operando</span><span className="font-mono font-semibold">{Number(pl.partsOperating) ?? "—"}</span></div>
                        <div className="flex justify-between items-center rounded-lg bg-muted/50 px-3 py-2.5"><span className="text-muted-foreground">MTTF (horas)</span><span className="font-mono font-semibold">{Number(pl.mttf) ?? "—"}</span></div>
                        <div className="flex justify-between items-center rounded-lg bg-muted/50 px-3 py-2.5"><span className="text-muted-foreground">T. entrega (días)</span><span className="font-mono font-semibold">{Number(pl.leadTimeDays) ?? "—"}</span></div>
                        <div className="flex justify-between items-center rounded-lg bg-muted/50 px-3 py-2.5"><span className="text-muted-foreground">Consecuencia</span><span className="font-semibold capitalize">{pl.consequence != null ? String(pl.consequence) : "—"}</span></div>
                      </div>
                    </div>
                  );
                })}
                {type === "cep" && projects.map((p, idx) => {
                  const pl = p.payload as Record<string, unknown>;
                  const color = COMPARE_COLORS[idx];
                  return (
                    <div key={p.id} className="rounded-2xl border-2 p-4 flex flex-col overflow-auto min-h-0" style={{ borderColor: color }}>
                      <p className="font-semibold text-sm truncate pb-2 border-b border-border mb-3" style={{ color }}>{p.name}</p>
                      <div className="grid grid-cols-1 gap-3 text-sm">
                        <div className="flex justify-between items-center rounded-lg bg-muted/50 px-3 py-2.5"><span className="text-muted-foreground">Demanda anual</span><span className="font-mono font-semibold">{Number(pl.annualDemand)?.toLocaleString() ?? "—"} unid.</span></div>
                        <div className="flex justify-between items-center rounded-lg bg-muted/50 px-3 py-2.5"><span className="text-muted-foreground">Costo por pedido</span><span className="font-mono font-semibold">${Number(pl.orderCost)?.toLocaleString("es-AR", { minimumFractionDigits: 2 }) ?? "—"}</span></div>
                        <div className="flex justify-between items-center rounded-lg bg-muted/50 px-3 py-2.5"><span className="text-muted-foreground">Costo almac. ($/u/año)</span><span className="font-mono font-semibold">${Number(pl.holdingCostPerUnit)?.toLocaleString("es-AR", { minimumFractionDigits: 2 }) ?? "—"}</span></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </TabsContent>
            <TabsContent value="graficos" className="mt-0 flex flex-col flex-1 min-h-0 pt-1 data-[state=active]:flex data-[state=active]:min-h-[70vh]">
              <div className="flex flex-col gap-3 pb-4 pt-1 border-b border-border shrink-0">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  {chartOptions.length > 1 ? (
                    <Select value={effectiveChartId} onValueChange={setSelectedChartId}>
                      <SelectTrigger className="w-full max-w-sm rounded-lg border border-input bg-background h-9 text-sm focus:ring-1 focus:ring-ring focus:ring-offset-0">
                        <SelectValue placeholder="Gráfico" />
                      </SelectTrigger>
                      <SelectContent>
                        {chartOptions.map((opt) => (
                          <SelectItem key={opt.id} value={opt.id}>{opt.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <h4 className="text-sm font-medium flex items-center gap-2">
                      {type === "pdp" && <BarChart3 className="h-4 w-4" />}
                      {type === "poisson" && <Zap className="h-4 w-4" />}
                      {type === "cep" && <Calculator className="h-4 w-4" />}
                      {chartOptions[0]?.label}
                    </h4>
                  )}
                  <Button variant={showTableInModal ? "secondary" : "outline"} size="sm" className="rounded-xl shrink-0 ml-auto" onClick={() => setShowTableInModal((v) => !v)}>
                    <FileText className="h-4 w-4 mr-2" /> Ver tabla
                  </Button>
                </div>
              </div>
              <div className="flex gap-4 mt-5 flex-1 min-h-[55vh] overflow-hidden">
                <div className="flex flex-col overflow-hidden rounded-xl border bg-muted/30 p-4 flex-1 min-h-0 min-w-0">
                  {type === "pdp" && effectiveChartId === "demand" && demandChartData.length > 0 && (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={demandChartData} margin={{ top: 10, right: 20, left: 20, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                        <XAxis dataKey="month" stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 12 }} />
                        <YAxis domain={demandYDomain} stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 12 }} tickFormatter={(v) => String(Math.round(Number(v)))} />
                        <Tooltip contentStyle={{ backgroundColor: "#1e293b", color: "#f1f5f9", border: "1px solid #475569", borderRadius: "8px" }} labelFormatter={(l) => `Mes: ${l}`} />
                        <Legend />
                        {projects.map((p, idx) => (
                          <Bar key={p.id} dataKey={`demanda_${idx}`} name={getShortName(p.name, idx)} fill={COMPARE_COLORS[idx]} radius={[4, 4, 0, 0]} />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                  {type === "pdp" && effectiveChartId === "trend" && demandChartData.length > 0 && (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={demandChartData} margin={{ top: 10, right: 20, left: 20, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                        <XAxis dataKey="month" stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 12 }} />
                        <YAxis domain={demandYDomain} stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 12 }} tickFormatter={(v) => String(Math.round(Number(v)))} />
                        <Tooltip contentStyle={{ backgroundColor: "#1e293b", color: "#f1f5f9", border: "1px solid #475569", borderRadius: "8px" }} />
                        <Legend />
                        {projects.map((p, idx) => (
                          <Line key={p.id} type="monotone" dataKey={`demanda_${idx}`} name={getShortName(p.name, idx)} stroke={COMPARE_COLORS[idx]} strokeWidth={2.5} dot={{ r: 3 }} />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                  {type === "pdp" && effectiveChartId === "pp-confidence" && ppConfidenceData.length > 0 && (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={ppConfidenceData} margin={{ top: 10, right: 20, left: 20, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                        <XAxis dataKey="confidence" type="number" domain={ppConfidenceDomains.x} stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 12 }} tickFormatter={(v) => `${v}%`} />
                        <YAxis domain={ppConfidenceDomains.y} stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 12 }} />
                        <Tooltip contentStyle={{ backgroundColor: "#1e293b", color: "#f1f5f9", border: "1px solid #475569", borderRadius: "8px" }} />
                        <Legend />
                        {projects.map((p, idx) => (
                          <Line key={p.id} type="monotone" dataKey={`pp_${idx}`} name={getShortName(p.name, idx)} stroke={COMPARE_COLORS[idx]} strokeWidth={2.5} dot={{ r: 3 }} />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                  {type === "pdp" && effectiveChartId === "ns-confidence" && nsConfidenceData.length > 0 && (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={nsConfidenceData} margin={{ top: 10, right: 20, left: 20, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                        <XAxis dataKey="confidence" type="number" domain={nsConfidenceDomains.x} stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 12 }} tickFormatter={(v) => `${v}%`} />
                        <YAxis domain={nsConfidenceDomains.y} stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 12 }} tickFormatter={(v) => `${v}%`} />
                        <Tooltip contentStyle={{ backgroundColor: "#1e293b", color: "#f1f5f9", border: "1px solid #475569", borderRadius: "8px" }} />
                        <Legend />
                        {projects.map((p, idx) => (
                          <Line key={p.id} type="monotone" dataKey={`ns_${idx}`} name={getShortName(p.name, idx)} stroke={COMPARE_COLORS[idx]} strokeWidth={2.5} dot={{ r: 3 }} />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                  {type === "pdp" && effectiveChartId === "ns-leadtime" && nsLeadTimeData.length > 0 && (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={nsLeadTimeData} margin={{ top: 10, right: 20, left: 20, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                        <XAxis dataKey="days" type="number" domain={nsLeadTimeDomains.x} stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 12 }} />
                        <YAxis domain={nsLeadTimeDomains.y} stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 12 }} tickFormatter={(v) => `${v}%`} />
                        <Tooltip contentStyle={{ backgroundColor: "#1e293b", color: "#f1f5f9", border: "1px solid #475569", borderRadius: "8px" }} />
                        <Legend />
                        {projects.map((p, idx) => (
                          <Line key={p.id} type="monotone" dataKey={`ns_${idx}`} name={getShortName(p.name, idx)} stroke={COMPARE_COLORS[idx]} strokeWidth={2.5} dot={{ r: 3 }} />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                  {type === "pdp" && effectiveChartId === "cep-costs" && cepChartData.length > 0 && (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={cepChartData} margin={{ top: 10, right: 20, left: 20, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                        <XAxis dataKey="cantidad" stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 12 }} />
                        <YAxis domain={cepYDomain} stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 12 }} tickFormatter={(v) => `$${v}`} />
                        <Tooltip contentStyle={{ backgroundColor: "#1e293b", color: "#f1f5f9", border: "1px solid #475569", borderRadius: "8px" }} formatter={(v: number) => [`$${Number(v).toFixed(2)}`, ""]} />
                        <Legend />
                        {projects.map((p, idx) => (
                          <Line key={p.id} type="monotone" dataKey={`costo_${idx}`} name={getShortName(p.name, idx)} stroke={COMPARE_COLORS[idx]} strokeWidth={2.5} dot={false} />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                  {type === "poisson" && poissonChartData.length > 0 && (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={poissonChartData} margin={{ top: 10, right: 20, left: 20, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                        <XAxis dataKey="stock" stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 12 }} />
                        <YAxis domain={poissonYDomain} stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 12 }} tickFormatter={(v) => `${v}%`} />
                        <Tooltip contentStyle={{ backgroundColor: "#1e293b", color: "#f1f5f9", border: "1px solid #475569", borderRadius: "8px" }} formatter={(v: number) => [`${Number(v).toFixed(2)}%`, ""]} />
                        <Legend />
                        {projects.map((p, idx) => (
                          <Line key={p.id} type="monotone" dataKey={`conf_${idx}`} name={getShortName(p.name, idx)} stroke={COMPARE_COLORS[idx]} strokeWidth={2.5} dot={{ r: 3 }} />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                  {type === "cep" && cepChartData.length > 0 && (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={cepChartData} margin={{ top: 10, right: 20, left: 20, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                        <XAxis dataKey="cantidad" stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 12 }} />
                        <YAxis domain={cepYDomain} stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 12 }} tickFormatter={(v) => `$${v}`} />
                        <Tooltip contentStyle={{ backgroundColor: "#1e293b", color: "#f1f5f9", border: "1px solid #475569", borderRadius: "8px" }} formatter={(v: number) => [`$${Number(v).toFixed(2)}`, ""]} />
                        <Legend />
                        {projects.map((p, idx) => (
                          <Line key={p.id} type="monotone" dataKey={`costo_${idx}`} name={getShortName(p.name, idx)} stroke={COMPARE_COLORS[idx]} strokeWidth={2.5} dot={false} />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
                {showTableInModal && (
                  <div className="w-[320px] shrink-0 rounded-xl border bg-muted/30 overflow-hidden flex flex-col">
                    <ScrollArea className="flex-1">
                      {type === "pdp" && (effectiveChartId === "demand" || effectiveChartId === "trend") && demandChartData.length > 0 && (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Mes</TableHead>
                              {projects.map((p, i) => <TableHead key={p.id} className="text-right text-xs" style={{ color: COMPARE_COLORS[i] }}>{getShortName(p.name, i)}</TableHead>)}
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {demandChartData.map((r, i) => (
                              <TableRow key={i}>
                                <TableCell className="py-1.5 text-xs">{r.month}</TableCell>
                                {projects.map((_, idx) => <TableCell key={idx} className="text-right py-1.5 text-xs font-mono">{String(r[`demanda_${idx}`])}</TableCell>)}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                      {type === "pdp" && effectiveChartId === "pp-confidence" && ppConfidenceData.length > 0 && (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="text-xs">Conf. (%)</TableHead>
                              {projects.map((p, i) => <TableHead key={p.id} className="text-right text-xs" style={{ color: COMPARE_COLORS[i] }}>{getShortName(p.name, i)}</TableHead>)}
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {ppConfidenceData.map((r, i) => (
                              <TableRow key={i}>
                                <TableCell className="py-1.5 text-xs font-mono">{Number(r.confidence).toFixed(0)}%</TableCell>
                                {projects.map((_, idx) => <TableCell key={idx} className="text-right py-1.5 text-xs font-mono">{Number(r[`pp_${idx}`]).toFixed(2)}</TableCell>)}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                      {type === "pdp" && effectiveChartId === "ns-confidence" && nsConfidenceData.length > 0 && (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="text-xs">Conf. (%)</TableHead>
                              {projects.map((p, i) => <TableHead key={p.id} className="text-right text-xs" style={{ color: COMPARE_COLORS[i] }}>{getShortName(p.name, i)}</TableHead>)}
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {nsConfidenceData.map((r, i) => (
                              <TableRow key={i}>
                                <TableCell className="py-1.5 text-xs font-mono">{Number(r.confidence).toFixed(0)}%</TableCell>
                                {projects.map((_, idx) => <TableCell key={idx} className="text-right py-1.5 text-xs font-mono">{Number(r[`ns_${idx}`]).toFixed(2)}%</TableCell>)}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                      {type === "pdp" && effectiveChartId === "ns-leadtime" && nsLeadTimeData.length > 0 && (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="text-xs">Días</TableHead>
                              {projects.map((p, i) => <TableHead key={p.id} className="text-right text-xs" style={{ color: COMPARE_COLORS[i] }}>{getShortName(p.name, i)}</TableHead>)}
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {nsLeadTimeData.map((r, i) => (
                              <TableRow key={i}>
                                <TableCell className="py-1.5 text-xs font-mono">{Number(r.days).toFixed(0)}</TableCell>
                                {projects.map((_, idx) => <TableCell key={idx} className="text-right py-1.5 text-xs font-mono">{Number(r[`ns_${idx}`]).toFixed(2)}%</TableCell>)}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                      {type === "poisson" && poissonChartData.length > 0 && (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="text-xs">Stock</TableHead>
                              {projects.map((p, i) => <TableHead key={p.id} className="text-right text-xs" style={{ color: COMPARE_COLORS[i] }}>{getShortName(p.name, i)}</TableHead>)}
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {poissonChartData.slice(0, 20).map((r, i) => (
                              <TableRow key={i}>
                                <TableCell className="py-1.5 text-xs font-mono">{r.stock}</TableCell>
                                {projects.map((_, idx) => <TableCell key={idx} className="text-right py-1.5 text-xs font-mono">{Number(r[`conf_${idx}`]).toFixed(2)}</TableCell>)}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                      {(type === "cep" || effectiveChartId === "cep-costs") && cepChartData.length > 0 && (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="text-xs">Cant.</TableHead>
                              {projects.map((p, i) => <TableHead key={p.id} className="text-right text-xs" style={{ color: COMPARE_COLORS[i] }}>{getShortName(p.name, i)}</TableHead>)}
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {cepChartData.slice(0, 20).map((r, i) => (
                              <TableRow key={i}>
                                <TableCell className="py-1.5 text-xs font-mono">{r.cantidad}</TableCell>
                                {projects.map((_, idx) => <TableCell key={idx} className="text-right py-1.5 text-xs font-mono">${Number(r[`costo_${idx}`]).toFixed(2)}</TableCell>)}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                    </ScrollArea>
                  </div>
                )}
              </div>
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
