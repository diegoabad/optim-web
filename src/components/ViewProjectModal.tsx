import { useState, useMemo, useEffect } from "react";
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
import { TrendingUp, Zap, Calculator, BarChart3, FileText, Pencil, Check, X } from "lucide-react";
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
  ReferenceLine,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fetchJson } from "@/lib/api";
import { generateDemandChartData, generateCEPChartData } from "@/lib/calculations";
import { useToast } from "@/hooks/use-toast";

export interface ProjectForView {
  id: number;
  name: string;
  type: "pdp" | "poisson" | "cep";
  payload: Record<string, unknown>;
}

const monthsShort = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

export function ViewProjectModal({
  project,
  open,
  onOpenChange,
  onRename,
}: {
  project: ProjectForView | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRename?: (projectId: number, newName: string) => void;
}) {
  const [selectedChartId, setSelectedChartId] = useState<string>("");
  const [showTableInModal, setShowTableInModal] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const { toast } = useToast();

  const startEditingName = () => {
    if (project) {
      setEditedName(project.name);
      setIsEditingName(true);
    }
  };
  const cancelEditingName = () => {
    setIsEditingName(false);
    setEditedName("");
  };
  const saveName = async () => {
    if (!project || editedName.trim() === "" || editedName.trim() === project.name) {
      cancelEditingName();
      return;
    }
    setSavingName(true);
    try {
      await fetchJson(`/api/projects/${project.id}`, {
        method: "PATCH",
        body: JSON.stringify({ name: editedName.trim() }),
      });
      toast({ title: "Nombre actualizado." });
      onRename?.(project.id, editedName.trim());
      setIsEditingName(false);
      setEditedName("");
    } catch (err) {
      toast({ title: err instanceof Error ? err.message : "Error al renombrar", variant: "destructive" });
    } finally {
      setSavingName(false);
    }
  };

  const chartOptions = useMemo(() => {
    if (!project) return [];
    const pl = project.payload as Record<string, unknown>;
    const results = pl.results as Record<string, unknown> | undefined;
    const type = project.type;
    if (type === "pdp") {
      const opts: { id: string; label: string }[] = [];
      if ((pl.monthlyDemand as number[] | undefined)?.length === 12) {
        opts.push({ id: "demand", label: "Demanda mensual" });
        opts.push({ id: "trend", label: "Tendencia" });
      }
      if ((results?.chartPPByConfidence as unknown[] | undefined)?.length) opts.push({ id: "pp-confidence", label: "Punto de pedido vs Confianza" });
      if ((results?.chartNSByConfidence as unknown[] | undefined)?.length) opts.push({ id: "ns-confidence", label: "Nivel de servicio vs Confianza" });
      if ((results?.chartNSByLeadTime as unknown[] | undefined)?.length) opts.push({ id: "ns-leadtime", label: "Nivel de servicio vs Tiempo de entrega" });
      const cep = pl.cep as Record<string, unknown> | undefined;
      if (cep?.results && cep.annualDemand != null && cep.orderCost != null && cep.holdingCostPerUnit != null)
        opts.push({ id: "cep-costs", label: "CEP: Curva de costos totales" });
      return opts;
    }
    if (type === "poisson" && (results?.table as unknown[] | undefined)?.length)
      return [{ id: "curve", label: "Curva de nivel de confianza" }];
    if (type === "cep" && results && pl.annualDemand != null && pl.orderCost != null && pl.holdingCostPerUnit != null)
      return [{ id: "costs", label: "Curva de costos totales" }];
    return [];
  }, [project]);

  const effectiveChartId = chartOptions.length > 0 && (!selectedChartId || !chartOptions.some((o) => o.id === selectedChartId))
    ? chartOptions[0].id
    : selectedChartId;

  useEffect(() => {
    if (!open || !project) {
      setIsEditingName(false);
      setEditedName("");
    }
  }, [open, project?.id]);

  if (!project) return null;

  const pl = project.payload as Record<string, unknown>;
  const results = pl.results as Record<string, unknown> | undefined;
  const type = project.type;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!max-w-[1400px] w-[96vw] max-h-[720px] h-[min(720px,82vh)] flex flex-col rounded-2xl pb-6">
        <DialogHeader>
          {isEditingName ? (
            <div className="flex items-center gap-2 pr-8 max-w-[50%]">
              <Input
                value={editedName}
                onChange={(e) => setEditedName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && saveName()}
                className="text-lg font-semibold h-9 flex-1 min-w-0"
                placeholder="Nombre del proyecto"
                autoFocus
              />
              <Button variant="ghost" size="icon" className="shrink-0 h-9 w-9" onClick={saveName} disabled={savingName || !editedName.trim()}>
                <Check className="h-4 w-4 text-green-600" />
              </Button>
              <Button variant="ghost" size="icon" className="shrink-0 h-9 w-9" onClick={cancelEditingName} disabled={savingName}>
                <X className="h-4 w-4 text-red-600" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 pr-8">
              <DialogTitle className="pr-0">{project.name}</DialogTitle>
              <Button variant="ghost" size="icon" className="shrink-0 h-8 w-8" onClick={startEditingName} title="Renombrar">
                <Pencil className="h-4 w-4" />
              </Button>
            </div>
          )}
        </DialogHeader>
        <Tabs defaultValue="resultados" className="flex-1 flex flex-col min-h-0">
          <TabsList className="grid w-full grid-cols-3 shrink-0">
            <TabsTrigger value="resultados">Resultados</TabsTrigger>
            <TabsTrigger value="datos">Datos ingresados</TabsTrigger>
            <TabsTrigger value="graficos">Gráficos</TabsTrigger>
          </TabsList>
          <ScrollArea className="flex-1 min-h-0 mt-4 pb-2">
            <TabsContent value="resultados" className="mt-0 space-y-5">
              {pl.repuestoName && (
                <div className="rounded-xl bg-muted/60 border border-border px-4 py-2 text-sm">
                  <span className="text-muted-foreground">Vinculado a repuesto: </span>
                  <span className="font-medium">{String(pl.repuestoName)}</span>
                </div>
              )}
              {type === "pdp" && results && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="rounded-2xl bg-blue-500/15 border-2 border-blue-500/40 p-6">
                      <p className="text-base font-medium text-muted-foreground mb-1">Punto de Pedido</p>
                      <p className="text-4xl font-bold tracking-tight">{Number(results.reorderPoint)} <span className="text-lg font-semibold text-muted-foreground">piezas</span></p>
                    </div>
                    <div className="rounded-2xl bg-green-500/15 border-2 border-green-500/40 p-6">
                      <p className="text-base font-medium text-muted-foreground mb-1">Nivel de Servicio</p>
                      <p className="text-4xl font-bold tracking-tight">{Number(results.serviceLevel)} <span className="text-lg font-semibold text-muted-foreground">%</span></p>
                    </div>
                  </div>
                  <div className="rounded-2xl bg-muted/50 border border-border p-6">
                    <p className="text-base font-semibold mb-4">Detalles del cálculo</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm text-muted-foreground">Nivel de confianza</span>
                        <span className="text-xl font-semibold font-mono">{Number(results.confidenceLevel)}%</span>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm text-muted-foreground">Stock de seguridad</span>
                        <span className="text-xl font-semibold font-mono">{Number(results.safetyStock)} pzas</span>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm text-muted-foreground">Demanda diaria prom.</span>
                        <span className="text-xl font-semibold font-mono">{Number(results.averageDailyDemand)}</span>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm text-muted-foreground">Tiempo entrega prom.</span>
                        <span className="text-xl font-semibold font-mono">{Number(results.averageLeadTime)} días</span>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm text-muted-foreground">Criticidad</span>
                        <span className="text-xl font-semibold capitalize">
                          {(results.criticality != null || (results as Record<string, unknown>).criticality != null)
                            ? String((results as Record<string, unknown>).criticality ?? results.criticality ?? "—")
                            : "—"}
                        </span>
                      </div>
                    </div>
                  </div>
                </>
              )}
              {type === "pdp" && (() => {
                const cep = pl.cep as Record<string, unknown> | undefined;
                const cepResults = cep?.results as Record<string, unknown> | undefined;
                if (!cepResults || cep?.annualDemand == null) return null;
                return (
                  <div className="mt-8 pt-8 border-t border-border">
                    <p className="text-base font-semibold text-muted-foreground mb-4">Cantidad Económica de Pedido (desde CEP)</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                      <div className="rounded-2xl bg-violet-500/15 border-2 border-violet-500/40 p-6 sm:col-span-2">
                        <p className="text-base font-medium text-muted-foreground mb-1">Cantidad Óptima (CEP)</p>
                        <p className="text-4xl font-bold tracking-tight">{Number(cepResults.eoq)} <span className="text-lg font-semibold text-muted-foreground">unidades</span></p>
                      </div>
                      <div className="rounded-2xl bg-muted/50 border border-border p-6 flex flex-col justify-center">
                        <p className="text-base font-medium text-muted-foreground mb-1">Pedidos por año</p>
                        <p className="text-3xl font-bold font-mono">{Number(cepResults.ordersPerYear)}</p>
                        <p className="text-sm text-muted-foreground mt-2">Días entre pedidos: <span className="font-semibold">{Number(cepResults.daysBetweenOrders)}</span></p>
                      </div>
                    </div>
                    <div className="rounded-2xl bg-muted/50 border border-border p-6 mt-5">
                      <p className="text-base font-semibold mb-4">Desglose de costos anuales (CEP)</p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-sm text-muted-foreground">Costo de ordenar</span>
                          <span className="text-2xl font-bold font-mono">${Number(cepResults.totalOrderingCost).toLocaleString("es-AR", { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <span className="text-sm text-muted-foreground">Costo de almacenamiento</span>
                          <span className="text-2xl font-bold font-mono">${Number(cepResults.totalHoldingCost).toLocaleString("es-AR", { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex flex-col gap-0.5 rounded-xl bg-violet-500/10 border border-violet-500/30 p-4">
                          <span className="text-sm font-medium text-muted-foreground">Costo total anual</span>
                          <span className="text-2xl font-bold font-mono">${Number(cepResults.totalCost).toLocaleString("es-AR", { minimumFractionDigits: 2 })}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
              {type === "poisson" && results && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    <div className="rounded-2xl bg-amber-500/15 border-2 border-amber-500/40 p-6">
                      <p className="text-base font-medium text-muted-foreground mb-1">Confianza deseada</p>
                      <p className="text-3xl font-bold tracking-tight">{Number(results.targetConfidence)}%</p>
                    </div>
                    <div className="rounded-2xl bg-muted/60 border border-border p-6">
                      <p className="text-base font-medium text-muted-foreground mb-1">Confianza real</p>
                      <p className="text-3xl font-bold tracking-tight font-mono">{Number((results.actualConfidence as number)?.toFixed?.(2) ?? results.actualConfidence)}%</p>
                    </div>
                    <div className="rounded-2xl bg-blue-500/15 border-2 border-blue-500/40 p-6">
                      <p className="text-base font-medium text-muted-foreground mb-1">Stock Mínimo</p>
                      <p className="text-3xl font-bold tracking-tight">{Number(results.stockMin)} <span className="text-base text-muted-foreground">pzas</span></p>
                    </div>
                    <div className="rounded-2xl bg-green-500/15 border-2 border-green-500/40 p-6">
                      <p className="text-base font-medium text-muted-foreground mb-1">Stock Máximo</p>
                      <p className="text-3xl font-bold tracking-tight">{Number(results.stockMax)} <span className="text-base text-muted-foreground">pzas</span></p>
                    </div>
                  </div>
                  <div className="rounded-2xl bg-muted/50 border border-border p-6 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground mb-0.5">Parámetro Lambda (λ)</p>
                      <p className="text-2xl font-bold font-mono">{Number(results.lambda)}</p>
                    </div>
                    {(results.criticality != null || (results as Record<string, unknown>).criticality != null) && (
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground mb-0.5">Criticidad</p>
                        <p className="text-lg font-semibold capitalize">{String((results as Record<string, unknown>).criticality ?? results.criticality ?? "—")}</p>
                      </div>
                    )}
                  </div>
                </>
              )}
              {type === "cep" && results && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <div className="rounded-2xl bg-violet-500/15 border-2 border-violet-500/40 p-6 sm:col-span-2">
                      <p className="text-base font-medium text-muted-foreground mb-1">Cantidad Económica de Pedido (CEP)</p>
                      <p className="text-4xl font-bold tracking-tight">{Number(results.eoq)} <span className="text-lg font-semibold text-muted-foreground">unidades</span></p>
                    </div>
                    <div className="rounded-2xl bg-muted/50 border border-border p-6 flex flex-col justify-center">
                      <p className="text-base font-medium text-muted-foreground mb-1">Pedidos por año</p>
                      <p className="text-3xl font-bold font-mono">{Number(results.ordersPerYear)}</p>
                      <p className="text-sm text-muted-foreground mt-2">Días entre pedidos: <span className="font-semibold">{Number(results.daysBetweenOrders)}</span></p>
                    </div>
                  </div>
                  <div className="rounded-2xl bg-muted/50 border border-border p-6">
                    <p className="text-base font-semibold mb-4">Desglose de costos anuales</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm text-muted-foreground">Costo de ordenar</span>
                        <span className="text-2xl font-bold font-mono">${Number(results.totalOrderingCost).toLocaleString("es-AR", { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm text-muted-foreground">Costo de almacenamiento</span>
                        <span className="text-2xl font-bold font-mono">${Number(results.totalHoldingCost).toLocaleString("es-AR", { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex flex-col gap-0.5 rounded-xl bg-violet-500/10 border border-violet-500/30 p-4">
                        <span className="text-sm font-medium text-muted-foreground">Costo total anual</span>
                        <span className="text-2xl font-bold font-mono">${Number(results.totalCost).toLocaleString("es-AR", { minimumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </TabsContent>

            <TabsContent value="datos" className="mt-0">
              <div className="space-y-6">
                {type === "pdp" && (
                  <>
                    <section className="rounded-2xl bg-muted/40 border border-border p-6">
                      <h4 className="text-base font-semibold mb-4">Demanda mensual (unidades)</h4>
                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                        {(pl.monthlyDemand as number[] | undefined)?.map((v, i) => (
                          <div key={i} className="rounded-xl bg-background border border-border px-3 py-3 text-center">
                            <p className="text-xs text-muted-foreground mb-0.5">{monthsShort[i]}</p>
                            <p className="text-lg font-bold font-mono">{v}</p>
                          </div>
                        ))}
                      </div>
                    </section>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      <section className="rounded-2xl bg-muted/40 border border-border p-5">
                        <h4 className="text-sm font-medium text-muted-foreground mb-2">Tiempos de entrega (días)</h4>
                        <p className="text-xl font-semibold font-mono">{(pl.deliveryTimesDays as number[] | undefined)?.join(", ") ?? "—"}</p>
                      </section>
                      <section className="rounded-2xl bg-muted/40 border border-border p-5">
                        <h4 className="text-sm font-medium text-muted-foreground mb-2">Cantidad por pedido</h4>
                        <p className="text-xl font-semibold font-mono">{Number(pl.orderQuantityPerOrder) ?? "—"} <span className="text-sm text-muted-foreground">unid.</span></p>
                      </section>
                      <section className="rounded-2xl bg-muted/40 border border-border p-5">
                        <h4 className="text-sm font-medium text-muted-foreground mb-2">Consecuencia</h4>
                        <p className="text-xl font-semibold capitalize">{String(pl.consequence ?? "—")}</p>
                      </section>
                    </div>
                    {(pl.cep as Record<string, unknown> | undefined)?.annualDemand != null && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mt-6 pt-6 border-t border-border">
                        <h4 className="text-base font-semibold col-span-full text-muted-foreground">Cantidad Económica (CEP)</h4>
                        <section className="rounded-2xl bg-muted/40 border border-border p-6">
                          <h4 className="text-sm font-medium text-muted-foreground mb-2">Demanda anual</h4>
                          <p className="text-3xl font-bold font-mono">{Number((pl.cep as Record<string, unknown>).annualDemand)?.toLocaleString() ?? "—"} <span className="text-base text-muted-foreground">unid.</span></p>
                        </section>
                        <section className="rounded-2xl bg-muted/40 border border-border p-6">
                          <h4 className="text-sm font-medium text-muted-foreground mb-2">Costo por pedido</h4>
                          <p className="text-3xl font-bold font-mono">${Number((pl.cep as Record<string, unknown>).orderCost)?.toLocaleString("es-AR", { minimumFractionDigits: 2 }) ?? "—"}</p>
                        </section>
                        <section className="rounded-2xl bg-muted/40 border border-border p-6">
                          <h4 className="text-sm font-medium text-muted-foreground mb-2">Costo almacenamiento por unidad</h4>
                          <p className="text-3xl font-bold font-mono">${Number((pl.cep as Record<string, unknown>).holdingCostPerUnit)?.toLocaleString("es-AR", { minimumFractionDigits: 2 }) ?? "—"}</p>
                        </section>
                      </div>
                    )}
                  </>
                )}
                {type === "poisson" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <section className="rounded-2xl bg-muted/40 border border-border p-6">
                      <h4 className="text-sm font-medium text-muted-foreground mb-2">Partes operando</h4>
                      <p className="text-3xl font-bold font-mono">{Number(pl.partsOperating) ?? "—"}</p>
                    </section>
                    <section className="rounded-2xl bg-muted/40 border border-border p-6">
                      <h4 className="text-sm font-medium text-muted-foreground mb-2">MTTF (horas)</h4>
                      <p className="text-3xl font-bold font-mono">{Number(pl.mttf) ?? "—"}</p>
                    </section>
                    <section className="rounded-2xl bg-muted/40 border border-border p-6">
                      <h4 className="text-sm font-medium text-muted-foreground mb-2">Tiempo de entrega (días)</h4>
                      <p className="text-3xl font-bold font-mono">{Number(pl.leadTimeDays) ?? "—"}</p>
                    </section>
                    <section className="rounded-2xl bg-muted/40 border border-border p-6">
                      <h4 className="text-sm font-medium text-muted-foreground mb-2">Consecuencia</h4>
                      <p className="text-2xl font-semibold capitalize">{String(pl.consequence ?? "—")}</p>
                    </section>
                  </div>
                )}
                {type === "cep" && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <section className="rounded-2xl bg-muted/40 border border-border p-6">
                      <h4 className="text-sm font-medium text-muted-foreground mb-2">Demanda anual</h4>
                      <p className="text-3xl font-bold font-mono">{Number(pl.annualDemand)?.toLocaleString() ?? "—"} <span className="text-base text-muted-foreground">unid.</span></p>
                    </section>
                    <section className="rounded-2xl bg-muted/40 border border-border p-6">
                      <h4 className="text-sm font-medium text-muted-foreground mb-2">Costo por pedido</h4>
                      <p className="text-3xl font-bold font-mono">${Number(pl.orderCost)?.toLocaleString("es-AR", { minimumFractionDigits: 2 }) ?? "—"}</p>
                    </section>
                    <section className="rounded-2xl bg-muted/40 border border-border p-6">
                      <h4 className="text-sm font-medium text-muted-foreground mb-2">Costo almacenamiento por unidad</h4>
                      <p className="text-3xl font-bold font-mono">${Number(pl.holdingCostPerUnit)?.toLocaleString("es-AR", { minimumFractionDigits: 2 }) ?? "—"}</p>
                    </section>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="graficos" className="mt-0 flex flex-col pt-1">
              {chartOptions.length === 0 ? (
                <p className="text-muted-foreground text-sm py-8">No hay gráficos para este proyecto.</p>
              ) : (
                <>
                  <div className="flex flex-col gap-3 pb-4 pt-1 px-1 border-b border-border">
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                      {chartOptions.length > 1 ? (
                        <Select value={effectiveChartId} onValueChange={setSelectedChartId}>
                          <SelectTrigger className="w-full max-w-sm rounded-xl focus:!ring-1 focus:!ring-offset-1">
                            <SelectValue placeholder="Seleccionar gráfico" />
                          </SelectTrigger>
                          <SelectContent>
                            {chartOptions.map((opt) => (
                              <SelectItem key={opt.id} value={opt.id}>
                                {opt.label}
                              </SelectItem>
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
                      <div className="flex items-center gap-2 shrink-0">
                        <Button variant={showTableInModal ? "secondary" : "outline"} size="sm" onClick={() => setShowTableInModal((v) => !v)} className="rounded-xl">
                          <FileText className="h-4 w-4 mr-2" />
                          Ver tabla
                        </Button>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-4 mt-5 h-[460px]">
                    <div className={`flex-1 flex flex-col overflow-hidden rounded-xl border bg-muted/30 p-4 transition-[flex] duration-300 ease-out min-w-0 ${!showTableInModal && "flex-none w-full"}`}>
                      {type === "pdp" && results && effectiveChartId === "demand" && (pl.monthlyDemand as number[] | undefined)?.length === 12 && (() => {
                        const chartData = generateDemandChartData(pl.monthlyDemand as number[]);
                        return (
                          <div className="flex-1 min-h-0 w-full h-full" style={{ minHeight: 0 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={chartData} margin={{ top: 10, right: 20, left: 20, bottom: 20 }}>
                                <defs>
                                  <linearGradient id="viewBar" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.85} />
                                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0.5} />
                                  </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                                <XAxis dataKey="month" stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 13 }} label={{ value: "Mes", position: "insideBottom", offset: -8, fill: "#e2e8f0", fontSize: 13 }} />
                                <YAxis domain={([, dataMax]: [number, number]) => [0, Math.ceil(Math.max((dataMax ?? 0) * 1.05, 1))]} tickFormatter={(v) => String(Math.round(Number(v)))} stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 13 }} label={{ value: "Demanda (unidades)", angle: -90, position: "insideLeft", fill: "#e2e8f0", fontSize: 13 }} />
                                <Tooltip contentStyle={{ backgroundColor: "#fff", color: "#0f172a", border: "1px solid #e2e8f0", borderRadius: "12px", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }} labelStyle={{ color: "#0f172a", fontWeight: "600", fontSize: 13 }} itemStyle={{ color: "#0f172a" }} formatter={(value: number) => [`${value} unidades`, "Demanda"]} labelFormatter={(label) => `Mes: ${label}`} />
                                <Legend wrapperStyle={{ paddingTop: "28px" }} iconType="rect" />
                                <Bar dataKey="demanda" name="Demanda (unid.)" fill="url(#viewBar)" radius={[8, 8, 0, 0]} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        );
                      })()}
                      {type === "pdp" && results && effectiveChartId === "trend" && (pl.monthlyDemand as number[] | undefined)?.length === 12 && (() => {
                        const chartData = generateDemandChartData(pl.monthlyDemand as number[]);
                        return (
                          <div className="flex-1 min-h-0 w-full h-full" style={{ minHeight: 0 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={chartData} margin={{ top: 10, right: 20, left: 20, bottom: 20 }}>
                                <defs>
                                  <linearGradient id="viewLine" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
                                  </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                                <XAxis dataKey="month" stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 13 }} label={{ value: "Mes", position: "insideBottom", offset: -8, fill: "#e2e8f0", fontSize: 13 }} />
                                <YAxis domain={([, dataMax]: [number, number]) => [0, Math.ceil(Math.max((dataMax ?? 0) * 1.05, 1))]} tickFormatter={(v) => String(Math.round(Number(v)))} stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 13 }} label={{ value: "Demanda (unidades)", angle: -90, position: "insideLeft", fill: "#e2e8f0", fontSize: 13 }} />
                                <Tooltip contentStyle={{ backgroundColor: "#fff", color: "#0f172a", border: "1px solid #e2e8f0", borderRadius: "12px", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }} labelStyle={{ color: "#0f172a", fontWeight: "600", fontSize: 13 }} itemStyle={{ color: "#0f172a" }} formatter={(value: number) => [`${value} unidades`, "Demanda"]} labelFormatter={(label) => `Mes: ${label}`} />
                                <Legend wrapperStyle={{ paddingTop: "28px" }} iconType="line" />
                                <Line type="monotone" dataKey="demanda" name="Demanda (unid.)" stroke="#0284c7" strokeWidth={3} dot={{ fill: "#0284c7", strokeWidth: 2, r: 5 }} fill="url(#viewLine)" />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>
                        );
                      })()}
                      {type === "pdp" && results && effectiveChartId === "pp-confidence" && (results.chartPPByConfidence as { confidence: number; reorderPoint: number }[] | undefined)?.length && (() => {
                        const data = results.chartPPByConfidence as { confidence: number; reorderPoint: number }[];
                        return (
                          <div className="flex-1 min-h-0 w-full h-full" style={{ minHeight: 0 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={data} margin={{ top: 10, right: 20, left: 20, bottom: 20 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                                <XAxis dataKey="confidence" type="number" domain={[Math.min(...data.map((d) => d.confidence)), Math.max(...data.map((d) => d.confidence))]} tickFormatter={(v) => `${Math.round(Number(v))}%`} stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 13 }} label={{ value: "Nivel de confianza (%)", position: "insideBottom", offset: -8, fill: "#e2e8f0", fontSize: 13 }} />
                                <YAxis domain={[Math.min(...data.map((d) => d.reorderPoint)), Math.max(...data.map((d) => d.reorderPoint))]} tickFormatter={(v) => String(Math.round(Number(v)))} stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 13 }} label={{ value: "Punto de pedido (unidades)", angle: -90, position: "insideLeft", fill: "#e2e8f0", fontSize: 13 }} />
                                <Tooltip contentStyle={{ backgroundColor: "#fff", color: "#0f172a", border: "1px solid #e2e8f0", borderRadius: "12px", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }} labelStyle={{ color: "#0f172a", fontWeight: "600", fontSize: 13 }} itemStyle={{ color: "#0f172a" }} formatter={(value: number) => [`${Number(value).toFixed(2)} unidades`, "Punto de pedido"]} labelFormatter={(label) => `Confianza: ${label}%`} />
                                <Legend wrapperStyle={{ paddingTop: "28px" }} iconType="line" />
                                <Line type="monotone" dataKey="reorderPoint" name="Punto de pedido (unid.)" stroke="#0284c7" strokeWidth={3} dot={{ fill: "#0284c7", strokeWidth: 2, r: 4 }} />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>
                        );
                      })()}
                      {type === "pdp" && results && effectiveChartId === "ns-confidence" && (results.chartNSByConfidence as { confidence: number; serviceLevel: number }[] | undefined)?.length && (() => {
                        const data = results.chartNSByConfidence as { confidence: number; serviceLevel: number }[];
                        return (
                          <div className="flex-1 min-h-0 w-full h-full" style={{ minHeight: 0 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={data} margin={{ top: 10, right: 20, left: 20, bottom: 20 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                                <XAxis dataKey="confidence" type="number" domain={[Math.min(...data.map((d) => d.confidence)), Math.max(...data.map((d) => d.confidence))]} tickFormatter={(v) => `${Math.round(Number(v))}%`} stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 13 }} label={{ value: "Nivel de confianza (%)", position: "insideBottom", offset: -8, fill: "#e2e8f0", fontSize: 13 }} />
                                <YAxis domain={[Math.min(...data.map((d) => d.serviceLevel)), Math.max(...data.map((d) => d.serviceLevel))]} tickFormatter={(v) => `${Math.round(Number(v))}%`} stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 13 }} label={{ value: "Nivel de servicio (%)", angle: -90, position: "insideLeft", fill: "#e2e8f0", fontSize: 13 }} />
                                <Tooltip contentStyle={{ backgroundColor: "#fff", color: "#0f172a", border: "1px solid #e2e8f0", borderRadius: "12px", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }} labelStyle={{ color: "#0f172a", fontWeight: "600", fontSize: 13 }} itemStyle={{ color: "#0f172a" }} formatter={(value: number) => [`${Number(value).toFixed(2)}%`, "Nivel de servicio"]} labelFormatter={(label) => `Confianza: ${label}%`} />
                                <Legend wrapperStyle={{ paddingTop: "28px" }} iconType="line" />
                                <Line type="monotone" dataKey="serviceLevel" name="Nivel de servicio (%)" stroke="#059669" strokeWidth={3} dot={{ fill: "#059669", strokeWidth: 2, r: 4 }} />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>
                        );
                      })()}
                      {type === "pdp" && results && effectiveChartId === "ns-leadtime" && (results.chartNSByLeadTime as { days: number; serviceLevel: number }[] | undefined)?.length && (() => {
                        const data = results.chartNSByLeadTime as { days: number; serviceLevel: number }[];
                        return (
                          <div className="flex-1 min-h-0 w-full h-full" style={{ minHeight: 0 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={data} margin={{ top: 10, right: 20, left: 20, bottom: 20 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                                <XAxis dataKey="days" type="number" domain={[Math.min(...data.map((d) => d.days)), Math.max(...data.map((d) => d.days))]} tickFormatter={(v) => String(Math.round(Number(v)))} stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 13 }} label={{ value: "Tiempo de entrega (días)", position: "insideBottom", offset: -8, fill: "#e2e8f0", fontSize: 13 }} />
                                <YAxis domain={[Math.min(...data.map((d) => d.serviceLevel)), Math.max(...data.map((d) => d.serviceLevel))]} tickFormatter={(v) => `${Math.round(Number(v))}%`} stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 13 }} label={{ value: "Nivel de servicio (%)", angle: -90, position: "insideLeft", fill: "#e2e8f0", fontSize: 13 }} />
                                <Tooltip contentStyle={{ backgroundColor: "#fff", color: "#0f172a", border: "1px solid #e2e8f0", borderRadius: "12px", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }} labelStyle={{ color: "#0f172a", fontWeight: "600", fontSize: 13 }} itemStyle={{ color: "#0f172a" }} formatter={(value: number) => [`${Number(value).toFixed(2)}%`, "Nivel de servicio"]} labelFormatter={(label) => `Tiempo de entrega: ${Math.round(Number(label))} días`} />
                                <Legend wrapperStyle={{ paddingTop: "28px" }} iconType="line" />
                                <Line type="monotone" dataKey="serviceLevel" name="Nivel de servicio (%)" stroke="#0284c7" strokeWidth={3} dot={{ fill: "#0284c7", strokeWidth: 2, r: 4 }} />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>
                        );
                      })()}
                      {type === "pdp" && effectiveChartId === "cep-costs" && (() => {
                        const cep = pl.cep as Record<string, unknown> | undefined;
                        const cepRes = cep?.results as Record<string, unknown> | undefined;
                        if (!cepRes?.eoq || cep?.annualDemand == null || cep?.orderCost == null || cep?.holdingCostPerUnit == null) return null;
                        const cepChartData = generateCEPChartData(Number(cep.annualDemand), Number(cep.orderCost), Number(cep.holdingCostPerUnit), Number(cepRes.eoq));
                        return (
                          <div className="flex-1 min-h-0 w-full h-full" style={{ minHeight: 0 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={cepChartData} margin={{ top: 10, right: 20, left: 20, bottom: 20 }}>
                                <defs>
                                  <linearGradient id="viewPdpCepOrden" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#0284c7" stopOpacity={0.35} /><stop offset="95%" stopColor="#0284c7" stopOpacity={0} /></linearGradient>
                                  <linearGradient id="viewPdpCepAlmacen" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#d97706" stopOpacity={0.35} /><stop offset="95%" stopColor="#d97706" stopOpacity={0} /></linearGradient>
                                  <linearGradient id="viewPdpCepTotal" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#7c3aed" stopOpacity={0.25} /><stop offset="95%" stopColor="#7c3aed" stopOpacity={0} /></linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                                <XAxis dataKey="cantidad" stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 13 }} label={{ value: "Cantidad de pedido (unidades)", position: "insideBottom", offset: -8, fill: "#e2e8f0", fontSize: 13 }} />
                                <YAxis stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 13 }} tickFormatter={(v) => `$${v}`} label={{ value: "Costo anual ($)", angle: -90, position: "insideLeft", fill: "#e2e8f0", fontSize: 13 }} />
                                <Tooltip contentStyle={{ backgroundColor: "#fff", color: "#0f172a", border: "1px solid #e2e8f0", borderRadius: "12px", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }} labelStyle={{ color: "#0f172a", fontWeight: "600", fontSize: 13 }} itemStyle={{ color: "#0f172a" }} formatter={(value: number) => [`$${Number(value).toFixed(2)}`, ""]} labelFormatter={(label) => `Cantidad: ${label} unidades`} />
                                <Legend wrapperStyle={{ paddingTop: "28px" }} iconType="line" />
                                <ReferenceLine x={Number(cepRes.eoq)} stroke="#7c3aed" strokeDasharray="5 5" strokeWidth={0.8} label={{ value: `CEP óptimo = ${cepRes.eoq} unid.`, position: "top", fill: "#7c3aed", fontSize: 13, fontWeight: "600" }} />
                                <Line type="monotone" dataKey="costoOrden" name="Costo de ordenar ($)" stroke="#0284c7" strokeWidth={3} dot={false} fill="url(#viewPdpCepOrden)" />
                                <Line type="monotone" dataKey="costoAlmacenamiento" name="Costo de almacenar ($)" stroke="#d97706" strokeWidth={3} dot={false} fill="url(#viewPdpCepAlmacen)" />
                                <Line type="monotone" dataKey="costoTotal" name="Costo total ($)" stroke="#7c3aed" strokeWidth={4} dot={false} fill="url(#viewPdpCepTotal)" />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>
                        );
                      })()}
                      {type === "poisson" && results && effectiveChartId === "curve" && (results.table as { stock: number; confidence: number }[] | undefined)?.length && (() => {
                        const data = results.table as { stock: number; confidence: number }[];
                        return (
                          <div className="flex-1 min-h-0 w-full h-full" style={{ minHeight: 0 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={data} margin={{ top: 10, right: 20, left: 20, bottom: 20 }}>
                                <defs>
                                  <linearGradient id="viewPoisson" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#d97706" stopOpacity={0.35} />
                                    <stop offset="95%" stopColor="#d97706" stopOpacity={0} />
                                  </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                                <XAxis dataKey="stock" stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 13 }} label={{ value: "Nº de repuestos en stock", position: "insideBottom", offset: -8, fill: "#e2e8f0", fontSize: 13 }} />
                                <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 13 }} label={{ value: "Nivel de confianza (%)", angle: -90, position: "insideLeft", fill: "#e2e8f0", fontSize: 13 }} />
                                <Tooltip contentStyle={{ backgroundColor: "#fff", color: "#0f172a", border: "1px solid #e2e8f0", borderRadius: "12px", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }} labelStyle={{ color: "#0f172a", fontWeight: "600", fontSize: 13 }} itemStyle={{ color: "#0f172a" }} formatter={(value: number) => [`${Number(value).toFixed(2)}%`, "Confianza"]} labelFormatter={(label) => `Stock: ${label} repuestos`} />
                                <Legend wrapperStyle={{ paddingTop: "28px" }} iconType="line" />
                                <ReferenceLine y={results.targetConfidence as number} stroke="#dc2626" strokeDasharray="5 5" strokeWidth={0.8} label={{ value: `Objetivo ${results.targetConfidence}%`, position: "right", fill: "#dc2626", fontSize: 13, fontWeight: "600" }} />
                                <Line type="monotone" dataKey="confidence" name="Confianza (%)" stroke="#d97706" strokeWidth={3} dot={{ fill: "#d97706", strokeWidth: 2, r: 4 }} fill="url(#viewPoisson)" />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>
                        );
                      })()}
                      {type === "cep" && results && effectiveChartId === "costs" && pl.annualDemand != null && pl.orderCost != null && pl.holdingCostPerUnit != null && (() => {
                        const cepData = generateCEPChartData(Number(pl.annualDemand), Number(pl.orderCost), Number(pl.holdingCostPerUnit), Number(results.eoq));
                        return (
                          <div className="flex-1 min-h-0 w-full h-full" style={{ minHeight: 0 }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={cepData} margin={{ top: 10, right: 20, left: 20, bottom: 20 }}>
                                <defs>
                                  <linearGradient id="viewCepOrden" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.35} />
                                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
                                  </linearGradient>
                                  <linearGradient id="viewCepAlmacen" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#d97706" stopOpacity={0.35} />
                                    <stop offset="95%" stopColor="#d97706" stopOpacity={0} />
                                  </linearGradient>
                                  <linearGradient id="viewCepTotal" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.25} />
                                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                                  </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.55} />
                                <XAxis dataKey="cantidad" stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 13 }} label={{ value: "Cantidad de pedido (unidades)", position: "insideBottom", offset: -8, fill: "#e2e8f0", fontSize: 13 }} />
                                <YAxis stroke="#94a3b8" tick={{ fill: "#e2e8f0", fontSize: 13 }} tickFormatter={(v) => `$${v}`} label={{ value: "Costo anual ($)", angle: -90, position: "insideLeft", fill: "#e2e8f0", fontSize: 13 }} />
                                <Tooltip contentStyle={{ backgroundColor: "#fff", color: "#0f172a", border: "1px solid #e2e8f0", borderRadius: "12px", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }} labelStyle={{ color: "#0f172a", fontWeight: "600", fontSize: 13 }} itemStyle={{ color: "#0f172a" }} formatter={(value: number) => [`$${Number(value).toFixed(2)}`, ""]} labelFormatter={(label) => `Cantidad: ${label} unidades`} />
                                <Legend wrapperStyle={{ paddingTop: "28px" }} iconType="line" />
                                <ReferenceLine x={Number(results.eoq)} stroke="#7c3aed" strokeDasharray="5 5" strokeWidth={0.8} label={{ value: `CEP óptimo = ${results.eoq} unid.`, position: "top", fill: "#7c3aed", fontSize: 13, fontWeight: "600" }} />
                                <Line type="monotone" dataKey="costoOrden" name="Costo de ordenar ($)" stroke="#0284c7" strokeWidth={3} dot={false} fill="url(#viewCepOrden)" />
                                <Line type="monotone" dataKey="costoAlmacenamiento" name="Costo de almacenar ($)" stroke="#d97706" strokeWidth={3} dot={false} fill="url(#viewCepAlmacen)" />
                                <Line type="monotone" dataKey="costoTotal" name="Costo total ($)" stroke="#7c3aed" strokeWidth={4} dot={false} fill="url(#viewCepTotal)" />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>
                        );
                      })()}
                    </div>
                    <div className={`h-full shrink-0 border rounded-xl overflow-hidden flex flex-col bg-muted/30 transition-all duration-300 ease-out min-h-0 ${showTableInModal ? "w-[380px] min-w-[320px] opacity-100" : "w-0 min-w-0 opacity-0 pointer-events-none overflow-hidden"}`}>
                      <ScrollArea className="flex-1 min-h-0 h-full">
                        <div className="min-h-full">
                        {type === "pdp" && (effectiveChartId === "demand" || effectiveChartId === "trend") && (pl.monthlyDemand as number[] | undefined)?.length === 12 && (() => {
                          const chartData = generateDemandChartData(pl.monthlyDemand as number[]);
                          return (
                            <Table>
                              <TableHeader><TableRow><TableHead>Mes</TableHead><TableHead className="text-right">Demanda</TableHead></TableRow></TableHeader>
                              <TableBody>
                                {chartData.map((r, i) => (<TableRow key={i}><TableCell className="py-2">{r.month}</TableCell><TableCell className="text-right py-2">{r.demanda}</TableCell></TableRow>))}
                              </TableBody>
                            </Table>
                          );
                        })()}
                        {type === "pdp" && effectiveChartId === "pp-confidence" && (results?.chartPPByConfidence as { confidence: number; reorderPoint: number }[] | undefined)?.length && (() => {
                          const data = results!.chartPPByConfidence as { confidence: number; reorderPoint: number }[];
                          return (
                            <Table>
                              <TableHeader><TableRow><TableHead>Confianza (%)</TableHead><TableHead className="text-right">P. pedido</TableHead></TableRow></TableHeader>
                              <TableBody>
                                {data.map((r, i) => (<TableRow key={i}><TableCell className="py-2">{r.confidence}%</TableCell><TableCell className="text-right py-2">{r.reorderPoint.toFixed(2)}</TableCell></TableRow>))}
                              </TableBody>
                            </Table>
                          );
                        })()}
                        {type === "pdp" && effectiveChartId === "ns-confidence" && (results?.chartNSByConfidence as { confidence: number; serviceLevel: number }[] | undefined)?.length && (() => {
                          const data = results!.chartNSByConfidence as { confidence: number; serviceLevel: number }[];
                          return (
                            <Table>
                              <TableHeader><TableRow><TableHead>Confianza (%)</TableHead><TableHead className="text-right">N. servicio %</TableHead></TableRow></TableHeader>
                              <TableBody>
                                {data.map((r, i) => (<TableRow key={i}><TableCell className="py-2">{r.confidence}%</TableCell><TableCell className="text-right py-2">{r.serviceLevel.toFixed(2)}</TableCell></TableRow>))}
                              </TableBody>
                            </Table>
                          );
                        })()}
                        {type === "pdp" && effectiveChartId === "ns-leadtime" && (results?.chartNSByLeadTime as { days: number; serviceLevel: number }[] | undefined)?.length && (() => {
                          const data = results!.chartNSByLeadTime as { days: number; serviceLevel: number }[];
                          return (
                            <Table>
                              <TableHeader><TableRow><TableHead>Días</TableHead><TableHead className="text-right">N. servicio %</TableHead></TableRow></TableHeader>
                              <TableBody>
                                {data.map((r, i) => (<TableRow key={i}><TableCell className="py-2">{Math.round(r.days)}</TableCell><TableCell className="text-right py-2">{r.serviceLevel.toFixed(2)}</TableCell></TableRow>))}
                              </TableBody>
                            </Table>
                          );
                        })()}
                        {type === "pdp" && effectiveChartId === "cep-costs" && (() => {
                          const cep = pl.cep as Record<string, unknown> | undefined;
                          const cepRes = cep?.results as Record<string, unknown> | undefined;
                          if (!cepRes?.eoq || cep?.annualDemand == null || cep?.orderCost == null || cep?.holdingCostPerUnit == null) return null;
                          const cepChartData = generateCEPChartData(Number(cep.annualDemand), Number(cep.orderCost), Number(cep.holdingCostPerUnit), Number(cepRes.eoq));
                          return (
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Cantidad</TableHead>
                                  <TableHead className="text-right">Orden ($)</TableHead>
                                  <TableHead className="text-right">Almac. ($)</TableHead>
                                  <TableHead className="text-right">Total ($)</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {cepChartData.map((r, i) => (
                                  <TableRow key={i}>
                                    <TableCell className="py-2">{r.cantidad}</TableCell>
                                    <TableCell className="text-right py-2">{r.costoOrden.toFixed(2)}</TableCell>
                                    <TableCell className="text-right py-2">{r.costoAlmacenamiento.toFixed(2)}</TableCell>
                                    <TableCell className="text-right py-2">{r.costoTotal.toFixed(2)}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          );
                        })()}
                        {type === "poisson" && effectiveChartId === "curve" && (results?.table as { stock: number; confidence: number }[] | undefined)?.length && (() => {
                          const data = results!.table as { stock: number; confidence: number }[];
                          return (
                            <Table>
                              <TableHeader><TableRow><TableHead>Stock</TableHead><TableHead className="text-right">Confianza %</TableHead></TableRow></TableHeader>
                              <TableBody>
                                {data.map((r, i) => (<TableRow key={i}><TableCell className="py-2">{r.stock}</TableCell><TableCell className="text-right py-2">{r.confidence.toFixed(2)}</TableCell></TableRow>))}
                              </TableBody>
                            </Table>
                          );
                        })()}
                        {type === "cep" && effectiveChartId === "costs" && pl.annualDemand != null && pl.orderCost != null && pl.holdingCostPerUnit != null && results && (() => {
                          const cepData = generateCEPChartData(Number(pl.annualDemand), Number(pl.orderCost), Number(pl.holdingCostPerUnit), Number(results.eoq));
                          return (
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Cantidad</TableHead>
                                  <TableHead className="text-right">Orden ($)</TableHead>
                                  <TableHead className="text-right">Almac. ($)</TableHead>
                                  <TableHead className="text-right">Total ($)</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {cepData.map((r, i) => (
                                  <TableRow key={i}>
                                    <TableCell className="py-2">{r.cantidad}</TableCell>
                                    <TableCell className="text-right py-2">{r.costoOrden.toFixed(2)}</TableCell>
                                    <TableCell className="text-right py-2">{r.costoAlmacenamiento.toFixed(2)}</TableCell>
                                    <TableCell className="text-right py-2">{r.costoTotal.toFixed(2)}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          );
                        })()}
                        </div>
                      </ScrollArea>
                    </div>
                  </div>
                </>
              )}
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
