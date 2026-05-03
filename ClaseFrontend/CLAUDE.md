# CLAUDE.md — Reglas Globales del Proyecto Mini Jira

> **Audiencia:** Todo agente de IA o colaborador que modifique este repositorio.  
> **Principio rector:** El diseño, el dominio y la seguridad mandan sobre cualquier convención personal.

---

## 1. Colores — Regla Absoluta

> ⛔ **PROHIBIDO inventar colores.** Cualquier color que no esté en esta sección es rechazado en code-review.

Los únicos colores permitidos son los definidos en `DESIGN.md`. Se mapean a clases Tailwind personalizadas (registradas en `tailwind.config.js`) bajo el prefijo `brand-`:

### Paleta completa (`tailwind.config.js → theme.extend.colors.brand`)

| Token de diseño              | Hex       | Clase Tailwind                          |
|------------------------------|-----------|-----------------------------------------|
| `surface`                    | `#f9f9ff` | `bg-brand-surface`                      |
| `surface-dim`                | `#d3daea` | `bg-brand-surface-dim`                  |
| `surface-bright`             | `#f9f9ff` | `bg-brand-surface-bright`               |
| `surface-container-lowest`   | `#ffffff`  | `bg-brand-surface-container-lowest`     |
| `surface-container-low`      | `#f0f3ff` | `bg-brand-surface-container-low`        |
| `surface-container`          | `#e7eefe` | `bg-brand-surface-container`            |
| `surface-container-high`     | `#e2e8f8` | `bg-brand-surface-container-high`       |
| `surface-container-highest`  | `#dce2f3` | `bg-brand-surface-container-highest`    |
| `on-surface`                 | `#151c27` | `text-brand-on-surface`                 |
| `on-surface-variant`         | `#4c4546` | `text-brand-on-surface-variant`         |
| `inverse-surface`            | `#2a313d` | `bg-brand-inverse-surface`              |
| `inverse-on-surface`         | `#ebf1ff` | `text-brand-inverse-on-surface`         |
| `outline`                    | `#7e7576` | `border-brand-outline`                  |
| `outline-variant`            | `#cfc4c5` | `border-brand-outline-variant`          |
| `primary`                    | `#000000` | `bg-brand-primary` / `text-brand-primary` |
| `on-primary`                 | `#ffffff`  | `text-brand-on-primary`                 |
| `primary-container`          | `#1b1b1b` | `bg-brand-primary-container`            |
| `on-primary-container`       | `#848484` | `text-brand-on-primary-container`       |
| `inverse-primary`            | `#c6c6c6` | `text-brand-inverse-primary`            |
| `secondary`                  | `#5c5f60` | `text-brand-secondary`                  |
| `on-secondary`               | `#ffffff`  | `text-brand-on-secondary`               |
| `secondary-container`        | `#e1e3e4` | `bg-brand-secondary-container`          |
| `on-secondary-container`     | `#626566` | `text-brand-on-secondary-container`     |
| `tertiary`                   | `#000000` | `bg-brand-tertiary`                     |
| `on-tertiary`                | `#ffffff`  | `text-brand-on-tertiary`                |
| `tertiary-container`         | `#1b1b1b` | `bg-brand-tertiary-container`           |
| `on-tertiary-container`      | `#848484` | `text-brand-on-tertiary-container`      |
| `error`                      | `#ba1a1a` | `text-brand-error` / `bg-brand-error`   |
| `on-error`                   | `#ffffff`  | `text-brand-on-error`                   |
| `error-container`            | `#ffdad6` | `bg-brand-error-container`              |
| `on-error-container`         | `#93000a` | `text-brand-on-error-container`         |
| `primary-fixed`              | `#e2e2e2` | `bg-brand-primary-fixed`                |
| `primary-fixed-dim`          | `#c6c6c6` | `bg-brand-primary-fixed-dim`            |
| `on-primary-fixed`           | `#1b1b1b` | `text-brand-on-primary-fixed`           |
| `on-primary-fixed-variant`   | `#474747` | `text-brand-on-primary-fixed-variant`   |
| `secondary-fixed`            | `#e1e3e4` | `bg-brand-secondary-fixed`              |
| `secondary-fixed-dim`        | `#c5c7c8` | `bg-brand-secondary-fixed-dim`          |
| `on-secondary-fixed`         | `#191c1d` | `text-brand-on-secondary-fixed`         |
| `on-secondary-fixed-variant` | `#454748` | `text-brand-on-secondary-fixed-variant` |
| `background`                 | `#f9f9ff` | `bg-brand-background`                   |
| `on-background`              | `#151c27` | `text-brand-on-background`              |
| `surface-variant`            | `#dce2f3` | `bg-brand-surface-variant`              |

### Colores semánticos por prioridad de ticket

Estos son los únicos valores semánticos permitidos para los badges de prioridad. No añadir nuevos sin actualizar `DESIGN.md` primero.

| Prioridad | Fondo (bg)                    | Texto (text)                          |
|-----------|-------------------------------|---------------------------------------|
| `Low`     | `bg-brand-secondary-container`| `text-brand-on-secondary-fixed`       |
| `Medium`  | `bg-blue-50`                  | `text-blue-700`                       |
| `High`    | `bg-orange-50`                | `text-orange-700`                     |
| `Urgent`  | `bg-brand-error-container`    | `text-brand-on-error-container`       |

> ⚠️ `bg-blue-50`, `text-blue-700`, `bg-orange-50`, `text-orange-700` son los **únicos colores Tailwind estándar** permitidos, exclusivamente para los badges de prioridad Medium/High tal como describe la sección "Priority Badges" de `DESIGN.md`.

---

## 2. Tipografía

- **Familia única:** `Inter` (cargada desde Google Fonts o local). Clase: `font-sans`.
- **NUNCA** usar otra familia (Roboto, system-ui directo, etc.) salvo el `code` monospace en bloques de código.

| Estilo       | Clase Tailwind equivalente                    |
|--------------|-----------------------------------------------|
| `h1`         | `text-2xl font-semibold tracking-tight`       |
| `h2`         | `text-lg font-semibold tracking-tight`        |
| `body-base`  | `text-sm font-normal` (14px / lh 20px)        |
| `body-sm`    | `text-[13px] font-normal leading-[18px]`      |
| `label-caps` | `text-[11px] font-semibold uppercase tracking-widest` |
| `code`       | `font-mono text-[13px]`                       |

---

## 3. Espaciado y Layout

- **Grid base:** 4px. Usar siempre múltiplos de 4 (`p-1`=4px, `p-2`=8px, `p-4`=16px, `p-6`=24px, `p-8`=32px).
- **Padding de cards:** `p-4` (16px) fijo.
- **Margen exterior del contenedor:** `px-10` (40px).
- **Gutter del Kanban:** `gap-5` (20px).
- **Ancho máximo de columna Kanban:** `max-w-[320px]`.
- **Layout:** sidebar fijo + área de trabajo fluida (`flex h-screen`).

---

## 4. Elevación y Sombras

| Nivel | Contexto                  | Clases Tailwind                                                          |
|-------|---------------------------|--------------------------------------------------------------------------|
| 0     | Fondo workspace           | `bg-brand-background` (sin sombra)                                       |
| 1     | Columnas Kanban, sidebar  | Sin sombra, solo borde `border border-brand-outline-variant`             |
| 2     | Ticket cards              | `bg-brand-surface-container-lowest border border-brand-outline-variant shadow-[0_1px_3px_rgba(0,0,0,0.05)]` |
| 3     | Modals, popovers          | `bg-brand-surface-container-lowest shadow-[0_10px_25px_rgba(0,0,0,0.1)]` |

---

## 5. Formas y Bordes

| Tamaño    | `border-radius` | Clase Tailwind    | Uso                                  |
|-----------|-----------------|-------------------|--------------------------------------|
| `sm`      | 4px             | `rounded-sm`      | checkboxes, tags pequeñas            |
| `DEFAULT` | 8px (10px spec) | `rounded-[10px]`  | ticket cards, inputs                 |
| `md`      | 12px            | `rounded-xl`      | columnas Kanban, contenedores        |
| `full`    | 9999px          | `rounded-full`    | pills, botones de acción, badges     |

---

## 6. Componentes — Reglas por tipo

### Botones
- **Primary:** `bg-brand-primary text-brand-on-primary rounded-[10px] hover:bg-brand-primary-container`
- **Secondary:** `bg-brand-surface-container-lowest border border-brand-outline-variant rounded-[10px] hover:bg-brand-secondary-container`
- Nunca usar colores ad-hoc en botones.

### Ticket Cards
- Fondo: `bg-brand-surface-container-lowest`
- Borde: `border border-brand-outline-variant`
- Sombra: `shadow-[0_1px_3px_rgba(0,0,0,0.05)]`
- Radio: `rounded-[10px]`
- Indicador de prioridad: franja izquierda de 3px (`border-l-[3px]`) con el color del badge de prioridad.

### Columnas Kanban
- Fondo: `bg-brand-surface-container-low`
- Borde: `border border-brand-outline-variant`
- Radio: `rounded-xl`
- Header: texto `label-caps` + badge numérico con `bg-brand-surface-container-highest`.

### Inputs
- Fondo blanco: `bg-brand-surface-container-lowest`
- Borde: `border border-brand-outline-variant`
- Focus: `focus:border-brand-primary focus:ring-0`
- Radio: `rounded-[10px]`
- **Sin** inner shadows.

### Navigation Sidebar
- Iconos: stroke-2 (thin), tamaño 20px.
- Item activo: `bg-brand-surface-container text-brand-on-surface font-semibold`
- Item inactivo: `text-brand-on-surface-variant hover:bg-brand-surface-container-low`

---

## 7. Dominio — Reglas de Negocio Invariables

### Estados de ticket
Los únicos valores válidos para `TicketState` son exactamente estos strings (sensibles a mayúsculas):
```
'Por Hacer' | 'En Progreso' | 'Review' | 'Bloqueado' | 'Listo'
```

### Máquina de estados (transiciones permitidas)
```
Por Hacer   ↔  En Progreso
En Progreso →  Review
Review      →  Bloqueado
Review      →  Listo          ← TERMINAL (sin salida)
Bloqueado   →  En Progreso
```
**Transiciones prohibidas:**
- `Bloqueado → Listo` (debe pasar por En Progreso)
- `Listo → cualquier estado` (es terminal)
- Saltos directos no listados arriba (ej: `Por Hacer → Review`)

### Prioridades
```
'Low' | 'Medium' | 'High' | 'Urgent'
```

### Etiquetas
```
'Bug' | 'Feature' | 'Improvement' | 'Documentation'
```

### Roles de usuario
```
'normal' | 'admin'
```

### Límites de campos
| Campo       | Límite     | Validación         |
|-------------|------------|--------------------|
| Título      | 120 chars  | Frontend + Backend |
| Descripción | 5000 chars | Frontend + Backend |
| Comentario  | No vacío   | Frontend           |

### Matriz de permisos
| Acción                          | normal | admin |
|---------------------------------|--------|-------|
| Ver todos los tickets           | ✅     | ✅    |
| Crear ticket                    | ✅     | ✅    |
| Editar propio ticket            | ✅     | ✅    |
| Editar ticket ajeno             | ❌     | ✅    |
| Cambiar estado (propio)         | ✅     | ✅    |
| Cambiar estado (ajeno)          | ❌     | ✅    |
| Archivar / recuperar ticket     | ❌     | ✅    |
| Desactivar / activar usuario    | ❌     | ✅    |
| Reset password de usuario       | ❌     | ✅    |
| Ver tickets archivados          | ❌     | ✅    |

### Concurrencia
- **Estrategia:** Last-Write-Wins por campo con versionado.
- Cada `PUT /tickets/:id` debe incluir el campo `version` actual.
- Si `version` del request < `version` en BD → responder `HTTP 409 Conflict`.
- El campo `version` se incrementa en cada cambio exitoso.

### Autenticación
- JWT con expiración de **24 horas**.
- Payload obligatorio: `sub` (userId), `email`, `role`, `exp`.
- Token almacenado en `localStorage` bajo la clave `minijira_token`.
- En cada request, inyectar como `Authorization: Bearer <token>`.
- Respuesta `401` → limpiar token + redirigir a `/login`.

---

## 8. Stack Tecnológico

| Capa            | Tecnología                          | Versión |
|-----------------|-------------------------------------|---------|
| Framework UI    | React                               | 19.x    |
| Lenguaje        | TypeScript                          | 5.x     |
| Bundler         | Vite                                | 8.x     |
| UI Components   | @tremor/react                       | 3.x     |
| Estado global   | Zustand                             | 5.x     |
| Routing         | React Router v6                     | 6.x     |
| Drag & Drop     | @dnd-kit/core + @dnd-kit/sortable   | latest  |
| Formularios     | React Hook Form + Zod               | latest  |
| HTTP            | Axios                               | latest  |
| Notificaciones  | Sonner                              | latest  |
| Fechas          | date-fns                            | latest  |
| Mock API (dev)  | axios-mock-adapter                  | dev-only|

- **NO** añadir nuevas dependencias de UI sin aprobación del Tech Lead.
- **NO** usar `styled-components`, CSS Modules, ni inline `style={}` para nada que ya esté en el design system.
- **NO** instalar `Recharts`, `Shadcn/ui`, `MUI` ni ninguna otra librería de componentes adicional.

---

## 9. Estructura de Carpetas

```
src/
├── api/          # Capa HTTP (axios). Un archivo por recurso.
├── components/
│   ├── layout/   # AuthGuard, RootLayout, AppSidebar
│   ├── shared/   # Componentes genéricos reutilizables
│   ├── tickets/  # Kanban, TicketCard, TicketList, etc.
│   ├── comments/ # CommentItem, CommentsSection, CommentComposer
│   └── filters/  # FilterSidebar, SavedFiltersList
├── hooks/        # Custom hooks (useTickets, useFilters, etc.)
├── lib/          # Utilidades puras: stateMachine, permissions, dateUtils, cn
├── mocks/        # Mock API (solo modo desarrollo, VITE_MOCK=true)
├── pages/        # Un componente por ruta
├── schemas/      # Validaciones Zod
├── store/        # Zustand stores (auth, tickets, filters, ui)
└── types/        # TypeScript interfaces / types
```

**Reglas de organización:**
- Los componentes de página no contienen lógica de negocio; delegan a stores y hooks.
- Las utilidades en `lib/` son funciones puras sin efectos secundarios.
- Los tipos en `types/` son solo interfaces/types, sin lógica.
- Usar el alias `@/` para imports absolutos (configurado en `tsconfig.app.json` y `vite.config.ts`).

---

## 10. Seguridad y Validación

- **Frontend:** Validar con Zod antes de cualquier llamada a la API.
- **XSS:** Escapar HTML en cualquier contenido renderizado como markdown (`escapeHtml` en `lib/markdownUtils.ts`).
- **Inyección:** Nunca construir queries o URLs concatenando input del usuario directamente.
- **Secrets:** Ningún secret, token ni credencial va en el código fuente ni en archivos commiteados. Usar `.env.local` (en `.gitignore`).
- Los archivos `.env.*.local` no se commitean. Solo `.env.example` es permitido en el repo.

---

## 11. Reglas de Código

- **TypeScript estricto:** No usar `any`. Si el tipo es desconocido, usar `unknown` y hacer type-guard.
- **Imports de tipos:** Usar `import type { Foo }` para importar solo interfaces/tipos.
- **Comentarios:** Solo donde el código no se explica solo. No comentar el "qué", sino el "por qué".
- **Componentes:** Un componente por archivo. Nombre en PascalCase. Archivo en PascalCase.tsx.
- **Hooks:** Prefijo `use`. Un hook por archivo. Archivo en camelCase.ts.
- **No** usar `console.log` en producción. Usar `console.info` solo en mock setup.
- **Errores:** Siempre mostrar feedback al usuario con `toast.error()` (Sonner). Nunca silenciar errores.

---

## 12. Modo Mock (Desarrollo sin Backend)

- Activar con `VITE_MOCK=true` en `.env.development.local`.
- El mock intercepta **todas** las llamadas axios mediante `axios-mock-adapter`.
- Los datos mock viven en `src/mocks/data.ts` y deben cumplir exactamente los tipos de `src/types/`.
- **Nunca** importar mocks en código de producción. El import es dinámico y condicional en `main.tsx`.
- El mock simula delay de 300ms para realismo.

---

## 13. Fuente de Verdad

| Tema                        | Archivo de referencia    |
|-----------------------------|--------------------------|
| Colores y diseño visual     | `DESIGN.md`              |
| Historias de usuario y CAs  | `BACKLOG.md`             |
| Especificación del frontend | `frontend-specs.md`      |
| Arquitectura del sistema    | `mermaid_design.md`      |
| Schema de la base de datos  | `init_db.sql`            |
| Requisitos del producto     | `specs.md`               |

> Ante cualquier ambigüedad, la fuente de verdad listada arriba prevalece sobre la interpretación del agente.
