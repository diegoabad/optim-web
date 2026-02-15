import { toast } from "react-toastify";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { exportPDPToPdf, exportPoissonToPdf, exportCEPToPdf } from "@/lib/exportPdf";
import { generateDemandChartData, generateCEPChartData } from "@/lib/calculations";

export interface ProjectForDownload {
  id: number;
  name: string;
  type: "pdp" | "poisson" | "cep";
  payload: Record<string, unknown>;
}

export function DownloadProjectModal({
  project,
  open,
  onOpenChange,
}: {
  project: ProjectForDownload | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (!project) return null;

  const pl = project.payload as Record<string, unknown>;
  const results = pl.results as Record<string, unknown> | undefined;

  const handleSoloResultados = () => {
    if (!results) return;
    try {
      if (project.type === "pdp") {
        exportPDPToPdf(results as Parameters<typeof exportPDPToPdf>[0]);
      } else if (project.type === "poisson") {
        exportPoissonToPdf(results as Parameters<typeof exportPoissonToPdf>[0]);
      } else if (project.type === "cep") {
        exportCEPToPdf(results as Parameters<typeof exportCEPToPdf>[0]);
      }
      toast.success("PDF descargado (solo resultados)");
      onOpenChange(false);
    } catch (e) {
      toast.error("Error al generar el PDF");
    }
  };

  const handleConGraficos = () => {
    if (!results) return;
    try {
      if (project.type === "pdp") {
        const monthlyDemand = pl.monthlyDemand as number[] | undefined;
        exportPDPToPdf(results as Parameters<typeof exportPDPToPdf>[0], "OPTIM-Punto-de-Pedido.pdf", {
          withCharts: true,
          demandChartData: monthlyDemand?.length === 12 ? generateDemandChartData(monthlyDemand) : undefined,
          chartPPByConfidence: results.chartPPByConfidence as { confidence: number; reorderPoint: number }[] | undefined,
          chartNSByConfidence: results.chartNSByConfidence as { confidence: number; serviceLevel: number }[] | undefined,
          chartNSByLeadTime: results.chartNSByLeadTime as { days: number; serviceLevel: number }[] | undefined,
        });
      } else if (project.type === "poisson") {
        exportPoissonToPdf(results as Parameters<typeof exportPoissonToPdf>[0], "OPTIM-Poisson-Baja-Rotacion.pdf", {
          withCharts: true,
          chartTableData: results.table as { stock: number; confidence: number }[] | undefined,
        });
      } else if (project.type === "cep") {
        const annualDemand = Number(pl.annualDemand);
        const orderCost = Number(pl.orderCost);
        const holdingCostPerUnit = Number(pl.holdingCostPerUnit);
        const eoq = Number(results.eoq);
        exportCEPToPdf(results as Parameters<typeof exportCEPToPdf>[0], "OPTIM-Cantidad-Economica-Pedido.pdf", {
          withCharts: true,
          chartData: generateCEPChartData(annualDemand, orderCost, holdingCostPerUnit, eoq),
        });
      }
      toast.success("PDF descargado (con gráficos y tablas)");
      onOpenChange(false);
    } catch (e) {
      toast.error("Error al generar el PDF");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            Descargar PDF
          </DialogTitle>
        </DialogHeader>
        <p className="text-muted-foreground text-sm">
          Elegí si querés incluir solo los resultados o también los gráficos y tablas.
        </p>
        <div className="flex flex-col gap-3 pt-2">
          <Button
            variant="outline"
            className="rounded-xl justify-start h-auto py-3"
            onClick={handleSoloResultados}
          >
            Solo resultados
          </Button>
          <Button
            variant="outline"
            className="rounded-xl justify-start h-auto py-3 border-primary/50 text-primary hover:bg-primary/10"
            onClick={handleConGraficos}
          >
            Con gráficos y tablas
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
