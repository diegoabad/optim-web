import { useState, useEffect, useRef } from "react";
import { Trash2, Calculator, DollarSign, Sparkles, TrendingUp, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useApp } from "@/context/AppContext";
import { useAltaRotacionHeaderActions } from "@/context/AltaRotacionHeaderContext";
import { calculateCEP, generateCEPChartData, CONFIANZA_PDP } from "@/lib/calculations";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ReferenceDot,
} from "recharts";

const exampleData = {
  annualDemand: 61,
  unitCost: 500,
  orderCost: 25,
  holdingCostPercent: 12,
};

export default function CEPPage() {
  const { sharedAnnualDemand, cepData, setCEPData, setSharedAnnualDemand, pdpData } = useApp();
  const setHeaderActions = useAltaRotacionHeaderActions();

  const [annualDemand, setAnnualDemand] = useState<number>(0);
  const [unitCost, setUnitCost] = useState<number>(0);
  const [orderCost, setOrderCost] = useState<number>(0);
  const [holdingCostPercent, setHoldingCostPercent] = useState<number>(0);
  const [results, setResults] = useState<ReturnType<typeof calculateCEP> | null>(null);
  const [modalChartOpen, setModalChartOpen] = useState(false);
  const [showTableInModal, setShowTableInModal] = useState(false);

  const holdingCostPerUnit = unitCost > 0 && holdingCostPercent >= 0 ? (unitCost * holdingCostPercent) / 100 : 0;

  const stateRef = useRef({ annualDemand: 0, unitCost: 0, orderCost: 0, holdingCostPercent: 0, results: null as ReturnType<typeof calculateCEP> | null });
  stateRef.current = { annualDemand, unitCost, orderCost, holdingCostPercent, results };

  // Solo restaurar desde cepData una vez al montar (evita reescribir lo que el usuario está escribiendo)
  const hasRestoredFromCepData = useRef(false);

  // Datos desde Punto de Pedido: solo demanda
  useEffect(() => {
    if (sharedAnnualDemand && annualDemand === 0 && !cepData) {
      setAnnualDemand(sharedAnnualDemand);
    }
  }, [sharedAnnualDemand, cepData]);

  // Restaurar al volver a la página: solo la primera vez que hay cepData en este montaje
  useEffect(() => {
    if (!cepData) return;
    if (hasRestoredFromCepData.current) return;
    hasRestoredFromCepData.current = true;
    const d = cepData.annualDemand ?? 0;
    const u = (cepData as { unitCost?: number }).unitCost ?? 0;
    const s = cepData.orderCost ?? 0;
    const p = (cepData as { holdingCostPercent?: number }).holdingCostPercent ?? 0;
    const hLegacy = (cepData as { holdingCostPerUnit?: number }).holdingCostPerUnit;
    setAnnualDemand(d);
    setOrderCost(s);
    if (p > 0 || u > 0) {
      setUnitCost(u);
      setHoldingCostPercent(p);
    } else if (typeof hLegacy === "number" && hLegacy > 0) {
      setUnitCost(1);
      setHoldingCostPercent(hLegacy * 100);
    }
    const savedResults = cepData.results;
    if (savedResults && typeof (savedResults as { eoq?: number }).eoq === "number") {
      setResults(savedResults as ReturnType<typeof calculateCEP>);
    }
  }, [cepData]);

  // Al salir: guardar en contexto
  useEffect(() => {
    return () => {
      const { annualDemand: ad, unitCost: uc, orderCost: oc, holdingCostPercent: hp, results: res } = stateRef.current;
      setCEPData({ annualDemand: ad, unitCost: uc, orderCost: oc, holdingCostPercent: hp, step: res ? 3 : 1, results: res ?? undefined });
    };
  }, [setCEPData]);

  const canShowResults = () =>
    annualDemand > 0 && unitCost > 0 && orderCost > 0 && holdingCostPercent >= 0 && holdingCostPerUnit > 0;

  // Cálculo automático cuando los datos están completos
  useEffect(() => {
    if (!canShowResults()) {
      setResults(null);
      return;
    }
    const confidenceLevel = pdpData?.consequence ? CONFIANZA_PDP[pdpData.consequence] : undefined;
    const validLeadTimes = pdpData?.deliveryTimesDays?.filter((t) => t > 0) ?? [];
    const averageLeadTimeDays =
      validLeadTimes.length > 0
        ? validLeadTimes.reduce((a, b) => a + b, 0) / validLeadTimes.length
        : undefined;
    const calculated = calculateCEP(
      annualDemand,
      orderCost,
      holdingCostPerUnit,
      unitCost,
      confidenceLevel,
      averageLeadTimeDays
    );
    setResults(calculated);
    setCEPData({
      annualDemand,
      unitCost,
      orderCost,
      holdingCostPercent,
      step: 3,
      results: calculated,
    });
  }, [annualDemand, unitCost, orderCost, holdingCostPercent, holdingCostPerUnit, pdpData]);

  const loadExample = () => {
    setAnnualDemand(exampleData.annualDemand);
    setUnitCost(exampleData.unitCost);
    setOrderCost(exampleData.orderCost);
    setHoldingCostPercent(exampleData.holdingCostPercent);
  };

  const clearData = () => {
    setAnnualDemand(0);
    setUnitCost(0);
    setOrderCost(0);
    setHoldingCostPercent(0);
    setResults(null);
    setCEPData(null);
    setSharedAnnualDemand(null);
    hasRestoredFromCepData.current = false;
  };

  const chartData = results
    ? generateCEPChartData(annualDemand, orderCost, holdingCostPerUnit, results.eoq)
    : [];

  // Registrar botones en la cabecera de Alta rotación (fila de pestañas + acciones)
  useEffect(() => {
    if (!setHeaderActions) return;
    setHeaderActions(
      <>
        <Button variant="outline" size="sm" className="border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/20 hover:border-emerald-500/50" onClick={loadExample}>
          <Sparkles className="h-4 w-4 mr-1.5" />
          Cargar ejemplo
        </Button>
        <Button variant="outline" size="sm" className="border-red-500/40 text-red-400 hover:bg-red-500/20 hover:border-red-500/40" onClick={clearData}>
          <Trash2 className="h-4 w-4 mr-1.5" />
          Borrar Datos
        </Button>
        </>
    );
    return () => setHeaderActions(null);
  }, [setHeaderActions, results, loadExample, clearData]);

  return (
    <div className="h-full min-h-0 flex flex-col bg-zinc-900 text-zinc-100 rounded-2xl overflow-hidden">
      {/* Layout 50% | 50%; solo en móvil se apila */}
      <div className="flex-1 min-h-0 flex overflow-hidden max-md:flex-col items-stretch">
        {/* Izquierda: 50% — Toma de datos (misma altura que resultados) */}
        <div className="w-1/2 max-md:w-full min-w-0 flex-1 min-h-0 flex flex-col border-r border-zinc-700/50 max-md:border-r-0 max-md:border-b max-md:border-zinc-700/50">
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden px-4 py-3 max-md:px-3 max-md:py-2">
            <div className="flex-1 min-h-0 rounded-xl border border-zinc-600/50 bg-zinc-800/60 overflow-hidden flex flex-col p-4 max-md:p-3">
              <div className="flex flex-col gap-4 max-md:gap-3 flex-1 min-h-0 text-base max-md:text-sm">
                <section className="shrink-0 min-w-0">
                  <h2 className="text-sm font-semibold text-amber-200/90 mb-2">Demanda anual</h2>
                  <div className="rounded-xl border border-zinc-600/50 bg-zinc-800/80 p-4">
                    <div className="flex items-center gap-3">
                      <Input
                        id="demand"
                        type="number"
                        min="1"
                        value={annualDemand || ""}
                        onChange={(e) => setAnnualDemand(parseFloat(e.target.value) || 0)}
                        className="h-11 font-mono text-base flex-1 min-w-0 bg-zinc-800 border-zinc-600 text-white focus:border-amber-500 rounded-xl px-2.5"
                        placeholder="1200"
                      />
                      <span className="text-sm font-medium text-zinc-500 shrink-0">unid/año</span>
                    </div>
                    <p className="text-xs text-zinc-500 mt-1.5">Unidades consumidas en el año (total).</p>
                  </div>
                </section>
                <section className="shrink-0 min-w-0">
                  <h2 className="text-sm font-semibold text-amber-200/90 mb-2">Costo unitario de cada artículo</h2>
                  <div className="rounded-xl border border-zinc-600/50 bg-zinc-800/80 p-4">
                    <div className="relative flex items-center gap-2">
                      <Input
                        id="unitCost"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={unitCost || ""}
                        onChange={(e) => setUnitCost(parseFloat(e.target.value) || 0)}
                        className="h-11 font-mono text-base flex-1 min-w-0 bg-zinc-800 border-zinc-600 text-white focus:border-amber-500 rounded-xl px-2.5"
                        placeholder="25"
                      />
                      <span className="text-xs text-zinc-500 shrink-0">$/unidad</span>
                    </div>
                    <p className="text-xs text-zinc-500 mt-1.5">Precio o costo por unidad del artículo (C).</p>
                  </div>
                </section>
                <section className="shrink-0 min-w-0">
                  <h2 className="text-sm font-semibold text-amber-200/90 mb-2">Costo de procesamiento de cada pedido</h2>
                  <div className="rounded-xl border border-zinc-600/50 bg-zinc-800/80 p-4">
                    <div className="relative flex items-center gap-2">
                      <Input
                        id="orderCost"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={orderCost || ""}
                        onChange={(e) => setOrderCost(parseFloat(e.target.value) || 0)}
                        className="h-11 font-mono text-base flex-1 min-w-0 bg-zinc-800 border-zinc-600 text-white focus:border-amber-500 rounded-xl px-2.5"
                        placeholder="50"
                      />
                      <span className="text-xs text-zinc-500 shrink-0">$/pedido</span>
                    </div>
                    <p className="text-xs text-zinc-500 mt-1.5">Costo fijo por cada orden (S).</p>
                  </div>
                </section>
                <section className="shrink-0 min-w-0">
                  <h2 className="text-sm font-semibold text-amber-200/90 mb-2">% costo unitario en almacenamiento</h2>
                  <div className="rounded-xl border border-zinc-600/50 bg-zinc-800/80 p-4">
                    <div className="relative flex items-center gap-2">
                      <Input
                        id="holdingPercent"
                        type="number"
                        min="0"
                        step="0.5"
                        value={holdingCostPercent || ""}
                        onChange={(e) => setHoldingCostPercent(parseFloat(e.target.value) || 0)}
                        className="h-11 font-mono text-base flex-1 min-w-0 bg-zinc-800 border-zinc-600 text-white focus:border-amber-500 rounded-xl px-2.5"
                        placeholder="20"
                      />
                      <span className="text-xs text-zinc-500 shrink-0">%</span>
                    </div>
                    <p className="text-xs text-zinc-500 mt-1.5">Porcentaje del costo unitario que representa el costo de mantenerlo almacenado (H = C × %/100).</p>
                  </div>
                </section>
              </div>
            </div>
          </div>
        </div>

        {/* Derecha: 50% — Resultados (misma altura que datos) */}
        <div className="w-1/2 max-md:w-full min-w-0 flex-1 min-h-0 flex flex-col overflow-hidden px-4 py-3 max-md:px-3 max-md:py-2 max-md:min-h-[240px]">
          <div className="flex-1 min-h-0 rounded-xl border border-zinc-600/50 bg-zinc-800/60 overflow-hidden flex flex-col">
            <div className="shrink-0 px-4 py-2.5 border-b border-zinc-600/50">
              <h3 className="text-sm font-semibold text-amber-200/90">Resultados</h3>
            </div>
            <div className="flex-1 min-h-0 overflow-auto p-4 flex flex-col">
              {results ? (
                <div className="flex flex-col gap-4 flex-1 min-h-0">
                  <div className="bg-gradient-to-br from-amber-600 to-orange-600 rounded-xl p-5 text-white flex flex-col justify-center min-h-0">
                    <p className="text-base font-medium text-amber-100 mb-1.5">Cantidad económica de pedido</p>
                    <p className="text-4xl font-bold">{results.eoq.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-lg text-amber-100">unid.</span></p>
                  </div>
                  <div className="rounded-xl p-4 border border-zinc-600/50 bg-zinc-800/80 text-base space-y-2 shrink-0">
                    <p className="font-semibold text-amber-200/90 text-sm mb-2">Resultados</p>
                    <div className="flex justify-between text-white"><span className="text-zinc-300">Tiempo entre pedidos</span><span className="font-mono">{results.daysBetweenOrders.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} días</span></div>
                    <div className="flex justify-between text-white"><span className="text-zinc-300">Número de pedidos al año</span><span className="font-mono">{results.ordersPerYear}</span></div>
                    <div className="flex justify-between text-white"><span className="text-zinc-300">Costo de ordenar (CEP)</span><span className="font-mono">${results.totalOrderingCost.toLocaleString("es-AR", { minimumFractionDigits: 2 })}</span></div>
                    <div className="flex justify-between text-white"><span className="text-zinc-300">Costo de mantener inventario (CEP)</span><span className="font-mono">${results.totalHoldingCost.toLocaleString("es-AR", { minimumFractionDigits: 2 })}</span></div>
                    <p className="text-xs text-amber-200/80 pt-1">En la cantidad económica ambos costos son iguales (teoría CEP).</p>
                    <div className="flex justify-between text-white pt-2 border-t border-zinc-600"><span className="text-zinc-300">Costo total anual (CEP)</span><span className="font-mono font-semibold text-amber-400">${results.totalCost.toLocaleString("es-AR", { minimumFractionDigits: 2 })}</span></div>
                    <div className="flex justify-between text-white"><span className="text-zinc-300">Nivel de servicio</span><span className="font-mono">{results.serviceLevel.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%</span></div>
                  </div>
                  <Button variant="outline" size="sm" className="w-full rounded-lg text-sm h-9 justify-start border-zinc-600 text-zinc-300 hover:bg-amber-500/20" onClick={() => setModalChartOpen(true)}>
                    <TrendingUp className="h-4 w-4 mr-2 shrink-0" /> Gráfico de curva de costos totales
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-center py-8 px-2">
                  <DollarSign className="h-10 w-10 text-zinc-600 mb-3" />
                  <p className="text-sm text-zinc-500">Completá los datos para ver los resultados.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal: Curva de costos — mismo tamaño que PDP, puntos en líneas, Ver tabla + Descargar */}
      <Dialog open={modalChartOpen} onOpenChange={(open) => { setModalChartOpen(open); if (!open) setShowTableInModal(false); }}>
        <DialogContent className="!max-w-[1400px] w-[96vw] max-h-[720px] h-[min(720px,82vh)] flex flex-col rounded-2xl pb-6 overflow-hidden bg-zinc-800 border-zinc-600 text-zinc-100">
          <DialogHeader>
            <DialogTitle className="text-amber-200/90">Curva de Costos Totales</DialogTitle>
            {results && chartData.length > 0 && (
              <div className="flex items-center gap-2 pt-2">
                <Button variant={showTableInModal ? "secondary" : "outline"} size="sm" className="rounded-xl border-zinc-600 text-zinc-300 hover:bg-amber-500/20" onClick={() => setShowTableInModal((v) => !v)}>
                  <FileText className="h-4 w-4 mr-2" /> Ver tabla
                </Button>
              </div>
            )}
          </DialogHeader>
          {results && chartData.length > 0 && (
            <div className="flex gap-4 flex-1 min-h-0 overflow-hidden">
              <div className={`flex-1 flex flex-col overflow-hidden rounded-xl border border-zinc-600 bg-zinc-800/60 p-4 min-w-0 min-h-0 ${!showTableInModal && "flex-none w-full"}`}>
                <div className="flex-1 min-h-0 w-full" style={{ minHeight: 0 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 36, right: 20, left: 20, bottom: 20 }}>
                      <defs>
                        <linearGradient id="colorOrdenModal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0284c7" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorAlmacenModal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#d97706" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#d97706" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorTotalModal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                      <XAxis
                        dataKey="cantidad"
                        type="number"
                        domain={["dataMin", "dataMax"]}
                        ticks={(() => {
                          const min = Math.floor(Math.min(...chartData.map((d) => d.cantidad)));
                          const max = Math.ceil(Math.max(...chartData.map((d) => d.cantidad)));
                          const t: number[] = [];
                          for (let x = min; x <= max; x++) t.push(x);
                          return t;
                        })()}
                        stroke="#94a3b8"
                        tick={{ fill: "#e2e8f0", fontSize: 13 }}
                        tickFormatter={(v) => String(Math.round(Number(v)))}
                        label={{ value: "Cantidad de pedido (unidades)", position: "insideBottom", offset: -8, fill: "#e2e8f0", fontSize: 13 }}
                      />
                      <YAxis
                        stroke="#94a3b8"
                        tick={{ fill: "#e2e8f0", fontSize: 13 }}
                        tickFormatter={(v) => `$${v}`}
                        label={{ value: "Costo anual ($)", angle: -90, position: "insideLeft", fill: "#e2e8f0", fontSize: 13 }}
                      />
                      <Tooltip
                        content={({ active, payload, label }) => {
                          if (!active || !payload?.length) return null;
                          return (
                            <div
                              style={{
                                backgroundColor: "#fff",
                                color: "#0f172a",
                                border: "1px solid #e2e8f0",
                                borderRadius: "12px",
                                boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                                padding: "12px 14px",
                              }}
                            >
                              <p style={{ fontWeight: 600, fontSize: 13, marginBottom: 8 }}>Cantidad: {Number(label).toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} unidades</p>
                              {payload.map((entry) => (
                                <p key={entry.dataKey} style={{ margin: "4px 0", fontSize: 13 }}>
                                  {String(entry.name).replace(" ($)", "")}: ${Number(entry.value).toFixed(2)}
                                </p>
                              ))}
                            </div>
                          );
                        }}
                      />
                      <Legend wrapperStyle={{ paddingTop: "20px" }} iconType="line" />
                      <Line type="monotone" dataKey="costoOrden" name="Costo de ordenar ($)" stroke="#0284c7" strokeWidth={3} dot={{ fill: "#0284c7", strokeWidth: 1, r: 2 }} fill="url(#colorOrdenModal)" />
                      <Line type="monotone" dataKey="costoAlmacenamiento" name="Costo de almacenar ($)" stroke="#d97706" strokeWidth={3} dot={{ fill: "#d97706", strokeWidth: 1, r: 2 }} fill="url(#colorAlmacenModal)" />
                      <Line type="monotone" dataKey="costoTotal" name="Costo total ($)" stroke="#f59e0b" strokeWidth={4} dot={{ fill: "#f59e0b", strokeWidth: 1, r: 2 }} fill="url(#colorTotalModal)" />
                      <ReferenceLine
                        x={results.eoq}
                        stroke="#f59e0b"
                        strokeDasharray="5 5"
                        strokeWidth={0.8}
                        isFront
                        label={{
                          value: `CEP óptimo = ${results.eoq.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} unid.`,
                          position: "top",
                          fill: "#f59e0b",
                          fontSize: 13,
                          fontWeight: "600",
                        }}
                      />
                      <ReferenceDot
                        x={results.eoq}
                        y={results.totalCost}
                        r={4}
                        fill="#f59e0b"
                        stroke="#fff"
                        strokeWidth={1.5}
                        isFront
                        label={{ value: "CEP", position: "bottom", fill: "#f59e0b", fontSize: 11, fontWeight: "600" }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className={`h-full shrink-0 border border-zinc-600 rounded-xl overflow-hidden flex flex-col bg-zinc-800/60 min-h-0 ${showTableInModal ? "w-[520px] min-w-[420px] opacity-100" : "w-0 min-w-0 opacity-0 pointer-events-none overflow-hidden"}`}>
                <ScrollArea className="flex-1 min-h-0 h-full">
                  <Table className="table-fixed">
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[100px] min-w-[90px]">Cantidad</TableHead>
                        <TableHead className="text-right w-[130px] min-w-[120px] whitespace-nowrap">Costo orden ($)</TableHead>
                        <TableHead className="text-right w-[130px] min-w-[120px] whitespace-nowrap">Costo almac. ($)</TableHead>
                        <TableHead className="text-right w-[130px] min-w-[120px] whitespace-nowrap">Costo total ($)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {chartData.map((row, i) => {
                        const isClosestToEOQ = chartData.every((r) => Math.abs(r.cantidad - results.eoq) >= Math.abs(row.cantidad - results.eoq));
                        return (
                        <TableRow key={i} className={isClosestToEOQ ? "bg-amber-500/20 font-semibold" : ""}>
                          <TableCell className="font-mono w-[100px] min-w-[90px]">{row.cantidad}</TableCell>
                          <TableCell className="font-mono text-right w-[130px] min-w-[120px]">{row.costoOrden.toFixed(2)}</TableCell>
                          <TableCell className="font-mono text-right w-[130px] min-w-[120px]">{row.costoAlmacenamiento.toFixed(2)}</TableCell>
                          <TableCell className="font-mono text-right w-[130px] min-w-[120px]">{row.costoTotal.toFixed(2)}</TableCell>
                        </TableRow>
                      ); })}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

    </div>
  );
}
