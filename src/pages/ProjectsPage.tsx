import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { fetchJson } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FolderOpen, Loader2, Trash2, TrendingUp, Zap, Calculator, Eye, GitCompare } from "lucide-react";
import { ViewProjectModal } from "@/components/ViewProjectModal";
import { CompareProjectsModal } from "@/components/CompareProjectsModal";
import { Checkbox } from "@/components/ui/checkbox";

interface Project {
  id: number;
  name: string;
  type: "pdp" | "poisson" | "cep";
  payload: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

const typeLabels: Record<string, string> = {
  pdp: "Punto de Pedido",
  poisson: "Baja Rotación",
  cep: "Cantidad Económica",
};

const typeIcons: Record<string, React.ReactNode> = {
  pdp: <TrendingUp className="h-4 w-4" />,
  poisson: <Zap className="h-4 w-4" />,
  cep: <Calculator className="h-4 w-4" />,
};

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [viewProject, setViewProject] = useState<Project | null>(null);
  const [compareMode, setCompareMode] = useState(false);
  const [compareSelection, setCompareSelection] = useState<Project[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);

  const [filterSearch, setFilterSearch] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterRepuesto, setFilterRepuesto] = useState<string>("all");
  const [filterCriticidad, setFilterCriticidad] = useState<string>("all");

  const filteredProjects = projects.filter((p) => {
    const q = filterSearch.trim().toLowerCase();
    const matchSearch = !q || p.name.toLowerCase().includes(q);
    const matchType = filterType === "all" || p.type === filterType;
    const hasRepuesto = !!(p.payload as Record<string, unknown> | undefined)?.repuestoName;
    const matchRepuesto =
      filterRepuesto === "all" ||
      (filterRepuesto === "con" && hasRepuesto) ||
      (filterRepuesto === "sin" && !hasRepuesto);
    const criticality = (p.payload?.results as Record<string, unknown> | undefined)?.criticality;
    const criticalityStr = criticality != null ? String(criticality).toLowerCase() : "";
    const matchCriticidad =
      filterCriticidad === "all" || criticalityStr === filterCriticidad;
    return matchSearch && matchType && matchRepuesto && matchCriticidad;
  });

  const loadProjects = async () => {
    setLoading(true);
    try {
      const data = await fetchJson<{ projects: Project[] }>("/api/projects");
      setProjects(data.projects);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al cargar proyectos");
      setProjects([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleDelete = async () => {
    if (deleteId == null) return;
    setDeleting(true);
    try {
      await fetchJson(`/api/projects/${deleteId}`, { method: "DELETE" });
      setProjects((prev) => prev.filter((p) => p.id !== deleteId));
      toast.success("Proyecto eliminado");
      setDeleteId(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al eliminar");
    } finally {
      setDeleting(false);
    }
  };

  const formatDate = (s: string) => {
    try {
      return new Date(s).toLocaleDateString("es", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return s;
    }
  };

  const canAddToCompare = (p: Project) => {
    if (compareSelection.length >= 3) return false;
    if (compareSelection.length === 0) return true;
    return compareSelection[0].type === p.type;
  };

  const isCompareSelected = (p: Project) => compareSelection.some((s) => s.id === p.id);

  const toggleCompare = (p: Project) => {
    if (isCompareSelected(p)) {
      setCompareSelection((prev) => prev.filter((s) => s.id !== p.id));
    } else if (canAddToCompare(p)) {
      setCompareSelection((prev) => [...prev, p].slice(0, 3));
    }
  };

  const openCompareModal = () => {
    if (compareSelection.length >= 2) setCompareModalOpen(true);
  };

  return (
    <div className="w-[calc(100%+3rem)] -m-6 h-full min-h-0 flex flex-col">
      <Card className="flex-1 flex flex-col min-h-0 rounded-none border-x-0 border-t-0 shadow-none">
        <CardHeader className="shrink-0">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-6 w-6 text-primary" />
            <CardTitle>Mis proyectos</CardTitle>
          </div>
          <CardDescription>
            Proyectos guardados desde Punto de Pedido, Baja Rotación o Cantidad Económica. Abrí uno para cargar sus datos.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col min-h-0 pt-0">
          {loading ? (
            <div className="flex flex-1 items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : projects.length === 0 ? (
            <div className="flex flex-1 items-center justify-center py-12">
              <p className="text-muted-foreground text-center">
                No hay proyectos guardados. Guardá uno desde Punto de Pedido, Baja Rotación o Cantidad Económica.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-4 p-3 rounded-lg bg-muted/50 border w-full">
                <div className="flex items-center gap-2">
                  <Button
                    variant={compareMode ? "default" : "outline"}
                    size="sm"
                    className="rounded-xl shrink-0"
                    onClick={() => { setCompareMode((v) => !v); if (compareMode) setCompareSelection([]); }}
                  >
                    <GitCompare className="h-4 w-4 mr-1.5" />
                    Comparar
                  </Button>
                  {compareMode && (
                    <span className="text-xs text-muted-foreground">Máximo 3 proyectos</span>
                  )}
                  {compareMode && compareSelection.length >= 2 && (
                    <Button size="sm" className="rounded-xl bg-amber-600 hover:bg-amber-500" onClick={openCompareModal}>
                      Ver comparación ({compareSelection.length})
                    </Button>
                  )}
                </div>
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="text-sm font-medium text-muted-foreground shrink-0">Nombre:</span>
                  <Input
                    placeholder="Buscar por nombre..."
                    value={filterSearch}
                    onChange={(e) => setFilterSearch(e.target.value)}
                    className="h-9 min-w-0 flex-1"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-muted-foreground shrink-0">Tipo:</span>
                  <Select value={filterType} onValueChange={setFilterType}>
                    <SelectTrigger className="h-9 w-[200px] shrink-0">
                      <SelectValue placeholder="Tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los tipos</SelectItem>
                      <SelectItem value="pdp">Punto de Pedido</SelectItem>
                      <SelectItem value="poisson">Baja Rotación</SelectItem>
                      <SelectItem value="cep">Cantidad Económica</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-muted-foreground shrink-0">Repuesto:</span>
                  <Select value={filterRepuesto} onValueChange={setFilterRepuesto}>
                    <SelectTrigger className="h-9 w-[160px] shrink-0">
                      <SelectValue placeholder="Repuesto" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      <SelectItem value="con">Con repuesto</SelectItem>
                      <SelectItem value="sin">Sin repuesto</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-muted-foreground shrink-0">Criticidad:</span>
                  <Select value={filterCriticidad} onValueChange={setFilterCriticidad}>
                    <SelectTrigger className="h-9 w-[120px] shrink-0">
                      <SelectValue placeholder="Criticidad" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas</SelectItem>
                      <SelectItem value="alta">Alta</SelectItem>
                      <SelectItem value="media">Media</SelectItem>
                      <SelectItem value="baja">Baja</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <ScrollArea className="flex-1 min-h-0">
              <Table>
                    <TableHeader>
                      <TableRow>
                        {compareMode && <TableHead className="w-12 text-center">Comparar</TableHead>}
                        <TableHead className="w-[200px]">Nombre</TableHead>
                        <TableHead className="w-[200px]">Tipo</TableHead>
                        <TableHead>Repuesto</TableHead>
                        <TableHead>Criticidad</TableHead>
                        <TableHead>Última actualización</TableHead>
                        <TableHead className="text-right min-w-[280px] w-72">Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredProjects.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={compareMode ? 7 : 6} className="text-center text-muted-foreground py-8">
                            Ningún proyecto coincide con los filtros.
                          </TableCell>
                        </TableRow>
                      ) : (
                      filteredProjects.map((p) => {
                        const criticality = (p.payload?.results as Record<string, unknown> | undefined)?.criticality;
                        const criticalityLabel = (p.type === "pdp" || p.type === "poisson") && criticality != null
                          ? String(criticality).charAt(0).toUpperCase() + String(criticality).slice(1).toLowerCase()
                          : "—";
                        const repuestoName = (p.payload as Record<string, unknown> | undefined)?.repuestoName as string | undefined;
                        return (
                        <TableRow key={p.id}>
                          {compareMode && (
                            <TableCell className="text-center w-12">
                              <Checkbox
                                checked={isCompareSelected(p)}
                                disabled={!canAddToCompare(p)}
                                onCheckedChange={() => toggleCompare(p)}
                                title={!canAddToCompare(p) ? (compareSelection.length >= 3 ? "Máximo 3 proyectos" : "Solo del mismo tipo") : "Incluir en comparación"}
                              />
                            </TableCell>
                          )}
                          <TableCell className="font-medium w-[200px]">{p.name}</TableCell>
                          <TableCell className="w-[200px]">
                            <Badge variant="outline" className="gap-1">
                              {typeIcons[p.type]}
                              {typeLabels[p.type] || p.type}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            {repuestoName ?? "—"}
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            {criticalityLabel}
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            {formatDate(p.updated_at)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8 rounded-xl"
                                    onClick={() => setViewProject(p)}
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Ver</TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8 rounded-xl border-destructive/50 text-destructive hover:bg-destructive/10"
                                    onClick={() => setDeleteId(p.id)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Borrar</TooltipContent>
                              </Tooltip>
                            </div>
                          </TableCell>
                        </TableRow>
                      );})
                      )}
                    </TableBody>
                  </Table>
              </ScrollArea>
            </>
          )}
        </CardContent>
      </Card>

      <ViewProjectModal
        project={viewProject}
        open={viewProject != null}
        onOpenChange={(open) => !open && setViewProject(null)}
        onRename={(projectId, newName) => {
          setViewProject((prev) => (prev && prev.id === projectId ? { ...prev, name: newName } : prev));
          setProjects((prev) => prev.map((p) => (p.id === projectId ? { ...p, name: newName } : p)));
        }}
      />
      <CompareProjectsModal
        projects={compareSelection}
        open={compareModalOpen}
        onOpenChange={setCompareModalOpen}
      />

      <AlertDialog open={deleteId != null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar proyecto?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. El proyecto se borrará permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Eliminando…
                </>
              ) : (
                "Eliminar"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
