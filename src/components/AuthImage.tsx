import { useState, useEffect, useRef } from "react";
import { getApiUrl, getToken } from "@/lib/api";

interface AuthImageProps {
  filename: string;
  alt?: string;
  className?: string;
}

/**
 * Muestra una imagen que requiere autenticación (GET /api/uploads/:filename).
 * Hace fetch con Bearer token y muestra vía object URL.
 */
export function AuthImage({ filename, alt = "", className }: AuthImageProps) {
  const [src, setSrc] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!filename) return;
    const token = getToken();
    const url = `${getApiUrl()}/api/uploads/${encodeURIComponent(filename)}`;
    fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => {
        if (!res.ok) throw new Error("No se pudo cargar la imagen");
        return res.blob();
      })
      .then((blob) => {
        if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = URL.createObjectURL(blob);
        setSrc(objectUrlRef.current);
        setError(false);
      })
      .catch(() => setError(true));

    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, [filename]);

  if (error) {
    return (
      <div className={className} style={{ minHeight: 80 }}>
        <span className="text-muted-foreground text-sm">Error al cargar</span>
      </div>
    );
  }
  if (!src) {
    return <div className={className} style={{ minHeight: 80 }} />;
  }
  return <img src={src} alt={alt} className={className} />;
}
