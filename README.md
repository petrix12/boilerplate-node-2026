# Starter Kit / Boilerplate Web (Decoupled Full-Stack)

Starter kit profesional desacoplado (Decoupled Architecture) para aplicaciones web modernas. Diseñado con **Node.js**, **Express**, **Prisma ORM**, **Vue 3**, *Pinia* y **PostgreSQL**, orquestado localmente mediante **Docker Compose** y preparado para despliegue en producción con arquitectura Free Tier Operations ($0.00 USD/mes).

---

## 🛠️ Stack Tecnológico
| Capa                  | Tecnología                                            | Infraestructura Cloud ($0 USD) |
| --------------------- | ----------------------------------------------------- | ------------------------------ |
| Frontend              | Vue 3 (Composition API) + Vite + Pinia + Vue Router   | Vercel                         |  
| Backend API           | Node.js + Express.js + Prisma ORM                     | Render.com                     |
| Base de Datos         | PostgreSQL 15                                         | Supabase Cloud                 |
| Storage (S3)          | AWS SDK (S3) / MinIO                                  | Supabase Storage               |
| Reverse Proxy Local   | Nginx                                                 | Docker / Local                 |

---

## 📐 Arquitectura del Sistema

```
┌─────────────────────────┐     ┌───────────────────────────┐     ┌─────────────────────────────────┐
│     Frontend (SPA)      │     │      Backend (REST API)   │     │   Relational DB & S3 Storage    │
│  Vue 3 + Vite + Pinia   │ ──> │   Node.js + Express +     │ ──> │    PostgreSQL + Cloud Storage   │
│                         │     │        Prisma ORM         │     │            (Supabase)           │
└─────────────────────────┘     └───────────────────────────┘     └─────────────────────────────────┘
             │                                │                                │
             ▼                                ▼                                ▼
     Hosted en Vercel                Hosted en Render.com               Hosted en Supabase Cloud
```

---

## 📂 Estructura del Proyecto.
```Plaintext
├── backend/                  # API REST en Node.js + Express + Prisma
│   ├── prisma/               # Esquemas de BD, migraciones y seeders
│   ├── src/                  # Controladores, rutas, middlewares y servicios
│   ├── Dockerfile
│   └── package.json
├── frontend/                 # SPA en Vue 3 + Vite + Pinia
│   ├── src/                  # Vistas, componentes, servicios y stores
│   ├── vercel.json           # Configuración de reescritura para rutas SPA
│   ├── Dockerfile
│   └── package.json
├── docs/                     # Documentación técnica del proyecto
├── nginx/                    # Configuración del Gateway Nginx local
│   └── default.conf
└── docker-compose.yml        # Orquestación de servicios en desarrollo local
```

---

## ⚙️ Desarrollo Local con Docker

Guía detallada (hosts, mkcert, Nginx): documentación VitePress → [Dockerización](docs/docs/p04_dockerizacion.md).

### Checklist rápido

1. **Hosts** (`/etc/hosts` o equivalente en Windows):

```text
127.0.0.1   boilerplate-localhost.com
127.0.0.1   docs.boilerplate-localhost.com
```

2. **Certificados TLS locales** (mkcert) en la carpeta `certs/`:

```bash
mkdir -p certs
mkcert -cert-file certs/boilerplate-localhost.com+3.pem \
  -key-file certs/boilerplate-localhost.com+3-key.pem \
  boilerplate-localhost.com "*.boilerplate-localhost.com" localhost 127.0.0.1
```

3. **Variables de entorno** (no commits de secretos):

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# Ajusta APP_NAME, correo, JWT_SECRET y credenciales sociales según necesites
```

4. **Levantar stack, migrar y seed**:

```bash
docker compose up -d --build
docker compose exec backend npx prisma migrate deploy
docker compose exec backend npm run seed
```

Prisma Studio (opcional): `docker compose --profile studio up -d`

5. **Puntos de acceso local**
   - App: `https://boilerplate-localhost.com`
   - Docs: `https://docs.boilerplate-localhost.com`
   - API health: `https://boilerplate-localhost.com/api/v1/health`
   - MinIO console: `http://localhost:9001` (`minio_admin` / `minio_password123`)
   - Prisma Studio (con profile): `http://localhost:5555`

---

## 🚀 Despliegue en Producción (CI/CD $0 USD)
1. Base de Datos & Storage (Supabase)
    + Crea un proyecto en Supabase y un Bucket público llamado `app-uploads`.
    + Copia la cadena de conexión URI desde `Project Settings > Database`.
    + Ejecuta las migraciones y seeders hacia Supabase desde la terminal de tu máquina:
        ```Bash
        # Migraciones
        DB_URL="postgresql://<USER>.<PROJECT_REF>:<PASSWORD>@<POOLER_HOST>:6543/<DB>?pgbouncer=true" 
        DB_DIRECT_URL="postgresql://<USER>.<PROJECT_REF>:<PASSWORD>@<POOLER_HOST>:5432/<DB>" npx prisma migrate deploy
        
        # Seeders
        DB_URL="postgresql://<USER>.<PROJECT_REF>:<PASSWORD>@<POOLER_HOST>:5432/<DB>" node src/seeders/superadmin.seeder.js
        ```
2. Backend (Render)
    + Crea un Web Service en Render.com conectado al repositorio.
    + Configura los parámetros:
        + Root Directory: `backend`.
        + Build Command: `npm install && npx prisma generate`.
        + Start Command: `npm start`.
        + Variables de entorno en Render:
            + APP_ENV: `production`.
            + DB_URL: URL del Pooler de Supabase (`:6543`)
            + DB_DIRECT_URL: URL Directa de Supabase (`:5432`)
3. Frontend (Vercel)
    + Importa el proyecto en Vercel definiendo como Root Directory: `frontend`.
    + Añade la variable de entorno:
        + VITE_API_BASE_URL: `https://tu-api-en-render.onrender.com/api/v1`.
        + Despliega. Las reescrituras de rutas SPA están automatizadas mediante `frontend/vercel.json`.

---

## 📄 Licencia
Este proyecto está distribuido bajo la licencia MIT. Consulta el archivo `LICENSE` para más información.
