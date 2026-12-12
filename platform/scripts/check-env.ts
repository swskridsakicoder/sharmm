const errors: string[] = [];
const isVercel = Boolean(process.env.VERCEL);

if (!process.env.DATABASE_URL?.trim()) {
  errors.push("DATABASE_URL — строка подключения внешнего PostgreSQL (Neon, Supabase или другой).");
} else if (!/^postgres(ql)?:\/\//.test(process.env.DATABASE_URL.trim())) {
  errors.push("DATABASE_URL должен начинаться с postgres:// или postgresql://.");
}

const publicUrl = process.env.APP_URL?.trim()
  || process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
  || process.env.VERCEL_URL?.trim();
if (!publicUrl) {
  errors.push("APP_URL — публичный адрес приложения без завершающего слеша.");
}

if (isVercel) {
  if (process.env.STORAGE_DRIVER !== "S3") {
    errors.push("STORAGE_DRIVER=S3 — на Vercel локальный диск не сохраняет файлы между запросами.");
  }
  if (process.env.STORAGE_DRIVER === "S3" && !process.env.S3_BUCKET?.trim()) {
    errors.push("S3_BUCKET — имя бакета для файлов.");
  }
  if (Number(process.env.MAX_UPLOAD_MB || 4) > 4) {
    console.warn("MAX_UPLOAD_MB больше 4 МБ. Vercel принимает тела запросов до 4,5 МБ, поэтому большие файлы будут отклонены.");
  }
}

if (process.env.STORAGE_DRIVER === "S3") {
  const hasKeyId = Boolean(process.env.S3_ACCESS_KEY_ID?.trim());
  const hasSecret = Boolean(process.env.S3_SECRET_ACCESS_KEY?.trim());
  if (hasKeyId !== hasSecret) {
    errors.push("S3_ACCESS_KEY_ID и S3_SECRET_ACCESS_KEY задаются только вместе.");
  }
}

if (errors.length) {
  console.error("Деплой остановлен: проверьте переменные окружения.");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`Переменные окружения готовы${isVercel ? " для Vercel" : ""}.`);
