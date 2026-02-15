import { Link } from "react-router-dom";
import { TrendingUp, Zap, Package } from "lucide-react";
import { cn } from "@/lib/utils";

const calculationTypes = [
  {
    id: "high-rotation",
    title: "Materiales de alta rotación",
    href: "/pdp",
    icon: TrendingUp,
    accent: "amber",
  },
  {
    id: "low-rotation",
    title: "Materiales de baja rotación",
    href: "/poisson",
    icon: Zap,
    accent: "orange",
  },
];

export default function Dashboard() {
  return (
    <div className="h-full min-h-0 flex flex-col bg-zinc-900 text-zinc-100 rounded-2xl overflow-hidden">
      {/* Hero */}
      <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-zinc-800 via-zinc-800 to-zinc-900 border-b border-amber-500/20 px-6 py-6">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMzLjMxNCAwIDYgMi42ODYgNiA2cy0yLjY4NiA2LTYgNi02LTIuNjg2LTYtNiAyLjY4Ni02IDYtNiIgc3Ryb2tlPSIjZjU5ZDMxIiBzdHJva2Utb3BhY2l0eT0iLjA4Ii8+PC9nPjwvc3ZnPg==')] opacity-40" />
        <div className="relative flex items-center justify-center gap-4 flex-wrap">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/20 border border-amber-500/40">
            <Package className="h-6 w-6 text-amber-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Optimización de Inventarios
            </h1>
            <p className="text-sm text-zinc-400">
              Herramientas para gestión de mantenimiento y repuestos
            </p>
          </div>
        </div>
      </div>

      {/* Solo dos botones grandes y claros */}
      <div className="flex-1 min-h-0 flex items-center justify-center p-8 md:p-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 w-full max-w-2xl">
          {calculationTypes.map((type, i) => (
            <Link
              key={type.id}
              to={type.href}
              className={cn(
                "group flex flex-col items-center justify-center rounded-2xl border-2 py-12 px-8 transition-all duration-200 hover:scale-[1.02] hover:shadow-2xl focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-zinc-900",
                type.accent === "amber"
                  ? "bg-zinc-800/90 border-amber-500/40 hover:border-amber-500 focus:ring-amber-500"
                  : "bg-zinc-800/90 border-orange-500/40 hover:border-orange-500 focus:ring-orange-500"
              )}
            >
              <div
                className={cn(
                  "flex h-16 w-16 items-center justify-center rounded-2xl mb-5",
                  type.accent === "amber"
                    ? "bg-gradient-to-br from-amber-500 to-amber-600 text-white"
                    : "bg-gradient-to-br from-orange-500 to-orange-600 text-white"
                )}
              >
                <type.icon className="h-8 w-8" />
              </div>
              <h2 className="text-xl md:text-2xl font-bold text-white text-center">
                {type.title}
              </h2>
            </Link>
          ))}
        </div>
      </div>

      {/* Pie */}
      <div className="shrink-0 px-6 py-3 border-t border-zinc-700/50 flex items-center justify-center">
        <span className="text-xs text-zinc-500">
          Sistema OPTIM — Optimización de inventarios para mantenimiento industrial
        </span>
      </div>
    </div>
  );
}
