import { useState, useEffect, useRef } from "react";
import { toast } from "react-toastify";
import { fetchApi, fetchJson } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { ImagePlus, Loader2, Trash2, Pencil } from "lucide-react";
import { AuthImage } from "@/components/AuthImage";

interface UploadedFile {
  filename: string;
  url: string;
}

export default function UploadsPage() {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleteFilename, setDeleteFilename] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [renameFilename, setRenameFilename] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renaming, setRenaming] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [filterSearch, setFilterSearch] = useState("");

  const filteredFiles = files.filter((f) => {
    const q = filterSearch.trim().toLowerCase();
    return !q || f.filename.toLowerCase().includes(q);
  });

  const loadFiles = async () => {
    setLoading(true);
    try {
      const data = await fetchJson<{ files: UploadedFile[] }>("/api/uploads");
      setFiles(data.files);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al cargar imágenes");
      setFiles([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFiles();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetchApi("/api/uploads", { method: "POST", body: formData });
      const data = (await res.json()) as { filename?: string; error?: string };
      if (!res.ok) throw new Error(data?.error || "Error al subir");
      toast.success("Imagen subida");
      loadFiles();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al subir imagen");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleDelete = async () => {
    if (!deleteFilename) return;
    setDeleting(true);
    try {
      await fetchApi(`/api/uploads/${encodeURIComponent(deleteFilename)}`, { method: "DELETE" });
      setFiles((prev) => prev.filter((f) => f.filename !== deleteFilename));
      toast.success("Imagen eliminada");
      setDeleteFilename(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al eliminar");
    } finally {
      setDeleting(false);
    }
  };

  const openRename = (filename: string) => {
    setRenameFilename(filename);
    setRenameValue(filename);
  };

  const handleRename = async () => {
    if (!renameFilename || !renameValue.trim() || renameValue.trim() === renameFilename) {
      setRenameFilename(null);
      return;
    }
    setRenaming(true);
    try {
      const res = await fetchJson<{ filename: string }>(`/api/uploads/${encodeURIComponent(renameFilename)}`, {
        method: "PATCH",
        body: JSON.stringify({ filename: renameValue.trim() }),
      });
      setFiles((prev) => prev.map((f) => (f.filename === renameFilename ? { filename: res.filename, url: `/api/uploads/${res.filename}` } : f)));
      toast.success("Imagen renombrada");
      setRenameFilename(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al renombrar");
    } finally {
      setRenaming(false);
    }
  };

  return (
    <div className="w-[calc(100%+3rem)] -m-6 h-full min-h-0 flex flex-col">
      <Card className="flex-1 flex flex-col min-h-0 rounded-none border-x-0 border-t-0 shadow-none">
        <CardHeader className="shrink-0">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <ImagePlus className="h-6 w-6 text-primary" />
              <CardTitle>Imágenes</CardTitle>
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                className="hidden"
                onChange={handleUpload}
                disabled={uploading}
              />
              <Button
                className="rounded-xl"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <ImagePlus className="h-4 w-4 mr-2" />
                )}
                Subir imagen
              </Button>
            </div>
          </div>
          <CardDescription>
            Imágenes subidas por vos. Podés usarlas opcionalmente en repuestos (alta o baja rotación). Máx. 2 MB por archivo; JPEG, PNG, GIF o WebP.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col min-h-0 pt-0 overflow-auto">
          {loading ? (
            <div className="flex flex-1 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : files.length === 0 ? (
            <div className="flex flex-1 items-center justify-center">
              <p className="text-muted-foreground text-center">
                No hay imágenes. Subí una con el botón &quot;Subir imagen&quot;.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-4 p-3 rounded-lg bg-muted/50 border w-full">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="text-sm font-medium text-muted-foreground shrink-0">Nombre de archivo:</span>
                  <Input
                    placeholder="Buscar..."
                    value={filterSearch}
                    onChange={(e) => setFilterSearch(e.target.value)}
                    className="h-9 min-w-0 flex-1"
                  />
                </div>
                {filterSearch.trim() && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-9 shrink-0"
                    onClick={() => setFilterSearch("")}
                  >
                    Limpiar
                  </Button>
                )}
              </div>
              {filteredFiles.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  Ninguna imagen coincide con el filtro.
                </p>
              ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {filteredFiles.map((f) => (
                <div
                  key={f.filename}
                  className="rounded-xl border bg-muted/30 overflow-hidden flex flex-col"
                >
                  <div className="aspect-square bg-muted/50 flex items-center justify-center overflow-hidden">
                    <AuthImage
                      filename={f.filename}
                      alt={f.filename}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="p-2 flex items-center justify-between gap-1 min-w-0">
                    <span className="text-xs text-muted-foreground truncate flex-1 min-w-0" title={f.filename}>
                      {f.filename}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="shrink-0 h-8 w-8"
                      onClick={() => openRename(f.filename)}
                      title="Renombrar"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="shrink-0 h-8 w-8 text-destructive hover:bg-destructive/10"
                      onClick={() => setDeleteFilename(f.filename)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={renameFilename != null} onOpenChange={(open) => !open && setRenameFilename(null)}>
        <DialogContent className="rounded-2xl max-w-sm">
          <DialogHeader>
            <DialogTitle>Renombrar imagen</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2 py-2">
            <Label>Nuevo nombre del archivo</Label>
            <Input
              className="rounded-xl"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              placeholder="ej: motor-principal.jpg"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameFilename(null)} disabled={renaming}>Cancelar</Button>
            <Button onClick={handleRename} disabled={renaming || !renameValue.trim() || renameValue.trim() === renameFilename}>
              {renaming ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Renombrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteFilename != null} onOpenChange={(open) => !open && setDeleteFilename(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar imagen?</AlertDialogTitle>
            <AlertDialogDescription>
              Se borrará la imagen del servidor. Esta acción no se puede deshacer.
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
