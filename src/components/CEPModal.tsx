import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Calculator, Package, DollarSign, Calendar, TrendingUp, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useApp } from "@/context/AppContext";
import { calculateCEP } from "@/lib/calculations";

export interface CEPModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Demanda anual prellenada (ej. desde Punto de Pedido) */
  initialAnnualDemand?: number;
}

export function CEPModal({ open, onOpenChange, initialAnnualDemand }: CEPModalProps) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { setSharedAnnualDemand, setCEPData, cepData } = useApp();

  const [annualDemand, setAnnualDemand] = useState<number>(0);
  const [unitCost, setUnitCost] = useState<number>(0);
  const [orderCost, setOrderCost] = useState<number>(0);
  const [holdingCostPercent, setHoldingCostPercent] = useState<number>(0);
  const [results, setResults] = useState<ReturnType<typeof calculateCEP> | null>(null);

  const holdingCostPerUnit = unitCost > 0 && holdingCostPercent >= 0 ? (unitCost * holdingCostPercent) / 100 : 0;

  // Al abrir: restaurar desde contexto (persistencia) o demanda inicial desde PDP
  useEffect(() => {
    if (!open) return;
    const cep = cepData as { annualDemand?: number; unitCost?: number; orderCost?: number; holdingCostPercent?: number; holdingCostPerUnit?: number; results?: ReturnType<typeof calculateCEP> } | null;
    if (cep && (cep.annualDemand > 0 || cep.orderCost > 0 || (cep.unitCost != null && cep.holdingCostPercent != null) || cep.holdingCostPerUnit > 0)) {
      setAnnualDemand(cep.annualDemand ?? 0);
      setOrderCost(cep.orderCost ?? 0);
      if (cep.unitCost != null && cep.holdingCostPercent != null) {
        setUnitCost(cep.unitCost);
        setHoldingCostPercent(cep.holdingCostPercent);
      } else if (cep.holdingCostPerUnit != null && cep.holdingCostPerUnit > 0) {
        setUnitCost(1);
        setHoldingCostPercent(cep.holdingCostPerUnit * 100);
      }
      setResults(cep.results ?? null);
    } else if (initialAnnualDemand != null && initialAnnualDemand > 0) {
      setAnnualDemand(initialAnnualDemand);
      setUnitCost(0);
      setOrderCost(0);
      setHoldingCostPercent(0);
      setResults(null);
    }
  }, [open, cepData, initialAnnualDemand]);

  const handleCalculate = () => {
    if (annualDemand <= 0) {
      toast({ variant: "destructive", title: "Ingrese una demanda anual válida." });
      return;
    }
    if (unitCost <= 0) {
      toast({ variant: "destructive", title: "Ingrese un costo unitario válido." });
      return;
    }
    if (orderCost <= 0) {
      toast({ variant: "destructive", title: "Ingrese un costo de procesamiento de pedido válido." });
      return;
    }
    if (holdingCostPercent < 0 || holdingCostPerUnit <= 0) {
      toast({ variant: "destructive", title: "Ingrese un porcentaje de almacenamiento válido (mayor a 0)." });
      return;
    }
    const calculated = calculateCEP(annualDemand, orderCost, holdingCostPerUnit, unitCost);
    setResults(calculated);
    setCEPData({ annualDemand, unitCost, orderCost, holdingCostPercent, step: 3, results: calculated });
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setCEPData({ annualDemand, unitCost, orderCost, holdingCostPercent, step: results ? 3 : 1, results: results ?? undefined });
    }
    onOpenChange(next);
  };

  const goToFullPage = () => {
    setSharedAnnualDemand(annualDemand);
    setCEPData({ annualDemand, unitCost, orderCost, holdingCostPercent });
    onOpenChange(false);
    navigate("/cep");
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md sm:max-w-lg bg-zinc-800 border-zinc-600 text-zinc-100 rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-amber-200/90">
            <Calculator className="h-5 w-5 text-amber-400" />
            Cantidad Económica de Pedido
          </DialogTitle>
        </DialogHeader>
        {!results ? (
          <div className="space-y-5">
            <p className="text-sm text-zinc-400">
              Calcule cuántas unidades conviene pedir en cada orden (fórmula de Wilson).
            </p>
            <div className="space-y-3">
              <Label className="text-sm font-medium text-zinc-400">Demanda anual (unid/año)</Label>
              <Input type="number" min="1" value={annualDemand || ""} onChange={(e) => setAnnualDemand(parseFloat(e.target.value) || 0)} placeholder="1200" className="h-11 rounded-lg bg-zinc-700 border-zinc-600 text-white focus:border-amber-500" />
            </div>
            <div className="space-y-3">
              <Label className="text-sm font-medium text-zinc-400">Costo unitario del artículo ($)</Label>
              <Input type="number" min="0.01" step="0.01" value={unitCost || ""} onChange={(e) => setUnitCost(parseFloat(e.target.value) || 0)} placeholder="25" className="h-11 rounded-lg bg-zinc-700 border-zinc-600 text-white focus:border-amber-500" />
            </div>
            <div className="space-y-3">
              <Label className="text-sm font-medium text-zinc-400">Costo de procesamiento por pedido ($)</Label>
              <Input type="number" min="0.01" step="0.01" value={orderCost || ""} onChange={(e) => setOrderCost(parseFloat(e.target.value) || 0)} placeholder="50" className="h-11 rounded-lg bg-zinc-700 border-zinc-600 text-white focus:border-amber-500" />
            </div>
            <div className="space-y-3">
              <Label className="text-sm font-medium text-zinc-400">% costo unitario en almacenamiento</Label>
              <Input type="number" min="0" step="0.5" value={holdingCostPercent || ""} onChange={(e) => setHoldingCostPercent(parseFloat(e.target.value) || 0)} placeholder="20" className="h-11 rounded-lg bg-zinc-700 border-zinc-600 text-white focus:border-amber-500" />
            </div>
            <Button onClick={handleCalculate} className="w-full h-11 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-semibold">
              <Play className="h-4 w-4 mr-2" />
              Calcular CEP
            </Button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="bg-gradient-to-br from-amber-600 to-orange-600 rounded-xl p-5 text-white">
              <div className="flex items-center gap-2 mb-2">
                <Package className="h-5 w-5 text-amber-200" />
                <span className="text-sm font-medium text-amber-100">Cantidad Óptima</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold">{results.eoq}</span>
                <span className="text-amber-200">unidades</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-zinc-700/80 rounded-lg p-3 border border-zinc-600">
                <p className="text-xs text-zinc-500">Pedidos/Año</p>
                <p className="text-xl font-bold text-zinc-200">{results.ordersPerYear}</p>
              </div>
              <div className="bg-zinc-700/80 rounded-lg p-3 border border-zinc-600">
                <p className="text-xs text-zinc-500">Días entre Pedidos</p>
                <p className="text-xl font-bold text-zinc-200">{results.daysBetweenOrders}</p>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Button variant="outline" className="w-full rounded-xl border-amber-500/50 text-amber-400 hover:bg-amber-500/20" onClick={goToFullPage}>
                <ExternalLink className="h-4 w-4 mr-2" />
                Ver análisis completo (gráfico y PDF)
              </Button>
              <Button variant="outline" className="w-full rounded-xl border-zinc-600 text-zinc-300 hover:bg-zinc-700" onClick={() => {
                setResults(null);
                setCEPData({ annualDemand, unitCost, orderCost, holdingCostPercent, step: 2 });
              }}>
                Calcular de nuevo
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
