"use client";

import type { ImageLoaderProps } from "next/image";

/**
 * Loader global de next/image: evita el optimizador de Vercel.
 * - Supabase Storage: redimensiona y convierte a WebP con wsrv.nl (sin agrandar).
 * - public/: sirve el mismo archivo; ?w= solo satisface el contrato de Next.
 */
export default function imageLoader({ src, width, quality }: ImageLoaderProps) {
  if (src.startsWith("/") && !src.startsWith("//")) {
    return `${src}${src.includes("?") ? "&" : "?"}w=${width}`;
  }

  if (!src.includes(".supabase.co/storage/")) {
    return src;
  }

  const params = new URLSearchParams({
    url: src,
    w: String(width),
    q: String(quality ?? 75),
    output: "webp",
  });

  // "we" = without enlargement
  return `https://wsrv.nl/?${params.toString()}&we`;
}
