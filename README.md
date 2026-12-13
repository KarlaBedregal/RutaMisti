# RutaMisti

Plataforma web para descubrir y reservar en negocios turísticos locales de Arequipa, Perú. Conecta picanterías, artesanos, talleres de cocina y guías locales con turistas que deciden desde el celular.

---

## Stack

| Capa | Tecnología | Versión |
|------|-----------|---------|
| Framework | Next.js (App Router) | 16.4.6 |
| Lenguaje | TypeScript | 5.9 |
| Estilos | Tailwind CSS v4 + shadcn/ui | 4.3.3 |
| Base de datos | PostgreSQL vía Prisma | — |
| ORM | Prisma | 5.22.0 |
| Autenticación | Auth.js v5 (next-auth beta) | 5.0.0-beta.32 |
| i18n | next-intl | 4.15.1 |
| Validación | Zod | 4.x |
| Formularios | React Hook Form + Zod resolver | 7.x |
| Mapas | Leaflet + react-leaflet | — |
| QR | qrcode | 1.5.4 |
| Gestor de paquetes | pnpm | 12.18.0 |
| Deploy | Vercel + Supabase | — |

---

## Cómo correr en local

### Requisitos previos

- Node.js >= 24.0
- pnpm: `curl -fsSL https://get.pnpm.io/install.sh | sh -`

### Pasos

```bash
# 1. Clonar el repositorio
git clone <repo-url>
cd RutaMisti

# 2. Instalar dependencias
pnpm install

# 3. Configurar variables de entorno
cp .env.example .env.local
# Editar .env.local con tus valores

# 4. Crear las tablas en tu base PostgreSQL (usa el DATABASE_URL de .env.local)
pnpm prisma db push

# 5. Cargar datos de prueba
pnpm db:seed

# 6. Levantar el servidor de desarrollo
pnpm dev
```

La app estará en `http://localhost:3000`. Redirige automáticamente a `/es`.

---

## Variables de entorno

Archivo: `.env.local` (no commitear — está en `.gitignore`)

Todas las variables están explicadas en `.env.example`. Las mínimas para que funcione:

```env
DATABASE_URL="postgresql://postgres:[password]@[host]:5432/postgres"
AUTH_SECRET="..."            # openssl rand -base64 32
NEXTAUTH_URL="http://localhost:3000"
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
```

Opcionales (si faltan, la app funciona igual pero sin esa función):

| Variable | Para qué |
|---|---|
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Botón "Continuar con Google" en /ingresar |
| `BLOB_READ_WRITE_TOKEN` | Que los negocios suban fotos (Vercel Blob) |

### Activar el login con Google

1. Entra a Google Cloud Console → APIs y servicios → Pantalla de consentimiento de OAuth (tipo "Externo") y complétala.
2. En Credenciales → Crear credenciales → ID de cliente de OAuth → "Aplicación web".
3. En "URI de redireccionamiento autorizados" agrega `http://localhost:3000/api/auth/callback/google` y `https://TU-DOMINIO/api/auth/callback/google`.
4. Copia el ID y el secreto en `AUTH_GOOGLE_ID` y `AUTH_GOOGLE_SECRET` (en `.env.local` y en las variables de entorno de Vercel) y vuelve a desplegar.

Las cuentas nuevas con Google entran como turistas. Si el correo ya tenía cuenta, se vincula a esa misma cuenta.

---

## Estructura de carpetas

```
/
├── app/
│   ├── [locale]/               # Rutas con prefijo de idioma (/es, /en)
│   │   ├── layout.tsx          # Layout raíz: fuentes, NextIntlClientProvider
│   │   ├── globals.css         # Variables CSS de paleta, Tailwind v4
│   │   ├── page.tsx            # Home pública
│   │   ├── (public)/           # Explorar, perfiles, rutas, reservas
│   │   ├── (auth)/             # /ingresar, /registro, /recuperar
│   │   ├── panel/              # Dashboard del negocio (protegido)
│   │   └── admin/              # Panel admin (solo rol=admin)
│   └── api/
│       ├── auth/[...nextauth]/ # Route handler de Auth.js
│       ├── negocios/           # JSON público para el mapa
│       └── qr/[tipo]/[slug]/   # Genera PNG/SVG del QR
├── components/
│   ├── layout/                 # Header, Footer
│   ├── ui/                     # Componentes shadcn/ui
│   ├── negocio/                # Cards, galería, horario
│   ├── ruta/                   # Cards y mapa de rutas
│   ├── reserva/                # Formulario, estado
│   └── mapa/                   # Wrapper de Leaflet
├── lib/
│   ├── prisma.ts               # Cliente Prisma singleton
│   └── auth.ts                 # Configuración Auth.js: providers, callbacks, roles
├── i18n/
│   ├── routing.ts              # defineRouting: locales, defaultLocale
│   └── request.ts              # getRequestConfig: carga messages según locale
├── messages/
│   ├── es.json                 # Textos en español
│   └── en.json                 # Textos en inglés
├── prisma/
│   ├── schema.prisma           # Modelo de datos completo
│   ├── seed.ts                 # Datos de prueba (fase 2)
├── proxy.ts                    # i18n routing + protección /panel y /admin
├── next.config.ts              # withNextIntl, turbopack, remotePatterns
├── .env.example                # Template de variables de entorno
├── DECISIONES.md               # Registro de decisiones técnicas
└── README.md                   # Este archivo
```

---

## Modelo de datos

```mermaid
erDiagram
    User {
        String id PK
        String email
        String password
        String rol
        String idioma
    }
    Account {
        String id PK
        String userId FK
        String provider
        String providerAccountId
    }
    Categoria {
        String id PK
        String nombreEs
        String nombreEn
        String slug
    }
    Negocio {
        String id PK
        String ownerId FK
        String categoriaId FK
        String slug
        String estado
        Float ratingPromedio
        Int totalResenas
    }
    FotoNegocio {
        String id PK
        String negocioId FK
        String url
        Int orden
        Boolean esPortada
    }
    Servicio {
        String id PK
        String negocioId FK
        String nombreEs
        Float precio
        Boolean activo
    }
    Ruta {
        String id PK
        String slug
        Boolean publicada
        String duracionEstimada
    }
    RutaParada {
        String id PK
        String rutaId FK
        String negocioId FK
        Int orden
    }
    Reserva {
        String id PK
        String codigo
        String negocioId FK
        String turistaId FK
        String estado
        String canalOrigen
    }
    Resena {
        String id PK
        String reservaId FK
        String negocioId FK
        Int puntaje
        String estado
    }
    QrCode {
        String id PK
        String tipo
        String negocioId FK
        String slugCorto
        Int escaneos
    }
    Evento {
        String id PK
        String tipo
        String negocioId FK
    }
    Reclamo {
        String id PK
        String codigo
        String tipo
        String estado
    }

    User ||--o{ Account : "tiene"
    User ||--o{ Negocio : "es dueño de"
    User ||--o{ Reserva : "hace"
    Categoria ||--o{ Negocio : "clasifica"
    Negocio ||--o{ FotoNegocio : "tiene"
    Negocio ||--o{ Servicio : "ofrece"
    Negocio ||--o{ Reserva : "recibe"
    Negocio ||--o{ Resena : "tiene"
    Negocio ||--o{ RutaParada : "es parada en"
    Negocio ||--o{ QrCode : "tiene"
    Negocio ||--o{ Evento : "genera"
    Ruta ||--o{ RutaParada : "contiene"
    Ruta ||--o{ QrCode : "tiene"
    Reserva ||--o| Resena : "origina"
    Reserva }o--o| Servicio : "para"
```

---

## Roles de usuario

| Rol | Acceso | Cómo se asigna |
|-----|--------|----------------|
| `turista` | Explorar, reservar, reseñar (sin cuenta obligatoria) | Default al registrarse |
| `negocio` | Panel `/panel`: gestionar perfil, reservas, QR | Admin lo eleva |
| `admin` | Panel `/admin`: aprobar negocios, moderar, métricas | Seed inicial o SQL directo |

---

## Rutas principales

| Ruta | Descripción | Requiere auth |
|------|-------------|---------------|
| `/es` | Home pública | No |
| `/es/explorar` | Listado + filtros + mapa | No |
| `/es/negocio/[slug]` | Perfil del negocio | No |
| `/es/rutas` | Listado de rutas temáticas | No |
| `/es/rutas/[slug]` | Detalle de ruta con mapa | No |
| `/es/reservar/[slug]` | Formulario de reserva | No |
| `/es/reserva/[codigo]` | Estado de la reserva | No |
| `/es/resena/[codigo]` | Dejar reseña verificada | No |
| `/es/ingresar` | Login | No |
| `/es/panel/**` | Dashboard del negocio | Sí (negocio o admin) |
| `/es/admin/**` | Panel admin | Sí (solo admin) |

---

## Scripts disponibles

| Comando | Descripción |
|---------|-------------|
| `pnpm dev` | Servidor de desarrollo (Turbopack) en `localhost:3000` |
| `pnpm build` | Build de producción |
| `pnpm start` | Servidor de producción |
| `pnpm lint` | Lint con ESLint |
| `pnpm db:seed` | Cargar datos de prueba en la DB |
| `pnpm db:reset` | ⚠️ **Solo dev** — resetea la DB y re-seedea desde cero |
| `pnpm db:studio` | Abrir Prisma Studio (UI para inspeccionar la DB) |

---

## Componentes UI disponibles (shadcn/ui)

Instalados en `components/ui/`:

`Avatar` · `Badge` · `Button` · `Card` · `Dialog` · `Dropdown Menu` · `Input` · `Label` · `Select` · `Separator` · `Sheet` · `Skeleton` · `Sonner (toasts)` · `Tabs` · `Textarea` · `Toast`

Agregar más con: `pnpm dlx shadcn@latest add <nombre>`

---

## Estado del proyecto

| Fase | Descripción | Estado |
|------|-------------|--------|
| 1 | Setup: Next.js, Tailwind, Prisma, Auth.js, next-intl, layout base | ✅ Completa |
| 2 | shadcn/ui + seed de datos de prueba | ✅ Completa |
| 3 | Auth: login, registro, recuperación, login con Google (opcional) | ✅ Completa |
| 4 | Vistas públicas: Home, Explorar, Perfil, Rutas, Planificador, Asistente | ✅ Completa |
| 5 | Reservas: formulario, código, estado, WhatsApp | ✅ Completa |
| 6 | Panel del negocio: wizard, dashboard, reservas, fotos, QR | ✅ Completa |
| 7 | Reseñas verificadas + respuestas del negocio | ✅ Completa |
| 8 | Panel admin: aprobación, moderación, reclamaciones | ✅ Completa |
| 9 | SEO, sitemap, legales | ✅ Completa |
| 10 | Tests (Vitest + Playwright) + deploy Vercel | ✅ Completa |

**Pendiente:** envío real de correos para recuperar contraseña (Resend), rate limiting y honeypot en formularios públicos, RLS en Supabase, pagos (Culqi/Izipay) y WhatsApp Business.

### Cuentas de prueba (creadas por el seed)

| Rol | Correo | Contraseña |
|---|---|---|
| Admin | admin@rutamisti.com | Admin123! |
| Negocio | negocio1@test.com (también 2 y 3) | Negocio123! |
| Turista | turista1@test.com (también 2) | Turista123! |

> Son solo para pruebas. Cámbialas antes de usar la app con datos reales.
---

## Paleta de colores

| Variable CSS | Hex | Uso |
|---|---|---|
| `--primary` | `#8f1030` | Guinda principal (logo), links, botones |
| `--primary-dark` | `#5e0a20` | Footer, títulos, hover |
| `--accent` | `#c2456a` | Badges, degradados |
| `--yellow` | `#f4b400` | Estrellas de calificación |
| `--bg-light` | `#fbf4ef` | Fondos de secciones (crema) |
| `--text` | `#1e1a22` | Texto principal |
| `--whatsapp` | `#25d366` | Botón WhatsApp |
