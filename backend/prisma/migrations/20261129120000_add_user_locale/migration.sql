-- Preferencia de idioma por usuario (es | en)
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "locale" TEXT NOT NULL DEFAULT 'es';
