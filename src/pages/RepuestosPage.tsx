import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { fetchJson, fetchApi } from "@/lib/api";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Package, Loader2, Trash2, TrendingUp, Zap, Plus, ImagePlus, X, Pencil } from "lucide-react";
import { AuthImage } from "@/components/AuthImage";

interface Repuesto {
  id: number;
  type: "ar" | "br";
  code: string | null;
  name: string | null;
  image: string | null;
  payload: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

const typeLabels: Record<string, string> = {
  ar: "Alta rotación (PDP)",
  br: "Baja rotación (Poisson)",
};

const typeIcons: Record<string, React.ReactNode> = {
  ar: <TrendingUp className="h-4 w-4" />,
  br: <Zap className="h-4 w-4" />,
};

export default function RepuestosPage() {
  const navigate = useNavigate();
  const [repuestos, setRepuestos] = useState<Repuesto[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newType, setNewType] = useState<"ar" | "br">("ar");
  const [newCode, setNewCode] = useState("");
  const [newName, setNewName] = useState("");
  const [newImage, setNewImage] = useState<string>("");
  const [newImageRename, setNewImageRename] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [renamingImage, setRenamingImage] = useState(false);
  const [uploads, setUploads] = useState<{ filename: string; url: string }[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [editRepuesto, setEditRepuesto] = useState<Repuesto | null>(null);
  const [editCode, setEditCode] = useState("");
  const [editName, setEditName] = useState("");
  const [editImage, setEditImage] = useState("");
  const [editImageRename, setEditImageRename] = useState("");
  const [editUploadingImage, setEditUploadingImage] = useState(false);
  const [editRenamingImage, setEditRenamingImage] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const editFileInputRef = useRef<HTMLInputElement>(null);

  const [filterSearch, setFilterSearch] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [justCreatedRepuesto, setJustCreatedRepuesto] = useState<{ id: number; type: "ar" | "br" } | null>(null);

  const filteredRepuestos = repuestos.filter((r) => {
    const q = filterSearch.trim().toLowerCase();
    const codeStr = (r.code?.trim() || "").toLowerCase();
    const nameStr = (r.name?.trim() || "").toLowerCase();
    const matchSearch = !q || codeStr.includes(q) || nameStr.includes(q);
    const matchType = filterType === "all" || r.type === filterType;
    return matchSearch && matchType;
  });

  const loadRepuestos = async () => {
    setLoading(true);
    try {
      const data = await fetchJson<{ repuestos: Repuesto[] }>("/api/repuestos");
      setRepuestos(data.repuestos);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al cargar repuestos");
      setRepuestos([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRepuestos();
  }, []);

  useEffect(() => {
    if (!createOpen && !editRepuesto) return;
    fetchJson<{ files: { filename: string; url: string }[] }>("/api/uploads")
      .then((data) => setUploads(data.files || []))
      .catch(() => setUploads([]));
  }, [createOpen, editRepuesto]);

  useEffect(() => {
    if (editRepuesto) {
      setEditCode(editRepuesto.code?.trim() || "");
      setEditName(editRepuesto.name?.trim() || "");
      setEditImage(editRepuesto.image?.trim() || "");
      setEditImageRename(editRepuesto.image?.trim() || "");
    }
  }, [editRepuesto]);

  useEffect(() => {
    setNewImageRename(newImage || "");
  }, [newImage]);

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetchApi("/api/uploads", { method: "POST", body: formData });
      const data = (await res.json()) as { filename?: string; error?: string };
      if (!res.ok) throw new Error(data?.error || "Error al subir");
      setNewImage(data.filename!);
      setNewImageRename(data.filename!);
      toast.success("Imagen subida; quedará vinculada al repuesto.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al subir imagen");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const handleRenameImage = async () => {
    if (!newImage || !newImageRename.trim() || newImageRename.trim() === newImage) return;
    setRenamingImage(true);
    try {
      const res = await fetchJson<{ filename: string }>(`/api/uploads/${encodeURIComponent(newImage)}`, {
        method: "PATCH",
        body: JSON.stringify({ filename: newImageRename.trim() }),
      });
      setNewImage(res.filename);
      setUploads((prev) => prev.map((u) => (u.filename === newImage ? { ...u, filename: res.filename, url: `/api/uploads/${res.filename}` } : u)));
      toast.success("Imagen renombrada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al renombrar");
    } finally {
      setRenamingImage(false);
    }
  };

  const handleDelete = async () => {
    if (deleteId == null) return;
    setDeleting(true);
    try {
      await fetchJson(`/api/repuestos/${deleteId}`, { method: "DELETE" });
      setRepuestos((prev) => prev.filter((r) => r.id !== deleteId));
      toast.success("Repuesto eliminado");
      setDeleteId(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al eliminar");
    } finally {
      setDeleting(false);
    }
  };

  const handleCreate = async () => {
    const code = newCode.trim();
    if (!code) {
      toast.error("El código es obligatorio");
      return;
    }
    setCreating(true);
    try {
      const repuesto = await fetchJson<Repuesto>("/api/repuestos", {
        method: "POST",
        body: JSON.stringify({
          type: newType,
          code,
          name: newName.trim() || undefined,
          image: newImage.trim() || undefined,
        }),
      });
      toast.success("Repuesto creado");
      setRepuestos((prev) => [...prev, repuesto]);
      setCreateOpen(false);
      setNewCode("");
      setNewName("");
      setNewImage("");
      setNewImageRename("");
      setNewType("ar");
      setJustCreatedRepuesto({ id: repuesto.id, type: newType });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al crear repuesto");
    } finally {
      setCreating(false);
    }
  };

  const handleEditUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEditUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetchApi("/api/uploads", { method: "POST", body: formData });
      const data = (await res.json()) as { filename?: string; error?: string };
      if (!res.ok) throw new Error(data?.error || "Error al subir");
      setEditImage(data.filename!);
      setEditImageRename(data.filename!);
      toast.success("Imagen subida.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al subir imagen");
    } finally {
      setEditUploadingImage(false);
      e.target.value = "";
    }
  };

  const handleEditRenameImage = async () => {
    if (!editImage || !editImageRename.trim() || editImageRename.trim() === editImage) return;
    setEditRenamingImage(true);
    try {
      const res = await fetchJson<{ filename: string }>(`/api/uploads/${encodeURIComponent(editImage)}`, {
        method: "PATCH",
        body: JSON.stringify({ filename: editImageRename.trim() }),
      });
      setEditImage(res.filename);
      setUploads((prev) => prev.map((u) => (u.filename === editImage ? { ...u, filename: res.filename, url: `/api/uploads/${res.filename}` } : u)));
      toast.success("Imagen renombrada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al renombrar");
    } finally {
      setEditRenamingImage(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editRepuesto) return;
    const code = editCode.trim();
    if (!code) {
      toast.error("El código es obligatorio");
      return;
    }
    setEditSaving(true);
    try {
      await fetchJson(`/api/repuestos/${editRepuesto.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          code,
          name: editName.trim() || null,
          image: editImage.trim() || null,
        }),
      });
      toast.success("Repuesto actualizado");
      setEditRepuesto(null);
      loadRepuestos();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setEditSaving(false);
    }
  };

  return (
    <div className="w-[calc(100%+3rem)] -m-6 h-full min-h-0 flex flex-col">
      <Card className="flex-1 flex flex-col min-h-0 rounded-none border-x-0 border-t-0 shadow-none">
        <CardHeader className="shrink-0">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <Package className="h-6 w-6 text-primary" />
              <CardTitle>Repuestos</CardTitle>
            </div>
            <Button className="rounded-xl" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Nuevo repuesto
            </Button>
          </div>
          <CardDescription>
            Materiales de alta o baja rotación. Creá uno y abrilo en Punto de Pedido o Baja Rotación para calcular y guardar el resultado en el repuesto.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col min-h-0 pt-0">
          {loading ? (
            <div className="flex flex-1 items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : repuestos.length === 0 ? (
            <div className="flex flex-1 items-center justify-center py-12">
              <p className="text-muted-foreground text-center">
                No hay repuestos. Creá uno con &quot;Nuevo repuesto&quot;.
              </p>
            </div>
          ) : (
            <>
<div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-4 p-3 rounded-lg bg-muted/50 border w-full">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="text-sm font-medium text-muted-foreground shrink-0">Buscar:</span>
                      <Input
                        placeholder="Por código o nombre..."
                        value={filterSearch}
                        onChange={(e) => setFilterSearch(e.target.value)}
                        className="h-9 min-w-0 flex-1"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-muted-foreground shrink-0">Tipo:</span>
                      <Select value={filterType} onValueChange={setFilterType}>
                        <SelectTrigger className="h-9 w-[220px] shrink-0">
                          <SelectValue placeholder="Tipo" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Todos los tipos</SelectItem>
                          <SelectItem value="ar">Alta rotación (PDP)</SelectItem>
                          <SelectItem value="br">Baja rotación (Poisson)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
              </div>
              <ScrollArea className="flex-1 min-h-0">
              <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[120px]">Imagen</TableHead>
                        <TableHead className="w-[140px]">Código</TableHead>
                        <TableHead className="w-[200px]">Nombre</TableHead>
                        <TableHead className="w-[200px]">Tipo</TableHead>
                        <TableHead className="text-right w-[140px]">Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredRepuestos.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                            Ningún repuesto coincide con los filtros.
                          </TableCell>
                        </TableRow>
                      ) : (
                      filteredRepuestos.map((r) => (
                        <TableRow key={r.id}>
                          <TableCell className="align-middle w-[120px] py-3">
                            {r.image ? (
                              <div className="w-20 h-20 rounded-xl overflow-hidden bg-muted/50 flex items-center justify-center shrink-0">
                                <AuthImage filename={r.image} alt="" className="w-full h-full object-cover" />
                              </div>
                            ) : (
                              <div className="w-20 h-20 rounded-xl bg-muted/30 flex items-center justify-center">
                                <span className="text-muted-foreground text-xs">—</span>
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="font-medium align-middle w-[140px]">
                            {r.code?.trim() || "—"}
                          </TableCell>
                          <TableCell className="align-middle w-[200px]">
                            {r.name?.trim() || "—"}
                          </TableCell>
                          <TableCell className="align-middle w-[200px]">
                            <Badge variant="outline" className="gap-1">
                              {typeIcons[r.type]}
                              {typeLabels[r.type] || r.type}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right align-middle w-[140px]">
                            <div className="flex items-center justify-end gap-1">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8 rounded-xl"
                                    onClick={() => setEditRepuesto(r)}
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Editar</TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8 rounded-xl border-destructive/50 text-destructive hover:bg-destructive/10"
                                    onClick={() => setDeleteId(r.id)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Eliminar</TooltipContent>
                              </Tooltip>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                      )}
                    </TableBody>
                  </Table>
              </ScrollArea>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={createOpen} onOpenChange={(open) => { setCreateOpen(open); if (!open) setNewCode(""); }}>
        <DialogContent className="rounded-2xl max-w-xl">
          <DialogHeader>
            <DialogTitle>Nuevo repuesto</DialogTitle>
          </DialogHeader>
          <div className="grid gap-5 py-2">
            <div className="grid gap-2">
              <Label>Tipo</Label>
              <Select value={newType} onValueChange={(v) => setNewType(v as "ar" | "br")}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ar">Alta rotación (Punto de Pedido)</SelectItem>
                  <SelectItem value="br">Baja rotación (Poisson)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Código</Label>
              <Input
                className="rounded-xl"
                placeholder="Ej: MOT-001"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label>Nombre (opcional)</Label>
              <Input
                className="rounded-xl"
                placeholder="Ej: Motor principal"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label>Imagen (opcional)</Label>
              <p className="text-muted-foreground text-sm">Subí una imagen o elegí una ya subida; quedará vinculada al repuesto.</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                className="hidden"
                onChange={handleUploadImage}
                disabled={uploadingImage}
              />
              {newImage ? (
                <div className="rounded-xl border bg-muted/30 p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-28 h-28 rounded-lg overflow-hidden bg-muted/50 shrink-0 flex items-center justify-center">
                      <AuthImage filename={newImage} alt="" className="w-full h-full object-contain" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium truncate">{newImage}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="shrink-0 h-8 w-8"
                          onClick={() => { setNewImage(""); setNewImageRename(""); }}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex gap-2 items-center">
                        <Input
                          className="rounded-lg h-9 text-sm flex-1"
                          placeholder="Nombre del archivo (ej: motor-principal.jpg)"
                          value={newImageRename}
                          onChange={(e) => setNewImageRename(e.target.value)}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="rounded-lg shrink-0"
                          onClick={handleRenameImage}
                          disabled={renamingImage || !newImageRename.trim() || newImageRename.trim() === newImage}
                        >
                          {renamingImage ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pencil className="h-4 w-4" />}
                          <span className="ml-1.5">Renombrar</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-xl w-full"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImage}
                  >
                    {uploadingImage ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <ImagePlus className="h-4 w-4 mr-2" />
                    )}
                    Subir imagen
                  </Button>
                  {uploads.length > 0 && (
                    <>
                      <p className="text-muted-foreground text-xs mt-1">O elegir una ya subida (se muestra la imagen):</p>
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-40 overflow-auto">
                        {uploads.map((u) => (
                          <button
                            key={u.filename}
                            type="button"
                            onClick={() => { setNewImage(u.filename); setNewImageRename(u.filename); }}
                            className="rounded-lg border-2 border-transparent hover:border-primary/50 overflow-hidden flex flex-col items-center bg-muted/30 transition-colors"
                          >
                            <div className="w-full aspect-square flex items-center justify-center bg-muted/50">
                              <AuthImage filename={u.filename} alt="" className="w-full h-full object-cover" />
                            </div>
                            <span className="text-xs truncate w-full px-1 py-0.5 text-center" title={u.filename}>{u.filename}</span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)} disabled={creating}>
              Cancelar
            </Button>
            <Button onClick={handleCreate} disabled={creating || !newCode.trim()}>
              {creating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creando…
                </>
              ) : (
                "Crear y abrir"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editRepuesto != null} onOpenChange={(open) => !open && setEditRepuesto(null)}>
        <DialogContent className="rounded-2xl max-w-xl">
          <DialogHeader>
            <DialogTitle>Editar repuesto</DialogTitle>
          </DialogHeader>
          {editRepuesto && (
            <div className="grid gap-5 py-2">
              <div className="grid gap-2">
                <Label>Código</Label>
                <Input
                  className="rounded-xl"
                  placeholder="Ej: MOT-001"
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label>Nombre (opcional)</Label>
                <Input
                  className="rounded-xl"
                  placeholder="Ej: Motor principal"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label>Imagen (opcional)</Label>
                <input
                  ref={editFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  className="hidden"
                  onChange={handleEditUploadImage}
                  disabled={editUploadingImage}
                />
                {editImage ? (
                  <div className="rounded-xl border bg-muted/30 p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-28 h-28 rounded-lg overflow-hidden bg-muted/50 shrink-0 flex items-center justify-center">
                        <AuthImage filename={editImage} alt="" className="w-full h-full object-contain" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium truncate">{editImage}</span>
                          <Button type="button" variant="ghost" size="icon" className="shrink-0 h-8 w-8" onClick={() => { setEditImage(""); setEditImageRename(""); }}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="flex gap-2 items-center">
                          <Input
                            className="rounded-lg h-9 text-sm flex-1"
                            placeholder="Nombre del archivo"
                            value={editImageRename}
                            onChange={(e) => setEditImageRename(e.target.value)}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="rounded-lg shrink-0"
                            onClick={handleEditRenameImage}
                            disabled={editRenamingImage || !editImageRename.trim() || editImageRename.trim() === editImage}
                          >
                            {editRenamingImage ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pencil className="h-4 w-4" />}
                            <span className="ml-1.5">Renombrar</span>
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      className="rounded-xl w-full"
                      onClick={() => editFileInputRef.current?.click()}
                      disabled={editUploadingImage}
                    >
                      {editUploadingImage ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ImagePlus className="h-4 w-4 mr-2" />}
                      Subir imagen
                    </Button>
                    {uploads.length > 0 && (
                      <>
                        <p className="text-muted-foreground text-xs mt-1">O elegir una ya subida:</p>
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-40 overflow-auto">
                          {uploads.map((u) => (
                            <button
                              key={u.filename}
                              type="button"
                              onClick={() => { setEditImage(u.filename); setEditImageRename(u.filename); }}
                              className="rounded-lg border-2 border-transparent hover:border-primary/50 overflow-hidden flex flex-col items-center bg-muted/30 transition-colors"
                            >
                              <div className="w-full aspect-square flex items-center justify-center bg-muted/50">
                                <AuthImage filename={u.filename} alt="" className="w-full h-full object-cover" />
                              </div>
                              <span className="text-xs truncate w-full px-1 py-0.5 text-center" title={u.filename}>{u.filename}</span>
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditRepuesto(null)} disabled={editSaving}>Cancelar</Button>
            <Button onClick={handleSaveEdit} disabled={editSaving || !editCode.trim()}>
              {editSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteId != null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar repuesto?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. El repuesto se borrará permanentemente.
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

      <Dialog open={justCreatedRepuesto != null} onOpenChange={(open) => !open && setJustCreatedRepuesto(null)}>
        <DialogContent className="rounded-2xl max-w-sm">
          <DialogHeader>
            <DialogTitle>Repuesto creado</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground text-sm">
            {justCreatedRepuesto?.type === "ar"
              ? "¿Ir a Punto de Pedido para trabajar en este repuesto?"
              : "¿Ir a Baja rotación (Poisson) para trabajar en este repuesto?"}
          </p>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setJustCreatedRepuesto(null)}>
              No, quedarme aquí
            </Button>
            <Button
              onClick={() => {
                if (!justCreatedRepuesto) return;
                if (justCreatedRepuesto.type === "ar") navigate("/pdp", { state: { repuestoId: justCreatedRepuesto.id } });
                else navigate("/poisson", { state: { repuestoId: justCreatedRepuesto.id } });
                setJustCreatedRepuesto(null);
              }}
            >
              Sí, ir ahora
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
