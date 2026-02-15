import { useState, useMemo, useEffect, useRef } from "react";
import { toast } from "react-toastify";
import { Plus, Minus, Trash2, TrendingUp, AlertCircle, Sparkles, BarChart3, Clock, FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip as UITooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { useApp } from "@/context/AppContext";
import { useAltaRotacionHeaderActions } from "@/context/AltaRotacionHeaderContext";
import { fetchJson } from "@/lib/api";
import { calculatePDP, calculateCEP, type ConsequencePDP } from "@/lib/calculations";
import {
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
  ReferenceLine,
} from "recharts";

const STEPS = [
  { id: 1, title: "Demanda mensual", short: "Demanda" },
  { id: 2, title: "Consecuencia", short: "Consecuencia" },
  { id: 3, title: "Tiempos de entrega", short: "Entrega" },
  { id: 4, title: "Cantidad por pedido", short: "Cantidad" },
  { id: 5, title: "Resultados", short: "Resultados" },
];

const months = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

const monthsShort = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

/** Dominio con margen para que la pendiente se aprecie (adaptado a los datos). Recharts pasa ([dataMin, dataMax], allowDataOverflow). */
function domainWithPadding(padPercent = 0.1): (args: [number, number], allowDataOverflow?: boolean) => [number, number] {
  return ([dataMin, dataMax]) => {
    const range = (dataMax ?? dataMin) - (dataMin ?? 0) || 1;
    const pad = Math.max(range * padPercent, range * 0.05, 0.5);
    return [(dataMin ?? 0) - pad, (dataMax ?? dataMin ?? 0) + pad];
  };
}

const exampleData = {
  monthlyDemand: [5, 4, 3, 6, 7, 6, 7, 2, 8, 2, 6, 5], // Ene–Dic
  deliveryTimesDays: [15, 12, 18],
  orderQuantityPerOrder: 6,
  consequence: "alta" as ConsequencePDP, // Paraliza totalmente
};

export default function PDPPage() {
  const { toast: toastHook } = useToast();
  const { setCurrentCriticalityAltaRotacion, setSharedAnnualDemand, pdpData, setPDPData, cepData } = useApp();
  const setHeaderActions = useAltaRotacionHeaderActions();

  const [step, setStep] = useState(1);
  const [monthlyDemand, setMonthlyDemand] = useState<number[]>(Array(12).fill(0));
  const [deliveryTimesDays, setDeliveryTimesDays] = useState<number[]>([0]);
  const [orderQuantityPerOrder, setOrderQuantityPerOrder] = useState<number>(0);
  const [consequence, setConsequence] = useState<ConsequencePDP>("media");
  const [results, setResults] = useState<ReturnType<typeof calculatePDP> | null>(null);

  const [modalChart, setModalChart] = useState<"pp-confidence" | "ns-confidence" | "ns-leadtime" | null>(null);
  const [showTableInModal, setShowTableInModal] = useState(false);
  const userJustClearedRef = useRef(false);

  // Restaurar valores guardados al volver a la página (no restaurar si el usuario acaba de pulsar Borrar datos)
  useEffect(() => {
    if (userJustClearedRef.current) {
      userJustClearedRef.current = false;
      return;
    }
    if (!pdpData) return;
    setMonthlyDemand(pdpData.monthlyDemand.length === 12 ? pdpData.monthlyDemand : Array(12).fill(0));
    setDeliveryTimesDays(pdpData.deliveryTimesDays?.length ? pdpData.deliveryTimesDays : [0]);
    setOrderQuantityPerOrder(pdpData.orderQuantityPerOrder ?? 0);
    setConsequence(pdpData.consequence);
    if (pdpData.step != null && pdpData.step >= 1 && pdpData.step <= 4) setStep(pdpData.step);
  }, [pdpData]);

  const annualDemand = useMemo(
    () => monthlyDemand.reduce((sum, d) => sum + (d || 0), 0),
    [monthlyDemand]
  );

  const handleMonthChange = (index: number, value: string) => {
    const newDemand = [...monthlyDemand];
    newDemand[index] = parseFloat(value) || 0;
    setMonthlyDemand(newDemand);
  };

  const handleDeliveryDayChange = (index: number, value: string) => {
    const newTimes = [...deliveryTimesDays];
    newTimes[index] = parseFloat(value) || 0;
    setDeliveryTimesDays(newTimes);
  };

  const addDeliveryTime = () => {
    if (deliveryTimesDays.length < 5) {
      setDeliveryTimesDays([...deliveryTimesDays, 0]);
    }
  };

  const removeDeliveryTime = () => {
    if (deliveryTimesDays.length > 1) {
      setDeliveryTimesDays(deliveryTimesDays.slice(0, -1));
    }
  };

  const loadExample = () => {
    setMonthlyDemand(exampleData.monthlyDemand);
    setDeliveryTimesDays(exampleData.deliveryTimesDays);
    setOrderQuantityPerOrder(exampleData.orderQuantityPerOrder);
    setConsequence(exampleData.consequence);
  };

  const clearData = () => {
    userJustClearedRef.current = true;
    setStep(1);
    setMonthlyDemand(Array(12).fill(0));
    setDeliveryTimesDays([0]);
    setOrderQuantityPerOrder(0);
    setConsequence("media");
    setResults(null);
    setCurrentCriticalityAltaRotacion(null);
    setPDPData(null);
    setSharedAnnualDemand(null);
  };

  // Registrar botones en la cabecera de Alta rotación (fila de pestañas + acciones)
  useEffect(() => {
    if (!setHeaderActions) return;
    setHeaderActions(
      <>
        <Button
          variant="outline"
          size="sm"
          className="border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/20 hover:border-emerald-500/50"
          onClick={loadExample}
        >
          <Sparkles className="h-4 w-4 mr-1.5" />
          Cargar ejemplo
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="border-red-500/40 text-red-400 hover:bg-red-500/20 hover:border-red-500/40"
          onClick={clearData}
        >
          <Trash2 className="h-4 w-4 mr-1.5" />
          Borrar Datos
        </Button>
      </>
    );
    return () => setHeaderActions(null);
  }, [setHeaderActions, results, loadExample, clearData]);

  const canShowResults = () =>
    annualDemand > 0 &&
    deliveryTimesDays.some((t) => t > 0) &&
    orderQuantityPerOrder > 0;

  // Calcular resultados automáticamente cuando los 4 pasos están completos
  useEffect(() => {
    if (!canShowResults()) {
      setResults(null);
      return;
    }
    const validTimes = deliveryTimesDays.filter((t) => t > 0);
    if (validTimes.length === 0) return;
    const calculated = calculatePDP(
      monthlyDemand,
      deliveryTimesDays,
      consequence,
      orderQuantityPerOrder
    );
    setResults(calculated);
    setCurrentCriticalityAltaRotacion(consequence);
    setSharedAnnualDemand(calculated.annualDemand);
    setPDPData({
      monthlyDemand,
      deliveryTimesDays,
      orderQuantityPerOrder,
      consequence,
      step: 4,
    });
  }, [monthlyDemand, deliveryTimesDays, consequence, orderQuantityPerOrder, toastHook]);

  const processResults = () => {
    if (annualDemand === 0) {
      toastHook({ variant: "destructive", title: "Complete la demanda de todos los meses." });
      return;
    }
    const validTimes = deliveryTimesDays.filter((t) => t > 0);
    if (validTimes.length === 0) {
      toastHook({ variant: "destructive", title: "Ingrese al menos un tiempo de entrega." });
      return;
    }
    if (!orderQuantityPerOrder || orderQuantityPerOrder <= 0) {
      toastHook({
        variant: "destructive",
        title: "Error de validación",
        description: "Ingrese la cantidad comprada por pedido (piezas).",
      });
      return;
    }

    const calculatedResults = calculatePDP(
      monthlyDemand,
      deliveryTimesDays,
      consequence,
      orderQuantityPerOrder
    );
    setResults(calculatedResults);
    setCurrentCriticalityAltaRotacion(consequence);
    setSharedAnnualDemand(calculatedResults.annualDemand);
    setPDPData({
      monthlyDemand,
      deliveryTimesDays,
      orderQuantityPerOrder,
      consequence,
      step: 4,
    });
  };

  return (
    <div className="h-full min-h-0 flex flex-col bg-zinc-900 text-zinc-100 rounded-2xl overflow-hidden">
      {/* Layout 70% | 30%; debajo de 1600px se apila (form arriba, resultados abajo) */}
      <div className="flex-1 min-h-0 flex overflow-hidden max-wide:flex-col">
        {/* Izquierda: 75% - Más ancho para form y Cantidad por pedido */}
        <div className="w-[75%] max-wide:w-full min-w-0 flex flex-col border-r border-zinc-700/50 max-wide:border-r-0 max-wide:border-b max-wide:border-zinc-700/50">
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden px-4 py-3 max-wide:px-3 max-wide:py-2">
            <div className="flex-1 min-h-0 rounded-xl border border-zinc-600/50 bg-zinc-800/60 overflow-hidden flex flex-col p-4 max-wide:p-3">
              <div className="flex flex-col gap-5 max-wide:gap-3 min-h-0 flex-1 text-base max-wide:text-sm">
                {/* Demanda mensual: 6 cols → 4 debajo 1600px → 3 debajo 1280px */}
                <section className="shrink-0">
                  <h2 className="text-sm font-semibold text-amber-200/90 mb-2">Demanda mensual</h2>
                  <div className="grid grid-cols-6 max-wide:grid-cols-4 max-xl:grid-cols-3 gap-2.5 max-wide:gap-2">
                    {months.map((month, index) => (
                      <div key={month} className="flex flex-col gap-1 min-w-0">
                        <Label htmlFor={`month-${index}`} className="text-xs font-medium text-zinc-400 truncate">
                          {month}
                        </Label>
                        <Input
                          id={`month-${index}`}
                          type="number"
                          min="0"
                          value={monthlyDemand[index] || ""}
                          onChange={(e) => handleMonthChange(index, e.target.value)}
                          className="h-11 max-wide:h-10 font-mono text-base max-wide:text-sm bg-zinc-800 border-zinc-600 text-white focus:border-amber-500 rounded-lg px-2.5"
                          placeholder="0"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 max-wide:mt-3 py-3 px-4 max-wide:py-2 max-wide:px-3 bg-amber-500/15 rounded-xl border-2 border-amber-500/40 flex justify-between items-center">
                    <span className="text-sm font-semibold text-amber-200/90">Total anual</span>
                    <span className="text-lg max-wide:text-base font-bold font-mono tabular-nums text-amber-300">{annualDemand.toLocaleString()} unidades</span>
                  </div>
                </section>

                {/* Tiempos | Consecuencia | Criticidad; debajo 1280px se apilan */}
                <div className="flex gap-4 max-wide:gap-3 max-xl:flex-col flex-1 min-h-0">
                  {/* Columna 1 (33%): Tiempos de entrega */}
                  <section className="flex-1 min-w-0 flex flex-col min-h-0 overflow-hidden">
                    <h2 className="text-sm font-semibold text-amber-200/90 mb-2 shrink-0">Tiempos de entrega (días)</h2>
                    <div className="rounded-xl border border-zinc-600/50 bg-zinc-800/80 p-3 flex-1 min-h-0 min-w-0 flex flex-col overflow-hidden">
                      <div className="flex flex-col gap-2 flex-1 min-h-0">
                        {Array.from({ length: 5 }, (_, i) => i).map((index) => (
                          <div key={index} className="flex items-center gap-2 shrink-0">
                            <Label className={`text-sm shrink-0 w-16 ${index >= deliveryTimesDays.length ? "text-zinc-500" : "text-zinc-400"}`}>
                              Pedido {index + 1}
                            </Label>
                            <Input
                              type="number"
                              min="0"
                              value={index < deliveryTimesDays.length ? (deliveryTimesDays[index] ?? "") : ""}
                              onChange={(e) => handleDeliveryDayChange(index, e.target.value)}
                              disabled={index >= deliveryTimesDays.length}
                              className={`h-10 font-mono flex-1 min-w-0 rounded-lg px-2.5 text-base ${
                                index >= deliveryTimesDays.length
                                  ? "bg-zinc-800/50 border-zinc-600/50 text-zinc-500 cursor-not-allowed"
                                  : "bg-zinc-800 border-zinc-600 text-white focus:border-amber-500"
                              }`}
                              placeholder="0"
                            />
                            <span className="text-sm text-zinc-500 shrink-0 w-8">días</span>
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-2 pt-2 shrink-0 min-w-0 w-full">
                        <UITooltip>
                          <TooltipTrigger asChild>
                            <Button variant="outline" size="sm" className="h-9 min-h-9 rounded-lg min-w-9 flex-1 flex items-center justify-center border-amber-500/40 text-amber-400 hover:bg-amber-500/20" onClick={addDeliveryTime} disabled={deliveryTimesDays.length >= 5} aria-label="Añadir tiempo de entrega">
                              <Plus className="h-4 w-4 shrink-0" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent side="top" className="rounded-lg">
                            Añadir tiempo de entrega
                          </TooltipContent>
                        </UITooltip>
                        <UITooltip>
                          <TooltipTrigger asChild>
                            <Button variant="outline" size="sm" className="h-9 min-h-9 rounded-lg min-w-9 flex-1 flex items-center justify-center border-red-500/40 text-red-400 hover:bg-red-500/20" onClick={removeDeliveryTime} disabled={deliveryTimesDays.length <= 1} aria-label="Quitar tiempo de entrega">
                              <Minus className="h-4 w-4 shrink-0" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent side="top" className="rounded-lg">
                            Quitar tiempo de entrega
                          </TooltipContent>
                        </UITooltip>
                      </div>
                      <p className="text-xs text-zinc-500 shrink-0 pt-1">Máximo 5. Se usa el promedio.</p>
                    </div>
                  </section>

                  {/* Columna 2 (33%): Consecuencia (radio) + Cantidad por pedido — más separación y llega hasta abajo */}
                  <section className="flex-1 min-w-0 flex flex-col min-h-0">
                    <div className="flex flex-col flex-1 min-h-0 gap-6">
                      <div className="flex flex-col flex-1 min-h-0 min-w-0">
                        <h2 className="text-sm font-semibold text-amber-200/90 mb-1 shrink-0">Consecuencia</h2>
                        <RadioGroup value={consequence} onValueChange={(v) => setConsequence(v as ConsequencePDP)} className="flex flex-col gap-3 flex-1 min-h-0 min-w-0">
                          <Label htmlFor="conseq-baja" className="flex flex-1 min-h-[52px] items-center gap-3 rounded-lg border border-zinc-600/50 bg-zinc-800/80 px-4 py-3 cursor-pointer hover:bg-zinc-700/50 has-[:checked]:border-amber-500/50 has-[:checked]:bg-amber-500/10">
                            <RadioGroupItem id="conseq-baja" value="baja" className="shrink-0 h-4 w-4 border-amber-500/50 text-amber-500" />
                            <div className="min-w-0">
                              <span className="font-medium text-zinc-200 block text-base leading-tight">No afecta la producción</span>
                              <span className="text-xs text-zinc-500">80% confianza</span>
                            </div>
                          </Label>
                          <Label htmlFor="conseq-media" className="flex flex-1 min-h-[52px] items-center gap-3 rounded-lg border border-zinc-600/50 bg-zinc-800/80 px-4 py-3 cursor-pointer hover:bg-zinc-700/50 has-[:checked]:border-amber-500/50 has-[:checked]:bg-amber-500/10">
                            <RadioGroupItem id="conseq-media" value="media" className="shrink-0 h-4 w-4 border-amber-500/50 text-amber-500" />
                            <div className="min-w-0">
                              <span className="font-medium text-zinc-200 block text-base leading-tight">Afecta parcialmente</span>
                              <span className="text-xs text-zinc-500">95% confianza</span>
                            </div>
                          </Label>
                          <Label htmlFor="conseq-alta" className="flex flex-1 min-h-[52px] items-center gap-3 rounded-lg border border-zinc-600/50 bg-zinc-800/80 px-4 py-3 cursor-pointer hover:bg-zinc-700/50 has-[:checked]:border-amber-500/50 has-[:checked]:bg-amber-500/10">
                            <RadioGroupItem id="conseq-alta" value="alta" className="shrink-0 h-4 w-4 border-amber-500/50 text-amber-500" />
                            <div className="min-w-0">
                              <span className="font-medium text-zinc-200 block text-base leading-tight">Paraliza la producción</span>
                              <span className="text-xs text-zinc-500">99.9% confianza</span>
                            </div>
                          </Label>
                        </RadioGroup>
                      </div>
                      <div className="shrink-0 pt-2">
                        <h2 className="text-sm font-semibold text-amber-200/90 mb-2">Cantidad por pedido</h2>
                        <div className="flex items-center gap-2 min-w-0">
                          <Input
                            type="number"
                            min="1"
                            value={orderQuantityPerOrder || ""}
                            onChange={(e) => setOrderQuantityPerOrder(parseFloat(e.target.value) || 0)}
                            className="h-11 font-mono text-base flex-1 min-w-0 bg-zinc-800 border-zinc-600 text-white focus:border-amber-500 rounded-xl px-2.5"
                            placeholder="120"
                          />
                          <span className="text-xs font-medium text-zinc-500 shrink-0">piezas</span>
                        </div>
                      </div>
                    </div>
                  </section>
                  {/* Columna 3 (33%): Criticidad del artículo — cuadro grande de color */}
                  <section className="flex-1 min-w-0 flex flex-col min-h-0">
                    <div
                      className={`flex-1 min-h-[180px] rounded-xl flex flex-col items-center justify-center p-6 text-center ${
                        results?.criticality === "alta"
                          ? "bg-red-600/90 border-2 border-red-500/60 text-red-100"
                          : results?.criticality === "media"
                            ? "bg-amber-600/90 border-2 border-amber-500/60 text-amber-100"
                            : results?.criticality === "baja"
                              ? "bg-emerald-600/90 border-2 border-emerald-500/60 text-emerald-100"
                              : "bg-zinc-700/80 border-2 border-zinc-600/60 text-zinc-400"
                      }`}
                    >
                      <p className="text-base font-semibold uppercase tracking-wide opacity-90 mb-2">Criticidad del artículo</p>
                      <p className="text-3xl font-bold">
                        {results?.criticality ? (results.criticality === "alta" ? "Alta" : results.criticality === "media" ? "Media" : "Baja") : "—"}
                      </p>
                      {!results?.criticality && (
                        <p className="text-sm mt-1 opacity-80">Se calcula al completar los datos</p>
                      )}
                    </div>
                  </section>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Derecha: 25%; debajo 1600px ancho completo y altura mínima */}
        <div className="w-[25%] max-wide:w-full min-w-0 flex flex-col overflow-hidden px-4 py-3 max-wide:px-3 max-wide:py-2 max-wide:min-h-[280px]">
          <div className="flex-1 min-h-0 rounded-xl border border-zinc-600/50 bg-zinc-800/60 overflow-hidden flex flex-col">
            <div className="shrink-0 px-4 py-2.5 border-b border-zinc-600/50">
              <h3 className="text-sm font-semibold text-amber-200/90">Resultados</h3>
            </div>
            <div className="flex-1 min-h-0 overflow-auto p-4 flex flex-col">
            {results ? (
              <div className="flex flex-col gap-4 flex-1 min-h-0">
                <div className="grid grid-cols-2 gap-2 flex-1 min-h-[140px]">
                  <div className="bg-gradient-to-br from-amber-600 to-amber-700 rounded-xl p-5 text-white flex flex-col justify-center min-h-0">
                    <p className="text-base font-medium text-amber-100 mb-1.5">Punto de Pedido</p>
                    <p className="text-4xl font-bold">{results.reorderPoint} <span className="text-lg text-amber-100">pzas</span></p>
                  </div>
                  <div className="bg-gradient-to-br from-orange-600 to-orange-700 rounded-xl p-5 text-white flex flex-col justify-center min-h-0">
                    <p className="text-base font-medium text-orange-100 mb-1.5">Nivel de Servicio</p>
                    <p className="text-4xl font-bold">{results.serviceLevel} <span className="text-lg text-orange-100">%</span></p>
                  </div>
                </div>
                <div className="flex flex-row flex-nowrap gap-4 items-stretch min-w-0">
                  <div className="basis-1/2 min-w-0 rounded-xl p-4 border border-zinc-600/50 bg-zinc-800/80 text-base space-y-2 overflow-hidden">
                    <p className="font-semibold text-amber-200/90 text-sm mb-2">Detalles</p>
                    <div className="flex justify-between text-white"><span className="text-zinc-300">Confianza</span><span className="font-mono">{results.confidenceLevel}%</span></div>
                    <div className="flex justify-between text-white"><span className="text-zinc-300">Stock seg.</span><span className="font-mono">{results.safetyStock} pzas</span></div>
                    <div className="flex justify-between text-white"><span className="text-zinc-300">Dem. diaria prom.</span><span className="font-mono">{results.averageDailyDemand}</span></div>
                    <div className="flex justify-between text-white"><span className="text-zinc-300">T. entrega prom.</span><span className="font-mono">{results.averageLeadTime} d</span></div>
                  </div>
                  <div className="basis-1/2 min-w-0 flex flex-col gap-2 overflow-hidden">
                    <Button variant="outline" size="sm" className="w-full rounded-lg text-sm h-9 justify-start border-zinc-600 text-zinc-300 hover:bg-amber-500/20" onClick={() => setModalChart("pp-confidence")}><TrendingUp className="h-4 w-4 mr-2 shrink-0" /> Gráfico de punto de pedido vs confianza</Button>
                    <Button variant="outline" size="sm" className="w-full rounded-lg text-sm h-9 justify-start border-zinc-600 text-zinc-300 hover:bg-amber-500/20" onClick={() => setModalChart("ns-confidence")}><Sparkles className="h-4 w-4 mr-2 shrink-0" /> Gráfico de nivel de servicio vs confianza</Button>
                    <Button variant="outline" size="sm" className="w-full rounded-lg text-sm h-9 justify-start border-zinc-600 text-zinc-300 hover:bg-amber-500/20" onClick={() => setModalChart("ns-leadtime")}><Clock className="h-4 w-4 mr-2 shrink-0" /> Gráfico de nivel de servicio vs tiempo de entrega</Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-center py-8 px-2">
                <BarChart3 className="h-10 w-10 text-zinc-600 mb-3" />
                <p className="text-sm text-zinc-500">Completá los datos para ver los resultados.</p>
              </div>
            )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal de gráficos: mismo ancho/alto que Ver detalle, tabla igual */}
      <Dialog open={modalChart !== null} onOpenChange={(open) => !open && setModalChart(null)}>
        <DialogContent className="!max-w-[1400px] w-[96vw] max-h-[720px] h-[min(720px,82vh)] flex flex-col rounded-2xl pb-6 overflow-hidden">
          <DialogHeader>
            <DialogTitle>Gráficos del análisis</DialogTitle>
          </DialogHeader>
          <Tabs value={modalChart ?? "pp-confidence"} onValueChange={(v) => setModalChart(v as typeof modalChart)} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <div className="flex flex-col gap-3 pb-5 pt-1 border-b border-border w-full">
              <TabsList className="flex w-full min-h-11 px-1 pb-1 h-11 rounded-xl">
                <TabsTrigger value="pp-confidence" className="flex-1 min-w-0 text-xs sm:text-sm whitespace-nowrap justify-center py-2.5 data-[state=active]:bg-background rounded-lg">
                  P. pedido vs Confianza
                </TabsTrigger>
                <TabsTrigger value="ns-confidence" className="flex-1 min-w-0 text-xs sm:text-sm whitespace-nowrap justify-center py-2.5 data-[state=active]:bg-background rounded-lg">
                  N. servicio vs Confianza
                </TabsTrigger>
                <TabsTrigger value="ns-leadtime" className="flex-1 min-w-0 text-xs sm:text-sm whitespace-nowrap justify-center py-2.5 data-[state=active]:bg-background rounded-lg">
                  N. servicio vs Tiempo
                </TabsTrigger>
              </TabsList>
              <div className="flex items-center justify-end gap-2 flex-wrap">
                <Button variant={showTableInModal ? "secondary" : "outline"} size="sm" onClick={() => setShowTableInModal((v) => !v)} className="rounded-xl">
                  <FileText className="h-4 w-4 mr-2" />
                  Ver tabla
                </Button>
              </div>
            </div>
            <TabsContent value="pp-confidence" className="flex-1 flex flex-col min-h-0 mt-5 data-[state=inactive]:hidden overflow-hidden">
              {results && (
              <div className="flex gap-4 overflow-hidden flex-1 min-h-0">
              <div className={`flex-1 flex flex-col overflow-hidden rounded-xl border bg-muted/30 p-4 transition-[flex] duration-300 ease-out min-w-0 min-h-0 ${!showTableInModal && "flex-none w-full"}`}>
                <div className="flex justify-center gap-6 shrink-0 mb-2 flex-wrap">
                  <span className="flex items-center gap-1.5 text-sm">
                    <span className="inline-block w-6 h-0.5 border-t-2 border-dashed border-[#22c55e]" aria-hidden />
                    <span className="text-[#22c55e] font-medium">Criticidad baja (80%)</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-sm">
                    <span className="inline-block w-6 h-0.5 border-t-2 border-dashed border-[#eab308]" aria-hidden />
                    <span className="text-[#eab308] font-medium">Criticidad media (95%)</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-sm">
                    <span className="inline-block w-6 h-0.5 border-t-2 border-dashed border-[#ef4444]" aria-hidden />
                    <span className="text-[#ef4444] font-medium">Criticidad alta (99,9%)</span>
                  </span>
                </div>
                <div className="flex-1 min-h-0 w-full" style={{ minHeight: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                <LineChart data={results.chartPPByConfidence} margin={{ top: 34, right: 80, left: 52, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                  <XAxis
                    dataKey="confidence"
                    type="number"
                    domain={[Math.min(...results.chartPPByConfidence.map((d) => d.confidence)), Math.max(...results.chartPPByConfidence.map((d) => d.confidence))]}
                    tickFormatter={(v) => `${Math.round(Number(v))}%`}
                    stroke="#94a3b8"
                    tick={{ fill: "#e2e8f0", fontSize: 13 }}
                    label={{ value: "Nivel de confianza (%)", position: "insideBottom", offset: -8, fill: "#e2e8f0", fontSize: 13 }}
                  />
                  <YAxis
                    domain={[Math.min(...results.chartPPByConfidence.map((d) => d.reorderPoint)), Math.max(...results.chartPPByConfidence.map((d) => d.reorderPoint))]}
                    ticks={(() => {
                      const pts = results.chartPPByConfidence.map((d) => d.reorderPoint);
                      const min = Math.min(...pts);
                      const max = Math.max(...pts);
                      const ticks: number[] = [];
                      for (let i = Math.floor(min); i <= Math.ceil(max); i++) ticks.push(i);
                      return ticks;
                    })()}
                    tickFormatter={(v) => String(Math.round(Number(v)))}
                    stroke="#94a3b8"
                    tick={{ fill: "#e2e8f0", fontSize: 13 }}
                    label={{ value: "P. pedido (unid.)", angle: -90, position: "insideLeft", fill: "#e2e8f0", fontSize: 13 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#fff",
                      color: "#0f172a",
                      border: "1px solid #e2e8f0",
                      borderRadius: "12px",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                    }}
                    labelStyle={{ color: "#0f172a", fontWeight: "600", fontSize: 13 }}
                    itemStyle={{ color: "#0f172a" }}
                    formatter={(value: number) => [`${Number(value).toFixed(2)} unidades`, "Punto de pedido"]}
                    labelFormatter={(label) => `Confianza: ${label}%`}
                  />
                  <Line
                    type="monotone"
                    dataKey="reorderPoint"
                    name="Punto de pedido (unid.)"
                    stroke="#0284c7"
                    strokeWidth={3}
                    dot={{ fill: "#0284c7", strokeWidth: 2, r: 4 }}
                  />
                  <ReferenceLine x={80} stroke="#22c55e" strokeDasharray="4 4" strokeWidth={0.8} />
                  <ReferenceLine x={95} stroke="#eab308" strokeDasharray="4 4" strokeWidth={0.8} />
                  <ReferenceLine x={99.9} stroke="#ef4444" strokeDasharray="4 4" strokeWidth={0.8} />
                </LineChart>
              </ResponsiveContainer>
                </div>
              </div>
              <div
                className={`h-full shrink-0 border rounded-xl overflow-hidden flex flex-col bg-muted/30 transition-all duration-300 ease-out min-h-0 ${
                  showTableInModal ? "w-[276px] min-w-[228px] opacity-100" : "w-0 min-w-0 opacity-0 pointer-events-none overflow-hidden"
                }`}
              >
                <ScrollArea className="flex-1 min-h-0 h-full">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Confianza (%)</TableHead>
                        <TableHead className="text-right">P. pedido</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {results.chartPPByConfidence.map((r, i) => (
                        <TableRow key={i}>
                          <TableCell className="py-2">{r.confidence}%</TableCell>
                          <TableCell className="text-right py-2">{r.reorderPoint.toFixed(2)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </div>
              </div>
              )}
            </TabsContent>
            <TabsContent value="ns-confidence" className="flex-1 flex flex-col min-h-0 mt-5 data-[state=inactive]:hidden overflow-hidden">
              {results && (
              <div className="flex gap-4 overflow-hidden flex-1 min-h-0">
              <div className={`flex-1 flex flex-col overflow-hidden rounded-xl border bg-muted/30 p-4 transition-[flex] duration-300 ease-out min-w-0 min-h-0 ${!showTableInModal && "flex-none w-full"}`}>
                <div className="flex justify-center gap-6 shrink-0 mb-2 flex-wrap">
                  <span className="flex items-center gap-1.5 text-sm">
                    <span className="inline-block w-6 h-0.5 border-t-2 border-dashed border-[#22c55e]" aria-hidden />
                    <span className="text-[#22c55e] font-medium">Criticidad baja (80%)</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-sm">
                    <span className="inline-block w-6 h-0.5 border-t-2 border-dashed border-[#eab308]" aria-hidden />
                    <span className="text-[#eab308] font-medium">Criticidad media (95%)</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-sm">
                    <span className="inline-block w-6 h-0.5 border-t-2 border-dashed border-[#ef4444]" aria-hidden />
                    <span className="text-[#ef4444] font-medium">Criticidad alta (99,9%)</span>
                  </span>
                </div>
                <div className="flex-1 min-h-0 w-full" style={{ minHeight: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                <LineChart data={results.chartNSByConfidence} margin={{ top: 34, right: 80, left: 52, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                  <XAxis
                    dataKey="confidence"
                    type="number"
                    domain={[78, Math.max(...results.chartNSByConfidence.map((d) => d.confidence))]}
                    tickFormatter={(v) => `${Math.round(Number(v))}%`}
                    stroke="#94a3b8"
                    tick={{ fill: "#e2e8f0", fontSize: 13 }}
                    label={{ value: "Nivel de confianza (%)", position: "insideBottom", offset: -8, fill: "#e2e8f0", fontSize: 13 }}
                  />
                  <YAxis
                    domain={[Math.min(...results.chartNSByConfidence.map((d) => d.serviceLevel)), Math.max(...results.chartNSByConfidence.map((d) => d.serviceLevel))]}
                    tickFormatter={(v) => `${Math.round(Number(v))}%`}
                    stroke="#94a3b8"
                    tick={{ fill: "#e2e8f0", fontSize: 13 }}
                    label={{ value: "Nivel de servicio (%)", angle: -90, position: "insideLeft", fill: "#e2e8f0", fontSize: 13 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#fff",
                      color: "#0f172a",
                      border: "1px solid #e2e8f0",
                      borderRadius: "12px",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                    }}
                    labelStyle={{ color: "#0f172a", fontWeight: "600", fontSize: 13 }}
                    itemStyle={{ color: "#0f172a" }}
                    formatter={(value: number) => [`${Number(value).toFixed(2)}%`, "Nivel de servicio"]}
                    labelFormatter={(label) => `Confianza: ${label}%`}
                  />
                  <Line
                    type="monotone"
                    dataKey="serviceLevel"
                    name="Nivel de servicio (%)"
                    stroke="#0284c7"
                    strokeWidth={3}
                    dot={{ fill: "#0284c7", strokeWidth: 2, r: 4 }}
                  />
                  <ReferenceLine x={80} stroke="#22c55e" strokeDasharray="4 4" strokeWidth={0.8} />
                  <ReferenceLine x={95} stroke="#eab308" strokeDasharray="4 4" strokeWidth={0.8} />
                  <ReferenceLine x={99.9} stroke="#ef4444" strokeDasharray="4 4" strokeWidth={0.8} />
                </LineChart>
              </ResponsiveContainer>
                </div>
              </div>
              <div
                className={`h-full shrink-0 border rounded-xl overflow-hidden flex flex-col bg-muted/30 transition-all duration-300 ease-out min-h-0 ${
                  showTableInModal ? "w-[276px] min-w-[228px] opacity-100" : "w-0 min-w-0 opacity-0 pointer-events-none overflow-hidden"
                }`}
              >
                <ScrollArea className="flex-1 min-h-0 h-full">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Confianza (%)</TableHead>
                        <TableHead className="text-right">N. servicio %</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {results.chartNSByConfidence.map((r, i) => (
                        <TableRow key={i}>
                          <TableCell className="py-2">{r.confidence}%</TableCell>
                          <TableCell className="text-right py-2">{r.serviceLevel.toFixed(2)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </div>
              </div>
              )}
            </TabsContent>
            <TabsContent value="ns-leadtime" className="flex-1 flex flex-col min-h-0 mt-5 data-[state=inactive]:hidden overflow-hidden">
              {results && (
              <div className="flex gap-4 overflow-hidden flex-1 min-h-0">
              <div className={`flex-1 flex flex-col overflow-hidden rounded-xl border bg-muted/30 p-4 transition-[flex] duration-300 ease-out min-w-0 min-h-0 ${!showTableInModal && "flex-none w-full"}`}>
                <div className="flex-1 min-h-0 w-full" style={{ minHeight: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                <LineChart data={results.chartNSByLeadTime} margin={{ top: 10, right: 20, left: 10, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                  <XAxis
                    dataKey="days"
                    type="number"
                    domain={[Math.min(...results.chartNSByLeadTime.map((d) => d.days)), Math.max(...results.chartNSByLeadTime.map((d) => d.days))]}
                    tickFormatter={(v) => String(Math.round(Number(v)))}
                    stroke="#94a3b8"
                    tick={{ fill: "#e2e8f0", fontSize: 13 }}
                    label={{ value: "Tiempo de entrega (días)", position: "insideBottom", offset: -8, fill: "#e2e8f0", fontSize: 13 }}
                  />
                  <YAxis
                    domain={[Math.min(...results.chartNSByLeadTime.map((d) => d.serviceLevel)), Math.max(...results.chartNSByLeadTime.map((d) => d.serviceLevel))]}
                    tickFormatter={(v) => `${Math.round(Number(v))}%`}
                    stroke="#94a3b8"
                    tick={{ fill: "#e2e8f0", fontSize: 13 }}
                    label={{ value: "Nivel de servicio (%)", angle: -90, position: "insideLeft", fill: "#e2e8f0", fontSize: 13 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#fff",
                      color: "#0f172a",
                      border: "1px solid #e2e8f0",
                      borderRadius: "12px",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                    }}
                    labelStyle={{ color: "#0f172a", fontWeight: "600", fontSize: 13 }}
                    itemStyle={{ color: "#0f172a" }}
                    formatter={(value: number) => [`${Number(value).toFixed(2)}%`, "Nivel de servicio"]}
                    labelFormatter={(label) => `Tiempo de entrega: ${Math.round(Number(label))} días`}
                  />
                  <Line
                    type="monotone"
                    dataKey="serviceLevel"
                    name="Nivel de servicio (%)"
                    stroke="#0284c7"
                    strokeWidth={3}
                    dot={{ fill: "#0284c7", strokeWidth: 2, r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
                </div>
              </div>
              <div
                className={`h-full shrink-0 border rounded-xl overflow-hidden flex flex-col bg-muted/30 transition-all duration-300 ease-out min-h-0 ${
                  showTableInModal ? "w-[276px] min-w-[228px] opacity-100" : "w-0 min-w-0 opacity-0 pointer-events-none overflow-hidden"
                }`}
              >
                <ScrollArea className="flex-1 min-h-0 h-full">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Días</TableHead>
                        <TableHead className="text-right">N. servicio %</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {results.chartNSByLeadTime.map((r, i) => (
                        <TableRow key={i}>
                          <TableCell className="py-2">{Math.round(r.days)}</TableCell>
                          <TableCell className="text-right py-2">{r.serviceLevel.toFixed(2)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </div>
              </div>
              )}
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  );
}
