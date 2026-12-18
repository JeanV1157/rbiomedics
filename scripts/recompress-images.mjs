/**
 * Recomprime a WebP (máx. 1600 px) las imágenes ya subidas a Supabase.
 *
 *   node --env-file=.env.local scripts/recompress-images.mjs          # simulación
 *   node --env-file=.env.local scripts/recompress-images.mjs --apply  # modifica datos
 *
 * --apply necesita permiso de escritura: SUPABASE_SERVICE_ROLE_KEY, o bien
 * SUPABASE_ADMIN_EMAIL + SUPABASE_ADMIN_PASSWORD (usuario del dashboard).
 */
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

const TARGETS = [
  { table: "product_images", column: "image", bucket: "products" },
  { table: "hero_images", column: "image_path", bucket: "hero" },
];
const MAX_SIZE = 1600;
const QUALITY = 85;
const BACKUP_DIR = ".image-backups";

const apply = process.argv.includes("--apply");
const {
  NEXT_PUBLIC_SUPABASE_URL: url,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey,
  SUPABASE_SERVICE_ROLE_KEY: serviceKey,
  SUPABASE_ADMIN_EMAIL: email,
  SUPABASE_ADMIN_PASSWORD: password,
} = process.env;

if (!url || !anonKey) {
  throw new Error("Faltan las variables de Supabase (usa --env-file=.env.local)");
}

const supabase = createClient(url, serviceKey || anonKey, {
  auth: { persistSession: false },
});

const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;

async function authenticate() {
  if (serviceKey) return;
  if (email && password) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(`No se pudo iniciar sesión: ${error.message}`);
    return;
  }
  if (apply) {
    throw new Error(
      "--apply necesita SUPABASE_SERVICE_ROLE_KEY o SUPABASE_ADMIN_EMAIL y SUPABASE_ADMIN_PASSWORD",
    );
  }
}

async function fetchRows(table, column) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from(table)
      .select(`id, ${column}`)
      .order("id")
      .range(from, from + 999);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

/** Descripciones de productos que enlazan archivos directamente */
async function fetchDescriptions() {
  const rows = await fetchRows("products", "long_description");
  return rows.map((row) => row.long_description ?? "").join("\n");
}

async function removeObject(bucket, file) {
  // Con RLS, remove() puede no borrar nada y no devolver error
  const { data, error } = await supabase.storage.from(bucket).remove([file]);
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error("Storage no borró el archivo (¿permisos?)");
}

async function replaceImage({ table, column, bucket }, oldPath, original, output) {
  const backup = path.join(BACKUP_DIR, bucket, oldPath);
  await mkdir(path.dirname(backup), { recursive: true });
  await writeFile(backup, original);

  const dir = path.posix.dirname(oldPath);
  const name = `${Date.now()}-${randomUUID()}.webp`;
  const newPath = dir === "." ? name : `${dir}/${name}`;

  const upload = await supabase.storage
    .from(bucket)
    .upload(newPath, output, { contentType: "image/webp", cacheControl: "3600" });
  if (upload.error) throw new Error(`Subida: ${upload.error.message}`);

  const { data, error } = await supabase
    .from(table)
    .update({ [column]: newPath })
    .eq(column, oldPath)
    .select("id");

  if (error || !data?.length) {
    // La respuesta pudo perderse tras guardar: confirmar antes de limpiar
    const check = await supabase.from(table).select("id").eq(column, newPath);
    if (check.error) {
      throw new Error(`Estado incierto, se conservan ambos archivos (${newPath})`);
    }
    if (!check.data.length) {
      await removeObject(bucket, newPath);
      throw new Error(
        `No se actualizó la base de datos: ${error?.message ?? "0 filas (¿permisos?)"}`,
      );
    }
  }

  await removeObject(bucket, oldPath).catch((e) => {
    console.warn(`  Referencia actualizada, pero quedó el original: ${e.message}`);
  });
}

await authenticate();
console.log(apply ? "MODO APPLY: se modificarán datos\n" : "SIMULACIÓN: no se modifica nada\n");

const descriptions = await fetchDescriptions();
const totals = { converted: 0, skipped: 0, failed: 0, before: 0, after: 0 };

for (const target of TARGETS) {
  const { table, column, bucket } = target;
  const rows = await fetchRows(table, column);
  const paths = [...new Set(rows.map((row) => row[column]).filter(Boolean))];
  console.log(`${table}.${column} (bucket "${bucket}"): ${paths.length} archivos`);

  for (const file of paths) {
    try {
      if (/^(https?:)?\/|\.(webp|svg|gif)$/i.test(file)) {
        totals.skipped++;
        continue;
      }
      if (descriptions.includes(file)) {
        console.log(`  omitido (enlazado en una descripción): ${file}`);
        totals.skipped++;
        continue;
      }

      const { data, error } = await supabase.storage.from(bucket).download(file);
      if (error) throw new Error(`Descarga: ${error.message}`);
      const original = Buffer.from(await data.arrayBuffer());

      const output = await sharp(original)
        .rotate() // respeta la orientación EXIF
        .resize({ width: MAX_SIZE, height: MAX_SIZE, fit: "inside", withoutEnlargement: true })
        .webp({ quality: QUALITY })
        .toBuffer();

      if (output.length >= original.length) {
        console.log(`  omitido (WebP no reduce): ${file}`);
        totals.skipped++;
        continue;
      }

      if (apply) await replaceImage(target, file, original, output);

      totals.converted++;
      totals.before += original.length;
      totals.after += output.length;
      console.log(`  ${file}: ${kb(original.length)} -> ${kb(output.length)}`);
    } catch (error) {
      totals.failed++;
      console.error(`  ERROR ${file}: ${error.message}`);
    }
  }
}

console.log(
  `\n${apply ? "Convertidas" : "Se convertirían"}: ${totals.converted} | omitidas: ${totals.skipped} | errores: ${totals.failed}`,
);
console.log(
  `Peso: ${kb(totals.before)} -> ${kb(totals.after)} (ahorro ${kb(totals.before - totals.after)})`,
);
if (apply) console.log(`Copia de los originales en ${BACKUP_DIR}/`);
if (totals.failed) process.exitCode = 1;
