import React, { createContext, useContext } from "react";

type SetHeaderActions = (node: React.ReactNode) => void;

const AltaRotacionHeaderContext = createContext<SetHeaderActions | null>(null);

export function useAltaRotacionHeaderActions() {
  return useContext(AltaRotacionHeaderContext);
}

export const AltaRotacionHeaderProvider = AltaRotacionHeaderContext.Provider;
