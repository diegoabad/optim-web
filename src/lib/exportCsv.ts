/**
 * Descarga un archivo CSV a partir de datos en forma de tabla.
 */
export function downloadCsv(
  headers: string[],
  rows: (string | number)[][],
  filename = "export.csv"
): void {
  const escape = (cell: string | number): string => {
    const s = String(cell);
    if (s.includes(",") || s.includes('"') || s.includes("\n")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const headerLine = headers.map(escape).join(",");
  const dataLines = rows.map((row) => row.map(escape).join(","));
  const csv = [headerLine, ...dataLines].join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Exporta la tabla de Poisson (Nº Repuestos, Nivel de Confianza) a CSV */
export function exportPoissonTableToCsv(
  table: { stock: number; confidence: number }[],
  filename = "OPTIM-Poisson-tabla.csv"
): void {
  downloadCsv(
    ["Nº Repuestos", "Nivel de Confianza (%)"],
    table.map((row) => [row.stock, row.confidence]),
    filename
  );
}
