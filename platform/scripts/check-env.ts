const errors: string[] = [];
const isVercel = Boolean(process.env.VERCEL);
const s3Bucket = () => process.env.S3_BUCKET?.trim();
const s3KeyId = () => process.env.S3_ACCESS_KEY_ID?.trim() || process.env.AWS_ACCESS_KEY_ID?.trim();
const s3Secret = () => process.env.S3_SECRET_ACCESS_KEY?.trim() || process.env.AWS_SECRET_ACCESS_KEY?.trim();

if (!process.env.DATABASE_URL?.trim()) {
  errors.push("DATABASE_URL обязателен: укажите PostgreSQL (Neon/Supabase или свой).");
} else if (!/^postgres(ql)?:\/\//.test(process.env.DATABASE_URL.trim())) {
  errors.push("DATABASE_URL должен начинаться с postgres:// или postgresql://.");
}

const publicUrl = process.env.APP_URL?.trim()
  || process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
  || process.env.VERCEL_URL?.trim();
if (!publicUrl) {
  errors.push("APP_URL обязателен: публичный адрес сайта.");
}

if (isVercel) {
  if (process.env.STORAGE_DRIVER !== "S3") {
    errors.push("STORAGE_DRIVER=S3 обязателен на Vercel: локальный диск не сохраняет файлы.");
  }
  if (process.env.STORAGE_DRIVER === "S3" && !s3Bucket()) {
    errors.push("S3_BUCKET обязателен для S3-хранилища.");
  }
  if (Number(process.env.MAX_UPLOAD_MB || 4) > 4) {
    console.warn("MAX_UPLOAD_MB > 4 МБ. Vercel ограничивает тело запроса ~4.5 МБ; большие файлы будут отклонены.");
  }
}

if (process.env.STORAGE_DRIVER === "S3") {
  const hasKeyId = Boolean(s3KeyId());
  const hasSecret = Boolean(s3Secret());
  if (hasKeyId !== hasSecret) {
    errors.push("Ключи S3 задаются вместе: S3_ACCESS_KEY_ID/S3_SECRET_ACCESS_KEY или AWS_ACCESS_KEY_ID/AWS_SECRET_ACCESS_KEY.");
  }
}

if (errors.length) {
  console.error("Ошибка окружения: проверьте переменные.");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`Окружение готово${isVercel ? " для Vercel" : ""}.`);