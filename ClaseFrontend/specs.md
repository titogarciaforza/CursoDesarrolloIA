# PRD: Mini Jira - Herramienta de Gestión de Tickets Interna

**Versión:** 1.0  
**Fecha:** 24 de Octubre  
**Responsable:** Laura (PO) + Marcos (Tech Lead)  
**Timeline:** 3 semanas para MVP  
**Equipo:** 4 personas (Marcos, Sofía, Roberto + Tech Support)  

---

## 1. VISIÓN EJECUTIVA

Mini Jira es una herramienta interna de gestión de tickets ligera diseñada para un equipo de 10 personas. Objetivo: reemplazar dependencia del Jira empresarial con una solución intuitiva, moderna (estética Apple: minimalista, limpia) y performante.

**Métrica de Éxito:** Adopción del 100% del equipo en week 4 post-launch. Dashboard de métricas consumido por management mensual.

---

## 2. FUNCIONALIDADES - IN-SCOPE ✅

### 2.1 Gestión de Tickets (Core)
- **CRUD básico:** Crear, leer, actualizar, archivar (no borrar físicamente)
- **Campos obligatorios:** 
  - Título (texto, max 120 caracteres)
  - Descripción (markdown, max 5000 caracteres)
  - Prioridad (Low, Medium, High, Urgent)
  - Etiquetas (multi-select, predefinidas)
  - Asignado a (dropdown, usuarios activos)
  
- **Estados (máquina de estados):** Por Hacer → En Progreso → Review → Bloqueado → Listo
  - *Transiciones válidas:* Por Hacer ↔ En Progreso, En Progreso → Review, Review → Bloqueado, Review → Listo, Bloqueado → En Progreso
  - *Restricción:* No se puede pasar de Bloqueado → Listo sin pasar por En Progreso
  
- **Metadata:**
  - Creador (auto-filled, no editable)
  - Asignado a (editable solo por creator o admin)
  - Fecha creación / Última actualización (timestamps, no editables)
  - Horas estimadas vs. reales (si aplica al flujo)

### 2.2 Comentarios en Tickets
- Agregar comentarios (texto, markdown)
- Mentions (`@usuario`) con notificación por email
- Historial de comentarios (no editar/borrar, solo crear)
- Timestamp de cada comentario

### 2.3 Filtrado y Búsqueda
- Filtros por:
  - Estado (single/multi-select)
  - Prioridad
  - Asignado a
  - Etiquetas
  - Creador
  - Rango de fechas (creación/modificación)
- Búsqueda full-text en título + descripción
- Guardado de filtros personalizados (por usuario)

### 2.4 Notificaciones por Email
- Triggers:
  - Mención en comentario (`@usuario`)
  - Asignación de ticket
  - Cambio de estado de ticket propio
  - Comentario en ticket que el usuario está siguiendo
- Frecuencia: Inmediata (sin digest en MVP)
- Template: Genérico, sin branding corporativo

### 2.5 Dashboard de Métricas (Lectura)
- Gráficas (visual simple, barras/líneas):
  - Tickets cerrados por mes (últimos 6 meses)
  - Distribución por estado (hoy)
  - Velocidad promedio (tickets/semana)
  - Atribución por usuario (asignaciones activas)
- Acceso: Solo visualización, sin exportación
- Actualización: Diaria (cron job nocturno)

### 2.6 Autenticación y Roles
- **Autenticación:** SSO corporativo (LDAP/OAuth, si existe) o login manual + password
- **Roles:**
  - **Usuario Normal:** Ver/crear/editar propios tickets, comentar, cambiar estado de propios tickets
  - **Admin:** CRUD completo de cualquier ticket, gestionar usuarios (activate/deactivate), reset de passwords

### 2.7 UI/UX
- Diseño minimalista (inspiración Apple): colores neutros (blanco, grises suaves), tipografía moderna
- Responsive: Desktop + Tablet (mobile no es requisito en MVP)
- 4 columnas Kanban visibles (Por Hacer | En Progreso | Review | Listo)
  - Opcional: Vista de lista (tabla) como alternativa
- Dark mode: **OUT-OF-SCOPE** (mencionado al final, pero no priorizado)

---

## 3. FUNCIONALIDADES - OUT-OF-SCOPE ❌

### 3.1 NO incluido en MVP (pero documentado para futuro)
- **Modo Oscuro (Dark Mode):** Mencionado por Laura al final. Aplazar a v1.1.
- **Exportación de datos:** No hay export a CSV/PDF en MVP. Dashboard es read-only.
- **Integración con herramientas externas:** Slack, GitHub, Bitbucket, etc. → Futuro.
- **Subtareas / Dependencias de tickets:** Considerado "complejo" por timeline. Futuro.
- **Time tracking avanzado:** Horas logueadas por día, reportes de time-sheet. Solo campo "horas estimadas".
- **Notificaciones push / In-app:** Solo email en MVP.
- **Workflow customizable:** Los 5 estados son fijos. Sin drag-drop entre estados custom.
- **Archivos adjuntos / Uploads:** Sin carga de imágenes/documentos a tickets.
- **Permisos a nivel de campo:** Solo a nivel de acción (read, create, update, delete).
- **Versionado de tickets:** Sin historial de cambios detallado (solo metadata de updated_at).
- **Auditoría completa:** Solo logs de acciones críticas (delete, permission changes). No tracking de edits menores.

---

## 4. DECISIONES CRÍTICAS RESUELTAS

### 4.1 Modelo de Permisos

| Acción | Usuario Normal | Admin |
|--------|---|---|
| Ver ticket | Sí (todos) | Sí |
| Crear ticket | Sí | Sí |
| Editar propio ticket | Sí | Sí |
| Editar ticket de otro | No | Sí |
| Cambiar estado | Sí (propio) | Sí (cualquiera) |
| Archivar ticket | No | Sí |
| Recuperar archivado | No | Sí |
| Eliminar usuario | No | Sí |
| Ver dashboard | Sí (read-only) | Sí (read-only) |
| Acceder a logs | No | Sí |

**Regla especial:** Un usuario **no puede borrar físicamente** tickets. Solo admin puede archivar. El botón UI dirá "Archivar" (no "Eliminar").

### 4.2 Manejo de Concurrencia

**Estrategia:** Last-Write-Wins (optimista) con versionado de campos.

- **Edición simultánea de campos:** Si Sofía edita descripción y Roberto edita prioridad en paralelo, ambos cambios se aplican (merge por campo, no por registro).
  - Implementación: Cada campo tiene `updated_at` independiente. Solo sobrescribe si `timestamp_incoming > timestamp_db`.
  
- **Conflicto de estado:** Si dos usuarios intentan transicionar el estado en paralelo, **el primero en escribir gana**. El segundo recibe error (HTTP 409) y debe recargar.
  - Justificación: Estados son "críticos" y requieren congruencia.
  
- **Bloqueos:** No hay bloqueos pessimistic (lock de DB). Si hay conflicto, el cliente maneja retry.

- **Race condition en notifications:** Si un usuario es mencionado + asignado + es cambio de estado en < 500ms, recibe **1 email consolidado** (deduplicación por usuario+acción por hour).

- **Timestamp de Concurrencia:**
  ```
  last_modified: "2024-10-24T14:35:22Z"  (por cada cambio)
  version: 1 (incrementa en CADA cambio, no en edición de campo)
  ```

### 4.3 Ciclo de Vida de Datos

- **Borrado lógico:** Tickets archivados se marcan como `archived=true`, no se eliminan.
  - Dashboard **NO incluye** tickets archivados en métricas (son excluidos).
  - Usuarios normales **no ven** tickets archivados.
  - Admin puede filtrar "archived=true" para recuperar.
  
- **Recuperación:** Admin puede "desarchivar" un ticket (transición Archivado → Por Hacer).

- **Retención:** Tickets archivados se guardan indefinidamente (sin política de purga en MVP).

- **Historial de comentarios:** Los comentarios nunca se borran. Si un usuario es deactivated, sus comentarios permanecen (mostrar "Usuario desactivado" en lugar del nombre).

- **Cambios de esquema:** Si en futuro se agregan más estados (ej: 6 en lugar de 5):
  - Existing tickets permanecen en estado actual.
  - Mapping: Estado antiguo → Estado nuevo (ejecutado en migration).
  - Sin rollback automático.

---

## 5. STACK TECNOLÓGICO

### 5.1 Backend

| Componente | Selección | Justificación |
|------------|-----------|---|
| **Runtime** | Node.js (v18+) | Marcos confirmó Node. Rápido, event-driven, buen ecosistema. |
| **Framework** | Express.js o Fastify | Express si equipo cómodo, Fastify si performance crítica. |
| **ORM** | Sequelize (si SQL) o Prisma | Sofía preguntó si ORM. Elegimos **Prisma** por: migrations automáticas, schema versionado, validación, mejor para cambios post-launch. |
| **Base de Datos** | PostgreSQL 14+ | Relacional (Marcos lo pidió para evitar "líos con estados"). ACID, full-text search, JSON fields. |
| **Email Service** | Sendgrid API o AWS SES | SMTP local no. Escalable, templates, tracking abiertos. |
| **Autenticación** | JWT (tokens) + bcrypt | Stateless, scalable. bcrypt para hashing passwords. |
| **Validación** | Joi o Zod | Esquemas en backend antes de DB. |
| **Logging** | Winston o Pino | Structured logging para debugging post-launch. |

### 5.2 Frontend

| Componente | Selección | Justificación |
|------------|-----------|---|
| **Framework** | React 18+ | Marcos lo mencionó. Componentes reutilizables para forms. |
| **UI Component Library** | Shadcn/ui o Headless UI | Moderno, minimalista, fácil customización. No Bootstrap (pesado, no Apple-like). |
| **Styling** | Tailwind CSS | Utilidades, temas claros, fácil modo oscuro futuro. |
| **State Management** | Zustand o Redux Toolkit | Zustand si simple, Redux si estado muy complejo. MVP: Zustand. |
| **HTTP Client** | Axios | Request/response interceptors para auth, retry logic. |
| **Form Handling** | React Hook Form | Ligero, validación integrada con Zod. |
| **Kanban/Drag-Drop** | React Beautiful DnD o dnd-kit | Drag-drop entre columnas. React Beautiful DnD es estable. |
| **Charts** | Recharts o Chart.js | Simples, no pesadas. Dashboard de métricas. |
| **Date Picker** | React Datepicker | Filtrado por rango. |

### 5.3 Infraestructura

| Componente | Selección | Justificación |
|------------|-----------|---|
| **Hosting** | Docker + (AWS/Azure/GCP) o VPS | Containerized para reproducibilidad. |
| **Reverse Proxy** | Nginx | Balanceo, HTTPS, cache de assets. |
| **Database Hosting** | Managed (RDS, Azure DB, Cloud SQL) | No auto-managed. Backups automáticos. |
| **CI/CD** | GitHub Actions (local) o Jenkins | Simple, integrado en repo. |
| **Monitoreo** | ELK stack o Datadog (opcional MVP) | Logs centralizados, alertas. MVP: logs locales, v1.1 añadir monitoreo. |

### 5.4 Desarrollo Local

```bash
Node 18+
npm / yarn
Docker Compose (PostgreSQL local)
Postman / Insomnia (testing API)
```

### 5.5 Testing (Baseline)

- **Backend:** Jest (unit tests para lógica), Supertest (integration tests API).
- **Frontend:** Vitest + React Testing Library (component tests).
- **E2E:** Cypress o Playwright (opcional en MVP, recomendado).
- **Load testing:** k6 (opcional, solo si performance es blocker).

---

## 6. RESTRICCIONES Y SUPUESTOS

### Restricciones
- **Timeline:** 3 semanas. Cualquier feature no completada en week 2 se postpone a v1.1.
- **Equipo:** 4 personas. Sin QA dedicado. Dev team hace testing.
- **Usuarios:** Inicialmente 10 (compañía). Sin multi-tenancy.
- **Datos históricos:** No hay migración de Jira. Start fresh.

### Supuestos
- Infraestructura existente (DB hosting, email service) está disponible.
- SSO corporativo (si existe) está documentado.
- Acceso a Figma o diseño previo está disponible para copy.
- Uptime requerido: 99.5% (no SLA formal en MVP).
- Capacidad máxima inicial: 1K tickets, 100 usuarios. No optimizar para millones.

---

## 7. CRITERIOS DE ACEPTACIÓN (Definición de Hecho)

### MVP Lista para Producción si:
- ✅ Usuarios pueden login + CRUD de tickets.
- ✅ Estados fluyen correctamente (máquina de estados validada).
- ✅ Comentarios + mentions funcionan y envían emails.
- ✅ Dashboard muestra 4+ gráficas correctas.
- ✅ Filtros funcionan (estado, prioridad, etiqueta, fecha).
- ✅ No hay race conditions documentadas (testing concurrencia).
- ✅ Admin puede archivar/recuperar tickets.
- ✅ UI es responsive (desktop + tablet min 1024px ancho).
- ✅ Performance: <2s carga página, <500ms respuesta API (p95).
- ✅ 80% cobertura de tests (unit + integration).
- ✅ Documentación API (OpenAPI/Swagger).
- ✅ Documento de deployment + runbook de rollback.

---

## 8. HOJA DE RUTA POST-MVP (v1.1+)

| Feature | Estimación | Prioridad |
|---------|---|---|
| Dark Mode | 1 week | Medium |
| Time Tracking Avanzado | 2 weeks | Medium |
| Subtareas / Dependencias | 3 weeks | High (feedback early) |
| Integración Slack | 2 weeks | Medium |
| Exportación CSV | 3 days | Low |
| Mobile App (React Native) | 4-6 weeks | Low |
| Auditoría completa | 1 week | High (compliance) |
| Notificaciones in-app | 1 week | Medium |

---

## 9. RIESGOS MITIGADOS

| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|---|---|---|
| Scope creep (nuevas features mid-sprint) | Alta | Alto | Freezing de features post-week 1. Cualquier cambio → backlog. |
| Race conditions en datos | Media | Alto | Testing de concurrencia explícito. Load testing. |
| Retraso en autenticación SSO | Media | Alto | Fallback a login manual (bcrypt local) day 1. SSO integrado day 10+. |
| Email service outages | Baja | Medio | Retry logic (exponential backoff). Fallback: notificaciones in-app futura. |
| Performance con filtros complejos | Media | Medio | Índices en DB (state, created_at, assigned_to). Paginación frontend (infinite scroll). |
| Adopción baja por UX pobre | Media | Alto | Feedback loop semanal con users. Prototipo clickable end of week 1. |

---

## 10. REFERENCIAS Y APÉNDICE

### A. Matriz de Decisiones No Tomadas (Futura discusión)

- ¿SSO obligatorio o opcional?
- ¿Notificaciones digest (resumen diario) o inmediatas?
- ¿Roles adicionales (Lead, Reviewer)?
- ¿Límites de rate limiting por usuario?

### B. Contactos y Escalaciones

- **Product:** Laura (PO) - decisiones de feature
- **Tech:** Marcos (Tech Lead) - decisiones de arq/infra
- **PM:** Roberto - timeline, scope, blockers
- **Escalación:** Si desacuerdo technical vs. business, subir a dirección.

---

**Aprobado por:**
- [ ] Laura (PO)
- [ ] Marcos (Tech Lead)
- [ ] Roberto (PM)

**Fecha de aprobación:** ___________

