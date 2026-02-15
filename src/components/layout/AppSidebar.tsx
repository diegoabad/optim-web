import { Home, TrendingUp, Zap, Shield } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";

const appVersion = import.meta.env.VITE_APP_VERSION || "1.0.0";

const navCálculos = [
  { title: "Inicio", url: "/", icon: Home },
  { title: "Mat. Alta Rotación", url: "/pdp", icon: TrendingUp },
  { title: "Mat. Baja Rotación", url: "/poisson", icon: Zap },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const { user } = useAuth();

  const extraNav = user?.role === "admin"
    ? [{ title: "Administrar usuarios", url: "/admin", icon: Shield }]
    : [];

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className={cn("p-4", collapsed && "flex items-center justify-center p-2")}>
        <div className={cn("flex flex-col min-w-0", collapsed && "items-center justify-center w-full")}>
          {collapsed ? (
            <span
              className="flex items-center justify-center font-bold text-2xl tracking-tight bg-gradient-to-r from-amber-400 via-orange-400 to-yellow-500 bg-clip-text text-transparent select-none"
              aria-label="OPTIM"
            >
              O
            </span>
          ) : (
            <span className="font-bold text-2xl tracking-tight">
              <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-yellow-500 bg-clip-text text-transparent">OPTIM</span>
              <span className="text-sm font-normal text-sidebar-foreground/60 ml-1.5 align-middle">v{appVersion}</span>
            </span>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="pt-2">
        {/* Inicio, Mat. Alta Rotación, Mat. Baja Rotación */}
        <SidebarGroup className="pt-0">
          <SidebarGroupContent>
            <SidebarMenu>
              {navCálculos.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={location.pathname === item.url}
                    tooltip={item.title}
                  >
                    <NavLink
                      to={item.url}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200",
                        location.pathname === item.url
                          ? "bg-sidebar-accent text-sidebar-primary font-medium"
                          : "text-sidebar-foreground/90 hover:bg-sidebar-accent/40 hover:text-sidebar-foreground"
                      )}
                    >
                      <item.icon className="h-5 w-5 shrink-0" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {extraNav.length > 0 && (
          <>
            <Separator className="my-2 bg-sidebar-border" />
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  {extraNav.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        isActive={location.pathname === item.url}
                        tooltip={item.title}
                      >
                        <NavLink
                          to={item.url}
                          className={cn(
                            "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200",
                            location.pathname === item.url
                              ? "bg-sidebar-accent text-sidebar-primary font-medium"
                              : "text-sidebar-foreground/90 hover:bg-sidebar-accent/40 hover:text-sidebar-foreground"
                          )}
                        >
                          <item.icon className="h-5 w-5 shrink-0" />
                          {!collapsed && <span>{item.title}</span>}
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </>
        )}

      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-sidebar-border flex flex-col gap-3">
        {!collapsed && (
          <>
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-medium text-amber-500/90 uppercase tracking-wider">
                Autor intelectual
              </span>
              <a
                href="https://www.linkedin.com/in/jose-contreras-marquezuez/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-sidebar-foreground/80 hover:text-amber-500 underline underline-offset-2 w-fit"
              >
                José Contreras Márquez
              </a>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-medium text-amber-500/90 uppercase tracking-wider">
                Desarrollado por
              </span>
              <a
                href="https://www.linkedin.com/in/diegoabad-fullstack/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-sidebar-foreground/80 hover:text-amber-500 underline underline-offset-2 w-fit"
              >
                Diego Agustín Abad
              </a>
            </div>
          </>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
