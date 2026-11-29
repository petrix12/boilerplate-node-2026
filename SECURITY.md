# Seguridad

## Reportar vulnerabilidades

Si descubres un problema de seguridad en este boilerplate, **no abras un issue público** con detalles explotables.

Envía un correo al mantenedor del repositorio (o usa el canal privado que indiquen en el perfil de GitHub) con:

- Descripción del impacto
- Pasos para reproducir
- Versión / commit afectado

Responderemos lo antes posible y coordinaremos una corrección antes de cualquier divulgación pública.

## Prácticas incluidas en este proyecto

- Cabeceras HTTP con Helmet
- Rate limiting en rutas de autenticación
- Validación de entrada (express-validator)
- RBAC por permisos en endpoints administrativos
- Preferencia de no exponer secretos (`.env` fuera de Git; usar `.env.example`)
- Sanitización de HTML en el chat de IA (DOMPurify)

## Despliegue

- Usa `APP_ENV=production` y un `JWT_SECRET` fuerte (`openssl rand -hex 32`)
- Restringe CORS a orígenes conocidos
- No publiques PostgreSQL, MinIO ni Prisma Studio en internet
- Si usas Supabase, configura políticas RLS según tu modelo de datos
