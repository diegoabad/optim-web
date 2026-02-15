import { Outlet } from "react-router-dom";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { AppHeader } from "./AppHeader";
import { CEPModal } from "@/components/CEPModal";
import { useApp } from "@/context/AppContext";

interface MainLayoutProps {
  title?: string;
}

export function MainLayout({ title }: MainLayoutProps) {
  const { cepModalOpen, setCepModalOpen, sharedAnnualDemand } = useApp();

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <SidebarInset className="flex flex-col flex-1">
          <AppHeader title={title} />
          <main className="flex-1 flex flex-col min-h-0 overflow-auto p-6 max-wide:p-4 max-xl:p-3 bg-background">
            <Outlet />
          </main>
        </SidebarInset>
      </div>
      <CEPModal
        open={cepModalOpen}
        onOpenChange={setCepModalOpen}
        initialAnnualDemand={sharedAnnualDemand ?? undefined}
      />
    </SidebarProvider>
  );
}
