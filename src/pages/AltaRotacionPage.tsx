import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TrendingUp, Calculator } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { AltaRotacionHeaderProvider, useAltaRotacionHeaderActions } from "@/context/AltaRotacionHeaderContext";
import PDPPage from "./PDPPage";
import CEPPage from "./CEPPage";

export default function AltaRotacionPage() {
  const [activeTab, setActiveTab] = useState("pdp");
  const [headerActions, setHeaderActions] = useState<React.ReactNode>(null);
  const { currentCriticalityAltaRotacion } = useApp();

  const isPdp = activeTab === "pdp";
  const title = isPdp ? "Punto de Pedido" : "Cantidad Económica de Pedido";
  const subtitle = isPdp ? "Análisis de demanda y stock de seguridad" : "Fórmula de Wilson para optimización de inventarios";

  return (
    <div className="h-full min-h-0 flex flex-col rounded-2xl overflow-hidden">
      <AltaRotacionHeaderProvider value={setHeaderActions}>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
          {/* Cabecera: fila 1 = título + Criticidad; fila 2 = pestañas + botones */}
          <div className="shrink-0 overflow-hidden bg-gradient-to-br from-zinc-800 to-zinc-900 border-b border-amber-500/20 px-6 py-4 max-wide:px-4 max-wide:py-3">
            <div className="flex flex-wrap items-center justify-between gap-4 gap-y-2">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/20 border border-amber-500/40">
                  {isPdp ? <TrendingUp className="h-6 w-6 text-amber-400" /> : <Calculator className="h-6 w-6 text-amber-400" />}
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white">{title}</h1>
                  <p className="text-sm text-zinc-400">{subtitle}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <div
                  className={`shrink-0 min-w-[220px] rounded-xl px-4 py-2.5 max-wide:px-3 max-wide:py-2 font-bold text-sm max-wide:text-xs uppercase tracking-wide text-center ${
                    currentCriticalityAltaRotacion === "alta"
                      ? "bg-red-600/90 text-red-100"
                      : currentCriticalityAltaRotacion === "media"
                        ? "bg-amber-600/90 text-amber-100"
                        : currentCriticalityAltaRotacion === "baja"
                          ? "bg-emerald-600/90 text-emerald-100"
                          : "bg-zinc-600/80 text-zinc-400"
                  }`}
                >
                  Criticidad del artículo: {currentCriticalityAltaRotacion === "alta" ? "Alta" : currentCriticalityAltaRotacion === "media" ? "Media" : currentCriticalityAltaRotacion === "baja" ? "Baja" : "—"}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-4 mt-3 pt-3 border-t border-zinc-700/50">
              <TabsList className="inline-flex h-10 max-wide:h-9 items-stretch rounded-lg bg-zinc-800/80 border border-zinc-700 p-1 shrink-0 w-max min-w-0 gap-0.5">
                <TabsTrigger
                  value="pdp"
                  className="flex-1 min-w-0 h-full min-h-0 flex items-center justify-center rounded-md px-4 text-sm font-medium border border-transparent transition-colors data-[state=active]:bg-amber-500/20 data-[state=active]:text-amber-400 data-[state=active]:border-amber-500/40 data-[state=active]:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50"
                >
                  Punto de pedido
                </TabsTrigger>
                <TabsTrigger
                  value="cep"
                  className="flex-1 min-w-0 h-full min-h-0 flex items-center justify-center rounded-md px-4 text-sm font-medium border border-transparent transition-colors data-[state=active]:bg-amber-500/20 data-[state=active]:text-amber-400 data-[state=active]:border-amber-500/40 data-[state=active]:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50"
                >
                  Cantidad económica
                </TabsTrigger>
              </TabsList>
              <div className="flex items-center gap-2 flex-wrap justify-end min-w-0">
                {headerActions}
              </div>
            </div>
          </div>
          <TabsContent value="pdp" className="flex-1 min-h-0 mt-0 data-[state=active]:flex data-[state=active]:flex-col data-[state=active]:min-h-0">
            <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
              <PDPPage />
            </div>
          </TabsContent>
          <TabsContent value="cep" className="flex-1 min-h-0 mt-0 data-[state=active]:flex data-[state=active]:flex-col data-[state=active]:min-h-0">
            <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
              <CEPPage />
            </div>
          </TabsContent>
        </Tabs>
      </AltaRotacionHeaderProvider>
    </div>
  );
}
