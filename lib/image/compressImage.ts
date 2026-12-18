/**
 * Redimensiona y convierte a WebP en el navegador antes de subir.
 * Devuelve el archivo original si la conversión falla o no reduce el peso.
 */
export async function compressImageFile(
  file: File,
  options: { maxSize?: number; quality?: number } = {},
): Promise<File> {
  const { maxSize = 1600, quality = 0.85 } = options;

  // SVG es vectorial y un GIF perdería la animación al pasar por canvas
  if (
    typeof window === "undefined" ||
    !file.type.startsWith("image/") ||
    file.type === "image/svg+xml" ||
    file.type === "image/gif"
  ) {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);

    const ctx = canvas.getContext("2d");

    if (!ctx) return file;

    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality),
    );

    // Algunos navegadores devuelven PNG si no saben codificar WebP
    if (!blob || blob.type !== "image/webp" || blob.size >= file.size) {
      return file;
    }

    const newName = file.name.replace(/\.[^.]+$/, "") + ".webp";

    return new File([blob], newName, { type: "image/webp" });
  } catch (error) {
    console.warn("No se pudo comprimir la imagen, se sube el original:", error);
    return file;
  }
}
