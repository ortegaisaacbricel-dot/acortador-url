# Arquitectura · CortoLink (Screaming architecture)

Este proyecto usa **screaming architecture** (arquitectura que grita): al abrir `src/` se entiende
inmediatamente que se trata de **CortoLink (Acortador de URLs)**, no de qué framework o capa técnica
se utilizó. Cada carpeta de primer nivel representa una funcionalidad del negocio y agrupa su modelo
compartido, repositorio SQL, rutas HTTP, cliente de API y vista.

## Estructura de CortoLink

```
src/
├── links/                  ← Entidad principal: acortamiento Base62, alias, estado y redirección
│   └── links.model.ts      tipos estrictos y esquemas Zod (API + frontend)
├── tags/                   ← Etiquetas y campañas (relación N:M con links mediante link_tags)
│   └── tags.model.ts       tipos estrictos y esquemas Zod para etiquetas y asignaciones
├── analytics/              ← Registro de clics, métricas diarias, dispositivos y reportes
│   └── analytics.model.ts  tipos estrictos y esquemas Zod para eventos de clic y consultas
├── shared/                 ← Código técnico y reutilizable, sin reglas de negocio
│   ├── config.ts           configuración por entorno (.env y DEBUG)
│   ├── db.ts               pool de conexiones PostgreSQL (pg)
│   ├── logger.ts           logs estructurados
│   ├── http-client.ts      cliente fetch compartido del frontend
│   ├── operation-log.ts    registro en archivo con descriptores (E5)
│   ├── structures/         estructuras de datos propias (E3): pila, lista, cola, tabla hash
│   └── algorithms/         algoritmos propios (E4): ordenamiento, búsqueda y benchmark
└── app/                    ← Punto de arranque: conecta las funcionalidades
    ├── server.ts           inicia el servidor HTTP y maneja señales (SIGINT, SIGTERM)
    ├── create-app.ts       monta los routers de cada funcionalidad
    └── web/                index.html, main.ts y styles.css
```

> Nota: `src/tasks/` permanece temporalmente como referencia de la plantilla mientras se reemplaza
> por la API y vistas de `src/links/` en la historia H5.1.

## Funcionalidades y contratos compartidos

| Funcionalidad | Carpeta | Archivo de tipos compartidos | Responsabilidad |
| --- | --- | --- | --- |
| Enlaces cortos | `src/links/` | `links.model.ts` | Crear, listar, actualizar, pausar/expirar y redirigir enlaces cortos (`links`) |
| Etiquetas | `src/tags/` | `tags.model.ts` | Crear y gestionar etiquetas/campañas y su relación muchos a muchos (`tags`, `link_tags`) |
| Analítica | `src/analytics/` | `analytics.model.ts` | Registrar eventos de clic (`clicks`) y consultar resúmenes por período y dispositivo |

Cada archivo `*.model.ts` es la **única fuente de verdad** entre backend y frontend:

- Define esquemas de validación en tiempo de ejecución con **Zod** (`CreateLinkInput`, `UpdateLinkInput`, `CreateTagInput`, `RecordClickInput`, `AnalyticsQueryInput`, etc.).
- Exporta tipos **TypeScript en modo `strict`** (sin `any`), deducidos con `z.infer` o declarados explícitamente para las respuestas de la API (`Link`, `LinkWithTags`, `Tag`, `LinkTag`, `ClickEvent`, `AnalyticsSummary`).

## Reglas verificadas automáticamente

| Regla | Por qué |
| --- | --- |
| Una carpeta por funcionalidad en inglés y en plural (`links`, `tags`, `analytics`) | La estructura describe el dominio del producto sin leer el código |
| Cada funcionalidad tiene su `*.model.ts` | Comparte tipos y validaciones entre API, base de datos y frontend |
| Prohibidas en `src/` las carpetas por capa técnica (`controllers`, `models`, `services`, `routes`, `views`, `utils`, `lib`, `server`, `web`) | Evita dispersar una misma funcionalidad en múltiples carpetas |
| `src/shared/` no importa ninguna funcionalidad | Lo técnico no debe acoplarse a reglas del negocio |
| Las funcionalidades no importan `src/app/` | `app/` ensambla las funcionalidades, nunca al revés |
| Comunicación entre funcionalidades solo mediante `*.model.ts` o `*.repository.ts` | Mantiene el acoplamiento explícito y controlado |
| Las migraciones SQL viven en `db/migrations/` | PostgreSQL exige un único orden versionado de migraciones |

Estas reglas se comprueban automáticamente en [architecture.test.ts](../tests/unit/architecture.test.ts) en cada `npm test` y en la integración continua.

## Diagrama de flujo

```mermaid
flowchart LR
  U[Navegador] -->|HTTP| W[src/app/web<br/>main.ts]
  W --> V[links · tags · analytics<br/>*.view.ts · *.api.ts]
  V -->|fetch /api| R[links · tags · analytics<br/>*.routes.ts]
  R --> M[*.model.ts<br/>Zod + Tipos TS]
  R --> P[*.repository.ts]
  P -->|SQL parametrizado| D[(PostgreSQL)]
  R -. usa .-> S[src/shared/<br/>structures · algorithms · db · logger]
```
