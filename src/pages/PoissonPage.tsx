import { useState, useEffect } from "react";
import { Trash2, FileText, Zap, Activity, Sparkles, BarChart3, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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
import { useToast } from "@/hooks/use-toast";
import { useApp } from "@/context/AppContext";
import { calculatePoisson } from "@/lib/calculations";
import { exportPoissonToPdf } from "@/lib/exportPdf";
import { exportPoissonTableToCsv } from "@/lib/exportCsv";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";

const exampleData = {
  partsOperating: 6,
  mttf: 12000,
  leadTimeDays: 30,
  consequence: "alta" as const, // Paraliza totalmente
};

export default function PoissonPage() {
  const { toast: toastHook } = useToast();
  const { currentCriticalityBajaRotacion, setCurrentCriticalityBajaRotacion, poissonData, setPoissonData } = useApp();

  const [partsOperating, setPartsOperating] = useState<number>(0);
  const [mttf, setMttf] = useState<number>(0);
  const [leadTimeDays, setLeadTimeDays] = useState<number>(0);
  const [consequence, setConsequence] = useState<"alta" | "media" | "baja">("media");
  const [results, setResults] = useState<ReturnType<typeof calculatePoisson> | null>(null);

  const [modalOpen, setModalOpen] = useState<"chart" | "table" | null>(null);
  const [showTableInModalChart, setShowTableInModalChart] = useState(false);

  // Restaurar valores guardados al volver a la página
  useEffect(() => {
    if (!poissonData) return;
    setPartsOperating(poissonData.partsOperating);
    setMttf(poissonData.mttf);
    setLeadTimeDays(poissonData.leadTimeDays);
    setConsequence(poissonData.consequence);
  }, [poissonData]);

  const loadExample = () => {
    setPartsOperating(exampleData.partsOperating);
    setMttf(exampleData.mttf);
    setLeadTimeDays(exampleData.leadTimeDays);
    setConsequence(exampleData.consequence);
  };

  const clearData = () => {
    setPartsOperating(0);
    setMttf(0);
    setLeadTimeDays(0);
    setConsequence("media");
    setResults(null);
    setCurrentCriticalityBajaRotacion(null);
    setPoissonData(null);
  };

  const canShowResults = () =>
    partsOperating > 0 && mttf > 0 && leadTimeDays > 0;

  // Calcular resultados automáticamente cuando los datos están completos (como PDP)
  useEffect(() => {
    if (!canShowResults()) {
      setResults(null);
      return;
    }
    const calculated = calculatePoisson(
      partsOperating,
      mttf,
      leadTimeDays,
      consequence
    );
    setResults(calculated);
    setCurrentCriticalityBajaRotacion(consequence);
    setPoissonData({
      partsOperating,
      mttf,
      leadTimeDays,
      consequence,
      step: 3,
    });
  }, [partsOperating, mttf, leadTimeDays, consequence, toastHook]);

  return (
    <div className="h-full min-h-0 flex flex-col bg-zinc-900 text-zinc-100 rounded-2xl overflow-hidden">
      {/* Título — misma estructura que Alta rotación: fila 1 título + badges, fila 2 botones con línea */}
      <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-zinc-800 to-zinc-900 border-b border-orange-500/20 px-6 py-4 max-wide:px-4 max-wide:py-3">
        <div className="relative flex flex-wrap items-center justify-between gap-4 gap-y-2">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-500/20 border border-orange-500/40">
              <Zap className="h-6 w-6 text-orange-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Materiales de Baja Rotación</h1>
              <p className="text-sm text-zinc-400">Modelo Poisson para repuestos con demanda intermitente</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <div
              className={`shrink-0 min-w-[220px] rounded-xl px-4 py-2.5 max-wide:px-3 max-wide:py-2 font-bold text-sm max-wide:text-xs uppercase tracking-wide text-center ${
                currentCriticalityBajaRotacion === "alta"
                  ? "bg-red-600/90 text-red-100"
                  : currentCriticalityBajaRotacion === "media"
                    ? "bg-amber-600/90 text-amber-100"
                    : currentCriticalityBajaRotacion === "baja"
                      ? "bg-emerald-600/90 text-emerald-100"
                      : "bg-zinc-600/80 text-zinc-400"
              }`}
            >
              Criticidad del artículo: {currentCriticalityBajaRotacion === "alta" ? "Alta" : currentCriticalityBajaRotacion === "media" ? "Media" : currentCriticalityBajaRotacion === "baja" ? "Baja" : "—"}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end mt-3 pt-3 border-t border-zinc-700/50">
            <Button
              variant="outline"
              size="sm"
              className="border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/20 hover:border-emerald-500/50"
              onClick={loadExample}
            >
              <Sparkles className="h-4 w-4 mr-1.5" />
              Cargar ejemplo
            </Button>
            <Button variant="outline" size="sm" className="border-red-500/40 text-red-400 hover:bg-red-500/20 hover:border-red-500/40" onClick={clearData}>
              <Trash2 className="h-4 w-4 mr-1.5" />
              Borrar Datos
            </Button>
            </div>
      </div>

      {/* Layout 70% | 30%; debajo 1600px se apila */}
      <div className="flex-1 min-h-0 flex overflow-hidden max-wide:flex-col">
        {/* Izquierda: 70% */}
        <div className="w-[70%] max-wide:w-full min-w-0 flex flex-col border-r border-zinc-700/50 max-wide:border-r-0 max-wide:border-b max-wide:border-zinc-700/50">
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden px-4 py-3 max-wide:px-3 max-wide:py-2">
            <div className="flex-1 min-h-0 rounded-xl border border-zinc-600/50 bg-zinc-800/60 overflow-hidden flex flex-col p-4 max-wide:p-3">
              <div className="flex flex-col gap-5 max-wide:gap-3 min-h-0 flex-1 text-base max-wide:text-sm">
                {/* Parámetros+Tiempo | Consecuencia | Criticidad; debajo 1280px se apilan */}
                <div className="flex gap-4 max-wide:gap-3 max-xl:flex-col flex-1 min-h-0">
                  {/* Columna 1: Parámetros del equipo + Tiempo de entrega */}
                  <section className="flex-1 min-w-0 flex flex-col min-h-0 gap-4">
                    <div className="shrink-0">
                      <h2 className="text-sm font-semibold text-orange-200/90 mb-2">Parámetros del equipo</h2>
                      <div className="rounded-xl border border-zinc-600/50 bg-zinc-800/80 p-3 space-y-3">
                        <div className="flex flex-col gap-1.5">
                          <Label htmlFor="parts" className="text-xs font-medium text-zinc-400">Partes iguales operando (N)</Label>
                          <Input
                            id="parts"
                            type="number"
                            min="1"
                            value={partsOperating || ""}
                            onChange={(e) => setPartsOperating(parseFloat(e.target.value) || 0)}
                            className="h-10 font-mono text-base bg-zinc-800 border-zinc-600 text-white focus:border-orange-500 rounded-lg px-2.5"
                            placeholder="5"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <Label htmlFor="mttf" className="text-xs font-medium text-zinc-400">MTTF (horas)</Label>
                          <Input
                            id="mttf"
                            type="number"
                            min="1"
                            value={mttf || ""}
                            onChange={(e) => setMttf(parseFloat(e.target.value) || 0)}
                            className="h-10 font-mono text-base bg-zinc-800 border-zinc-600 text-white focus:border-orange-500 rounded-lg px-2.5"
                            placeholder="8760"
                          />
                          <p className="text-xs text-zinc-500">Tiempo medio entre fallas</p>
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0">
                      <h2 className="text-sm font-semibold text-orange-200/90 mb-2">Tiempo de entrega</h2>
                      <div className="rounded-xl border border-zinc-600/50 bg-zinc-800/80 p-3">
                        <div className="flex items-center gap-2">
                          <Input
                            id="leadtime"
                            type="number"
                            min="1"
                            value={leadTimeDays || ""}
                            onChange={(e) => setLeadTimeDays(parseFloat(e.target.value) || 0)}
                            className="h-10 font-mono text-base flex-1 min-w-0 bg-zinc-800 border-zinc-600 text-white focus:border-orange-500 rounded-lg px-2.5"
                            placeholder="30"
                          />
                          <span className="text-sm font-medium text-zinc-500 shrink-0">días</span>
                        </div>
                        <p className="text-xs text-zinc-500 mt-1.5">Días desde el pedido hasta que llega el repuesto.</p>
                      </div>
                    </div>
                  </section>

                  {/* Columna 2: Consecuencia (radio) — estilo PDP */}
                  <section className="flex-1 min-w-0 flex flex-col min-h-0">
                    <h2 className="text-sm font-semibold text-orange-200/90 mb-1 shrink-0">Consecuencia</h2>
                    <RadioGroup value={consequence} onValueChange={(v) => setConsequence(v as typeof consequence)} className="flex flex-col gap-3 flex-1 min-h-0 min-w-0">
                      <Label htmlFor="poisson-conseq-baja" className="flex flex-1 min-h-[52px] items-center gap-3 rounded-lg border border-zinc-600/50 bg-zinc-800/80 px-4 py-3 cursor-pointer hover:bg-zinc-700/50 has-[:checked]:border-orange-500/50 has-[:checked]:bg-orange-500/10">
                        <RadioGroupItem id="poisson-conseq-baja" value="baja" className="shrink-0 h-4 w-4 border-orange-500/50 text-orange-500" />
                        <div className="min-w-0">
                          <span className="font-medium text-zinc-200 block text-base leading-tight">No afecta la producción</span>
                          <span className="text-xs text-zinc-500">80% confianza</span>
                        </div>
                      </Label>
                      <Label htmlFor="poisson-conseq-media" className="flex flex-1 min-h-[52px] items-center gap-3 rounded-lg border border-zinc-600/50 bg-zinc-800/80 px-4 py-3 cursor-pointer hover:bg-zinc-700/50 has-[:checked]:border-orange-500/50 has-[:checked]:bg-orange-500/10">
                        <RadioGroupItem id="poisson-conseq-media" value="media" className="shrink-0 h-4 w-4 border-orange-500/50 text-orange-500" />
                        <div className="min-w-0">
                          <span className="font-medium text-zinc-200 block text-base leading-tight">Afecta parcialmente</span>
                          <span className="text-xs text-zinc-500">90% confianza</span>
                        </div>
                      </Label>
                      <Label htmlFor="poisson-conseq-alta" className="flex flex-1 min-h-[52px] items-center gap-3 rounded-lg border border-zinc-600/50 bg-zinc-800/80 px-4 py-3 cursor-pointer hover:bg-zinc-700/50 has-[:checked]:border-orange-500/50 has-[:checked]:bg-orange-500/10">
                        <RadioGroupItem id="poisson-conseq-alta" value="alta" className="shrink-0 h-4 w-4 border-orange-500/50 text-orange-500" />
                        <div className="min-w-0">
                          <span className="font-medium text-zinc-200 block text-base leading-tight">Paraliza la producción</span>
                          <span className="text-xs text-zinc-500">99% confianza</span>
                        </div>
                      </Label>
                    </RadioGroup>
                  </section>

                  {/* Columna 3: Criticidad del artículo — cuadro grande como PDP */}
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

        {/* Derecha: 30%; debajo 1600px ancho completo */}
        <div className="w-[30%] max-wide:w-full min-w-0 flex flex-col overflow-hidden px-4 py-3 max-wide:px-3 max-wide:py-2 max-wide:min-h-[260px]">
          <div className="flex-1 min-h-0 rounded-xl border border-zinc-600/50 bg-zinc-800/60 overflow-hidden flex flex-col">
            <div className="shrink-0 px-4 py-2.5 border-b border-zinc-600/50">
              <h3 className="text-sm font-semibold text-orange-200/90">Resultados</h3>
            </div>
            <div className="flex-1 min-h-0 overflow-auto p-4 flex flex-col min-w-0">
              {results ? (
                <div className="flex flex-row flex-nowrap gap-4 items-stretch min-w-0 w-full">
                  {/* Columna 1: Stock Mínimo y Stock Máximo reparten altura para igualar a Detalles; luego botón */}
                  <div className="flex flex-col gap-2 w-1/2 min-w-0 shrink-0 overflow-hidden">
                    <div className="flex flex-1 min-h-0 flex-col gap-2">
                      <div className="bg-gradient-to-br from-orange-600 to-orange-700 rounded-xl px-4 py-3 text-white flex flex-row items-center justify-between gap-3 flex-1 min-h-0">
                        <p className="text-sm font-medium text-orange-100">Stock Mínimo</p>
                        <p className="text-2xl font-bold tabular-nums">{results.stockMin} <span className="text-sm text-orange-100 font-medium">pzas</span></p>
                      </div>
                      <div className="bg-gradient-to-br from-amber-600 to-amber-700 rounded-xl px-4 py-3 text-white flex flex-row items-center justify-between gap-3 flex-1 min-h-0">
                        <p className="text-sm font-medium text-amber-100">Stock Máximo</p>
                        <p className="text-2xl font-bold tabular-nums">{results.stockMax} <span className="text-sm text-amber-100 font-medium">pzas</span></p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" className="w-full rounded-lg text-sm h-9 justify-start border-zinc-600 text-zinc-300 hover:bg-orange-500/20 shrink-0" onClick={() => setModalOpen("chart")}>
                      <BarChart3 className="h-4 w-4 mr-2 shrink-0" /> Gráfico de curva de confianza
                    </Button>
                  </div>
                  {/* Columna 2: Detalles y botón */}
                  <div className="flex flex-col gap-2 w-1/2 min-w-0 shrink-0 overflow-hidden">
                    <div className="rounded-xl p-3 border border-zinc-600/50 bg-zinc-800/80 text-sm space-y-1.5 shrink-0">
                      <p className="font-semibold text-orange-200/90 text-sm mb-1.5">Detalles</p>
                      <div className="flex justify-between text-white"><span className="text-zinc-300">Confianza deseada</span><span className="font-mono">{results.targetConfidence}%</span></div>
                      <div className="flex justify-between text-white"><span className="text-zinc-300">Confianza real</span><span className="font-mono">{results.actualConfidence.toFixed(2)}%</span></div>
                      <div className="flex justify-between text-white"><span className="text-zinc-300">Lambda (λ)</span><span className="font-mono">{results.lambda}</span></div>
                    </div>
                    <Button variant="outline" size="sm" className="w-full rounded-lg text-sm h-9 justify-start border-zinc-600 text-zinc-300 hover:bg-orange-500/20 shrink-0" onClick={() => setModalOpen("table")}>
                      <FileText className="h-4 w-4 mr-2 shrink-0" /> Tabla probabilidades
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-center py-8 px-2">
                  <Activity className="h-10 w-10 text-zinc-600 mb-3" />
                  <p className="text-sm text-zinc-500">Completá los datos para ver los resultados.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal: Curva de confianza — mismo tamaño que PDP, Ver tabla + Descargar */}
      <Dialog open={modalOpen === "chart"} onOpenChange={(open) => { if (!open) { setModalOpen(null); setShowTableInModalChart(false); } }}>
        <DialogContent className="!max-w-[1400px] w-[96vw] max-h-[720px] h-[min(720px,82vh)] flex flex-col rounded-2xl pb-6 overflow-hidden">
          <DialogHeader>
            <DialogTitle>Curva de Nivel de Confianza</DialogTitle>
            {results && (
              <div className="flex items-center gap-2 pt-2">
                <Button
                  variant={showTableInModalChart ? "secondary" : "outline"}
                  size="sm"
                  className="rounded-xl"
                  onClick={() => setShowTableInModalChart((v) => !v)}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Ver tabla
                </Button>
              </div>
            )}
          </DialogHeader>
          {results && (
            <div className="flex gap-4 flex-1 min-h-0 overflow-hidden">
              <div className={`flex-1 flex flex-col overflow-hidden rounded-xl border bg-muted/30 p-4 min-w-0 min-h-0 ${!showTableInModalChart && "flex-none w-full"}`}>
                <div className="flex-1 min-h-0 w-full flex flex-col" style={{ minHeight: 0 }}>
                  <div className="flex justify-center gap-6 shrink-0 mb-2 flex-wrap">
                    <span className="flex items-center gap-1.5 text-sm">
                      <span className="inline-block w-6 h-0.5 border-t-2 border-dashed border-[#dc2626]" aria-hidden />
                      <span className="text-[#dc2626] font-medium">Objetivo {results.targetConfidence}%</span>
                    </span>
                  </div>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={results.table} margin={{ top: 10, right: 20, left: 20, bottom: 20 }}>
                      <defs>
                        <linearGradient id="colorPoissonModal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0284c7" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                      <XAxis
                        dataKey="stock"
                        stroke="#94a3b8"
                        tick={{ fill: "#e2e8f0", fontSize: 13 }}
                        label={{ value: "Nº de repuestos en stock", position: "insideBottom", offset: -8, fill: "#e2e8f0", fontSize: 13 }}
                      />
                      <YAxis
                        domain={[0, 100]}
                        stroke="#94a3b8"
                        tick={{ fill: "#e2e8f0", fontSize: 13 }}
                        tickFormatter={(v) => `${v}%`}
                        label={{ value: "Nivel de confianza (%)", angle: -90, position: "insideLeft", fill: "#e2e8f0", fontSize: 13 }}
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
                        formatter={(value: number) => [`${Number(value).toFixed(2)}%`, "Confianza"]}
                        labelFormatter={(label) => `Stock: ${label} repuestos`}
                      />
                      <ReferenceLine
                        y={results.targetConfidence}
                        stroke="#dc2626"
                        strokeDasharray="4 4"
                        strokeWidth={0.8}
                      />
                      <Line
                        type="monotone"
                        dataKey="confidence"
                        name="Confianza (%)"
                        stroke="#0284c7"
                        strokeWidth={3}
                        dot={{ fill: "#0284c7", strokeWidth: 2, r: 4 }}
                        fill="url(#colorPoissonModal)"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className={`h-full shrink-0 border rounded-xl overflow-hidden flex flex-col bg-muted/30 min-h-0 ${showTableInModalChart ? "w-[380px] min-w-[320px] opacity-100" : "w-0 min-w-0 opacity-0 pointer-events-none overflow-hidden"}`}>
                <ScrollArea className="flex-1 min-h-0 h-full">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nº Repuestos</TableHead>
                        <TableHead className="text-right">Confianza (%)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {results.table.map((row) => (
                        <TableRow key={row.stock} className={row.stock === results.stockMin ? "bg-primary/20 font-semibold" : ""}>
                          <TableCell className="font-mono">{row.stock}</TableCell>
                          <TableCell className="font-mono text-right">{row.confidence.toFixed(2)}%</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal: Tabla de probabilidades */}
      <Dialog open={modalOpen === "table"} onOpenChange={(open) => !open && setModalOpen(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <div className="flex items-center justify-between pr-8">
              <DialogTitle>Tabla de Probabilidades</DialogTitle>
              {results && (
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-lg"
                  onClick={() => {
                    exportPoissonTableToCsv(results.table);
                  }}
                >
                  <Download className="h-4 w-4 mr-2" />
                  CSV
                </Button>
              )}
            </div>
          </DialogHeader>
          {results && (
            <div className="max-h-[60vh] overflow-auto rounded-xl border border-border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="font-bold text-foreground">Nº Repuestos</TableHead>
                    <TableHead className="font-bold text-foreground text-right">Nivel de Confianza (%)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {results.table.slice(0, 20).map((row) => (
                    <TableRow
                      key={row.stock}
                      className={
                        row.stock === results.stockMin
                          ? "bg-primary/20 font-semibold"
                          : "hover:bg-muted/50"
                      }
                    >
                      <TableCell className="font-mono">{row.stock}</TableCell>
                      <TableCell className="font-mono text-right">{row.confidence.toFixed(2)}%</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
