import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { fetchJson } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { useAuth } from "@/context/AuthContext";
import { Shield, UserCheck, UserX, Loader2, Users, Trash2 } from "lucide-react";

interface AdminUser {
  id: number;
  email: string;
  name: string | null;
  role: string;
  status: string;
  created_at: string;
}

const statusLabels: Record<string, string> = {
  pending: "Pendiente de aprobación",
  active: "Activo",
  disabled: "Deshabilitado",
};

const statusBadgeClass: Record<string, string> = {
  pending: "text-xs bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/40",
  active: "text-xs bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/40",
  disabled: "text-xs bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/40",
};

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"pending" | "activos">("activos");
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteUserToConfirm, setDeleteUserToConfirm] = useState<number | null>(null);

  const [pendingCount, setPendingCount] = useState<number | null>(null);

  const [filterSearch, setFilterSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterRole, setFilterRole] = useState<string>("all");
  const [page, setPage] = useState(1);

  const PAGE_SIZE = 10;

  const filteredUsers = users.filter((u) => {
    const q = filterSearch.trim().toLowerCase();
    const matchSearch = !q || u.email.toLowerCase().includes(q) || (u.name?.toLowerCase().includes(q) ?? false);
    const matchStatus = filterStatus === "all" || u.status === filterStatus;
    const matchRole = filterRole === "all" || u.role === filterRole;
    return matchSearch && matchStatus && matchRole;
  });

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedUsers = filteredUsers.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [filterSearch, filterStatus, filterRole, tab]);

  const loadUsers = async (statusFilter: "pending" | "activos") => {
    setLoading(true);
    try {
      const url = `/api/admin/users?status=${statusFilter}`;
      const data = await fetchJson<{ users: AdminUser[] }>(url);
      setUsers(data.users);
      if (statusFilter === "pending") setPendingCount(data.users.length);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al cargar usuarios");
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const loadPendingCount = async () => {
    try {
      const data = await fetchJson<{ users: AdminUser[] }>("/api/admin/users?status=pending");
      setPendingCount(data.users.length);
    } catch {
      setPendingCount(null);
    }
  };

  useEffect(() => {
    loadUsers(tab);
    if (tab === "pending") loadPendingCount();
    setFilterStatus("all");
  }, [tab]);

  useEffect(() => {
    loadPendingCount();
  }, []);

  const handleStatus = async (userId: number, newStatus: "active" | "disabled") => {
    setUpdatingId(userId);
    try {
      await fetchJson(`/api/admin/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      toast.success(
        newStatus === "active" ? "Usuario aprobado" : "Usuario deshabilitado"
      );
      setUsers((prev) => {
        if (tab === "pending" && newStatus === "active")
          return prev.filter((u) => u.id !== userId);
        return prev.map((u) =>
          u.id === userId ? { ...u, status: newStatus } : u
        );
      });
      if (tab === "pending" && newStatus === "active")
        setPendingCount((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al actualizar");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (userId: number) => {
    if (currentUser?.id === userId) return;
    setDeletingId(userId);
    try {
      await fetchJson(`/api/admin/users/${userId}`, { method: "DELETE" });
      toast.success("Usuario eliminado");
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      if (tab === "pending") setPendingCount((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al eliminar");
    } finally {
      setDeletingId(null);
      setDeleteUserToConfirm(null);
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

  return (
    <TooltipProvider>
      <div className="w-full max-w-full min-w-0 flex-1 min-h-0 flex flex-col overflow-hidden">
        <Card className="flex-1 flex flex-col min-h-0 min-w-0 rounded-none border-x-0 border-t-0 shadow-none overflow-hidden">
          <CardHeader className="shrink-0">
            <div className="flex items-center gap-2">
              <Shield className="h-6 w-6 text-primary" />
              <CardTitle>Administración de usuarios</CardTitle>
            </div>
            <CardDescription>
              Aprobá nuevos usuarios, deshabilitá o rehabilitá cuentas. Los <strong>pendientes</strong> son
              registros que aún no aprobaste; los <strong>deshabilitados</strong> son cuentas que desactivaste.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col min-h-0 pt-0">
            <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)} className="flex-1 flex flex-col min-h-0">
              <TabsList className="grid w-full grid-cols-2 shrink-0 max-w-sm">
                <TabsTrigger value="activos">Activos</TabsTrigger>
                <TabsTrigger value="pending" className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Pendientes
                  {pendingCount !== null && pendingCount > 0 && (
                    <span className="ml-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-xs font-bold text-white">
                      {pendingCount > 99 ? "99+" : pendingCount}
                    </span>
                  )}
                </TabsTrigger>
              </TabsList>
              <TabsContent value={tab} className="flex-1 flex flex-col min-h-0 mt-6 data-[state=inactive]:hidden">
                {loading ? (
                  <div className="flex flex-1 items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : users.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center">
                    <p className="text-muted-foreground text-center">
                      No hay usuarios en esta categoría.
                    </p>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col min-h-0 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 mb-4 p-4 rounded-lg bg-muted/50 border shrink-0">
                      <div className="flex items-center gap-2 min-w-0 flex-1 basis-full sm:basis-0 sm:flex-1">
                        <span className="text-sm font-medium text-muted-foreground shrink-0">Email o nombre:</span>
                        <Input
                          placeholder="Buscar por email o nombre..."
                          value={filterSearch}
                          onChange={(e) => setFilterSearch(e.target.value)}
                          className="h-11 min-w-[260px] flex-1 max-w-[520px] text-base"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-muted-foreground shrink-0">Estado:</span>
                        <Select value={filterStatus} onValueChange={setFilterStatus}>
                          <SelectTrigger className="h-11 w-[280px] min-w-[280px] shrink-0 text-base">
                            <SelectValue placeholder="Estado" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Todos los estados</SelectItem>
                            {tab === "activos" && (
                              <>
                                <SelectItem value="active">Activo</SelectItem>
                                <SelectItem value="disabled">Deshabilitado</SelectItem>
                              </>
                            )}
                            {tab === "pending" && <SelectItem value="pending">Pendiente</SelectItem>}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-muted-foreground shrink-0">Rol:</span>
                        <Select value={filterRole} onValueChange={setFilterRole}>
                          <SelectTrigger className="h-11 w-[220px] min-w-[220px] shrink-0 text-base">
                            <SelectValue placeholder="Rol" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Todos los roles</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="user">Usuario</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      {(filterSearch.trim() || filterStatus !== "all" || filterRole !== "all") && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-11 px-4 shrink-0 text-base"
                          onClick={() => {
                            setFilterSearch("");
                            setFilterStatus("all");
                            setFilterRole("all");
                          }}
                        >
                          Limpiar
                        </Button>
                      )}
                    </div>
                    <ScrollArea className="flex-1 min-h-0 min-w-0 overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Email</TableHead>
                          <TableHead>Nombre</TableHead>
                          <TableHead>Rol</TableHead>
                          <TableHead className="min-w-[10rem] w-40">Estado</TableHead>
                          <TableHead>Registro</TableHead>
                          <TableHead className="text-right w-20 min-w-20">Acciones</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredUsers.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                              Ningún usuario coincide con los filtros.
                            </TableCell>
                          </TableRow>
                        ) : (
                        paginatedUsers.map((u) => (
                          <TableRow key={u.id}>
                            <TableCell className="font-medium">{u.email}</TableCell>
                            <TableCell>{u.name || "—"}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{u.role === "admin" ? "Admin" : "Usuario"}</Badge>
                            </TableCell>
                            <TableCell className="min-w-[10rem] w-40">
                              <Badge variant="outline" className={statusBadgeClass[u.status] || ""}>
                                {statusLabels[u.status] || u.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-muted-foreground text-sm">
                              {formatDate(u.created_at)}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                {u.status === "pending" && (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        size="icon"
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white border-0"
                                        disabled={updatingId === u.id}
                                        onClick={() => handleStatus(u.id, "active")}
                                      >
                                        {updatingId === u.id ? (
                                          <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                          <UserCheck className="h-4 w-4" />
                                        )}
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Aprobar</TooltipContent>
                                  </Tooltip>
                                )}
                                {u.status === "active" && u.role !== "admin" && (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        size="icon"
                                        className="bg-amber-500 hover:bg-amber-600 text-white border-0"
                                        disabled={updatingId === u.id}
                                        onClick={() => handleStatus(u.id, "disabled")}
                                      >
                                        {updatingId === u.id ? (
                                          <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                          <UserX className="h-4 w-4" />
                                        )}
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Deshabilitar</TooltipContent>
                                  </Tooltip>
                                )}
                                {u.status === "disabled" && (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        size="icon"
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white border-0"
                                        disabled={updatingId === u.id}
                                        onClick={() => handleStatus(u.id, "active")}
                                      >
                                        {updatingId === u.id ? (
                                          <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                          <UserCheck className="h-4 w-4" />
                                        )}
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Habilitar</TooltipContent>
                                  </Tooltip>
                                )}
                                {currentUser?.id !== u.id && (
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        size="icon"
                                        variant="destructive"
                                        className="bg-red-600 hover:bg-red-700 text-white border-0"
                                        disabled={deletingId === u.id}
                                        onClick={() => setDeleteUserToConfirm(u.id)}
                                      >
                                        {deletingId === u.id ? (
                                          <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                          <Trash2 className="h-4 w-4" />
                                        )}
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>Eliminar</TooltipContent>
                                  </Tooltip>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                        )}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                    {filteredUsers.length > 0 && (
                      <div className="flex items-center justify-between gap-4 mt-4 pt-4 border-t shrink-0 pb-1">
                        <p className="text-sm text-muted-foreground">
                          Mostrando {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filteredUsers.length)} de {filteredUsers.length} usuarios
                        </p>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={currentPage <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                          >
                            Anterior
                          </Button>
                          <span className="text-sm font-medium min-w-[8rem] text-center">
                            Página {currentPage} de {totalPages}
                          </span>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={currentPage >= totalPages}
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                          >
                            Siguiente
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

      <AlertDialog open={deleteUserToConfirm != null} onOpenChange={(open) => !open && setDeleteUserToConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar usuario?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteUserToConfirm != null && (() => {
                const u = users.find((x) => x.id === deleteUserToConfirm);
                return u
                  ? `Se eliminará permanentemente a ${u.email}${u.name ? ` (${u.name})` : ""}. Esta acción no se puede deshacer.`
                  : "Esta acción no se puede deshacer.";
              })()}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingId !== null}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteUserToConfirm != null && handleDelete(deleteUserToConfirm)}
              disabled={deletingId !== null}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deletingId !== null ? (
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
    </TooltipProvider>
  );
}
