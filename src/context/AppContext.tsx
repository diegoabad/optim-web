import React, { createContext, useContext, useState } from "react";

// Types
export type Criticality = "alta" | "media" | "baja" | null;

export interface PDPFormData {
  monthlyDemand: number[];
  deliveryTimesDays: number[];
  orderQuantityPerOrder: number;
  consequence: "alta" | "media" | "baja";
  step?: number;
}

export interface PoissonFormData {
  partsOperating: number;
  mttf: number;
  leadTimeDays: number;
  consequence: "alta" | "media" | "baja";
  step?: number;
}

export interface CEPResult {
  eoq: number;
  ordersPerYear: number;
  daysBetweenOrders: number;
  totalOrderingCost: number;
  totalHoldingCost: number;
  totalCost: number;
  purchaseCostEOQ: number;
  serviceLevel: number;
}

export interface CEPFormData {
  annualDemand: number;
  /** Costo unitario del artículo */
  unitCost: number;
  /** Costo de procesamiento de cada pedido */
  orderCost: number;
  /** Porcentaje del costo unitario que representa el costo de almacenamiento (ej. 20 → 20%) */
  holdingCostPercent: number;
  step?: number;
  results?: CEPResult;
  /** @deprecated Usar unitCost + holdingCostPercent; se mantiene para cargar proyectos antiguos */
  holdingCostPerUnit?: number;
}

interface AppState {
  // Criticidad Alta rotación (PDP) y Baja rotación (Poisson) separadas para no mezclarse
  currentCriticalityAltaRotacion: Criticality;
  setCurrentCriticalityAltaRotacion: (criticality: Criticality) => void;
  currentCriticalityBajaRotacion: Criticality;
  setCurrentCriticalityBajaRotacion: (criticality: Criticality) => void;

  // Repuesto asociado (PDP) para mostrar en barra superior: código visible, nombre en tooltip
  currentRepuestoCode: string | null;
  setCurrentRepuestoCode: (code: string | null) => void;
  currentRepuestoName: string | null;
  setCurrentRepuestoName: (name: string | null) => void;

  // Persistir repuesto seleccionado al cambiar de Alta/Baja rotación (mantener ambos)
  pdpRepuestoId: number | null;
  setPdpRepuestoId: (id: number | null) => void;
  poissonRepuestoId: number | null;
  setPoissonRepuestoId: (id: number | null) => void;
  
  // Form data persistence
  pdpData: PDPFormData | null;
  setPDPData: (data: PDPFormData | null) => void;
  
  poissonData: PoissonFormData | null;
  setPoissonData: (data: PoissonFormData | null) => void;
  
  cepData: CEPFormData | null;
  setCEPData: (data: CEPFormData | null) => void;
  
  // Annual demand from PDP to share with CEP
  sharedAnnualDemand: number | null;
  setSharedAnnualDemand: (demand: number | null) => void;

  // CEP modal: abrir desde cualquier página (sidebar, PDP, etc.)
  cepModalOpen: boolean;
  setCepModalOpen: (open: boolean) => void;
}

const AppContext = createContext<AppState | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  // Siempre modo oscuro
  React.useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  const [currentCriticalityAltaRotacion, setCurrentCriticalityAltaRotacion] = useState<Criticality>(null);
  const [currentCriticalityBajaRotacion, setCurrentCriticalityBajaRotacion] = useState<Criticality>(null);
  const [currentRepuestoCode, setCurrentRepuestoCode] = useState<string | null>(null);
  const [currentRepuestoName, setCurrentRepuestoName] = useState<string | null>(null);
  const [pdpRepuestoId, setPdpRepuestoId] = useState<number | null>(null);
  const [poissonRepuestoId, setPoissonRepuestoId] = useState<number | null>(null);

  // Form data
  const [pdpData, setPDPData] = useState<PDPFormData | null>(null);
  const [poissonData, setPoissonData] = useState<PoissonFormData | null>(null);
  const [cepData, setCEPData] = useState<CEPFormData | null>(null);
  const [sharedAnnualDemand, setSharedAnnualDemand] = useState<number | null>(null);
  const [cepModalOpen, setCepModalOpen] = useState(false);

  return (
    <AppContext.Provider
      value={{
        currentCriticalityAltaRotacion,
        setCurrentCriticalityAltaRotacion,
        currentCriticalityBajaRotacion,
        setCurrentCriticalityBajaRotacion,
        currentRepuestoCode,
        setCurrentRepuestoCode,
        currentRepuestoName,
        setCurrentRepuestoName,
        pdpRepuestoId,
        setPdpRepuestoId,
        poissonRepuestoId,
        setPoissonRepuestoId,
        pdpData,
        setPDPData,
        poissonData,
        setPoissonData,
        cepData,
        setCEPData,
        sharedAnnualDemand,
        setSharedAnnualDemand,
        cepModalOpen,
        setCepModalOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}
