# Product Backlog - Mini Jira MVP
## Versión 1.0 - Validada por Product Owner

**Proyecto:** Mini Jira - Herramienta de Gestión de Tickets Interna  
**Product Owner:** Laura  
**Tech Lead:** Marcos  
**Timeline MVP:** 3 semanas  
**Equipo:** 4 personas (Marcos, Sofía, Roberto + Tech Support)  
**Fecha creación:** 24 de Octubre, 2024  

---

## 📊 Resumen Ejecutivo

Este backlog contiene **5 historias de usuario críticas** (3 features principales + 2 edge cases) que conforman el MVP de Mini Jira. Todas las historias han sido validadas contra el PRD y están listas para estimación e implementación.

**Estado:** ✅ VALIDADO POR PO  
**Prioridad:** BLOCKER (todas son MVP)  
**Dependencias:** Autenticación debe completarse antes que CRUD

---

## 🎯 Épica: Gestión de Tickets Colaborativa

### US-001: Gestión de Tickets (CRUD + Máquina de Estados)

**Estado:** 🟦 READY FOR DEVELOPMENT  
**Prioridad:** P0 - BLOCKER  
**Estimación:** 13 sp (estimado)  
**Criterio de Aceptación:** 7 CA definidos + testing

#### Descripción
**Como** usuario normal o admin  
**Quiero** crear, leer, actualizar y cambiar el estado de tickets  
**Para que** pueda organizar y hacer seguimiento del trabajo en equipo

#### Contexto
- Usuarios activos en el sistema con roles diferenciados
- Etiquetas predefinidas: Bug, Feature, Improvement, Documentation
- 5 estados: Por Hacer, En Progreso, Review, Bloqueado, Listo
- Máquina de estados con transiciones específicas

#### Criterios de Aceptación

| ID | Scenario | Status |
|---|---|---|
| CA-1.1 | Crear ticket con campos obligatorios válidos | ✅ VALIDADO |
| CA-1.2 | Transición entre estados respetando máquina de estados | ✅ VALIDADO |
| CA-1.3 | Rechazar transición inválida (ej: Bloqueado → Listo directo) | ✅ VALIDADO |
| CA-1.4 | Admin edita ticket ajeno (merge por campo, last-write-wins) | ✅ VALIDADO |
| CA-1.5 | Usuario normal NO puede editar ticket ajeno | ✅ VALIDADO |
| CA-1.6 | Admin archiva ticket (borrado lógico, archived=true) | ✅ VALIDADO |
| CA-1.7 | Admin recupera ticket archivado → estado "Por Hacer" | ✅ VALIDADO |

#### Detalles Técnicos
- **Campos obligatorios:** Título (máx 120 chars), Descripción (markdown, máx 5000 chars), Prioridad (enum: Low/Medium/High/Urgent), Etiqueta (predefinida), Asignado a (usuario activo)
- **Metadata:** Creador (auto, no editable), Asignado a (editable solo por creator/admin), Timestamps (created_at, updated_at no editables)
- **Concurrencia:** Last-Write-Wins por campo con versionado (version, last_modified)
- **Archivado:** Lógico solo (no físicamente borrado), excluido de dashboard, visible solo para admin

#### Testing Requerido
- Unit tests: validación de máquina de estados
- Integration tests: CRUD full cycle
- Concurrency tests: edición paralela
- E2E tests: flujo usuario → Kanban

---

### US-002: Autenticación, Autorización y Gestión de Roles

**Estado:** 🟦 READY FOR DEVELOPMENT  
**Prioridad:** P0 - BLOCKER (depende de esta US-001)  
**Estimación:** 8 sp (estimado)  
**Criterio de Aceptación:** 6 CA definidos + testing

#### Descripción
**Como** usuario del equipo Mini Jira  
**Quiero** autenticarme de forma segura con credenciales cifradas  
**Para que** solo usuarios autorizados accedan y modifiquen datos sensibles

#### Contexto
- Dos roles: Usuario Normal, Admin
- Autenticación: JWT (24 horas), stateless
- Hashing: bcrypt para passwords
- Permisos a nivel de acción (read, create, update, delete)

#### Criterios de Aceptación

| ID | Scenario | Status |
|---|---|---|
| CA-2.1 | Usuario se autentica con credenciales válidas → recibe JWT | ✅ VALIDADO |
| CA-2.2 | Rechazo de credenciales inválidas → HTTP 401 | ✅ VALIDADO |
| CA-2.3 | Usuario Normal con permisos limitados (solo propios tickets) | ✅ VALIDADO |
| CA-2.4 | Admin con permisos completos (todos tickets + gestión usuarios) | ✅ VALIDADO |
| CA-2.5 | Admin resetea password de usuario → email temporal | ✅ VALIDADO |
| CA-2.6 | Admin desactiva usuario → no puede loguearse, JWT inválido | ✅ VALIDADO |

#### Matriz de Permisos

| Acción | Usuario Normal | Admin |
|--------|---|---|
| Ver ticket | ✅ (todos) | ✅ |
| Crear ticket | ✅ | ✅ |
| Editar propio ticket | ✅ | ✅ |
| Editar ticket ajeno | ❌ | ✅ |
| Cambiar estado (propio) | ✅ | ✅ |
| Cambiar estado (ajeno) | ❌ | ✅ |
| Archivar ticket | ❌ | ✅ |
| Recuperar archivado | ❌ | ✅ |
| Desactivar usuario | ❌ | ✅ |
| Reset password | ❌ | ✅ |
| Ver logs | ❌ | ✅ |

#### Detalles Técnicos
- **JWT:** 24 horas expiración, contiene `role` (normal/admin), `user_id`, `email`
- **Bcrypt:** Salt rounds = 10
- **Session tracking:** último login registrado
- **User deactivation:** soft delete, comentarios permanecen ("Usuario desactivado")

#### Testing Requerido
- Unit tests: JWT generation/validation, bcrypt hashing
- Integration tests: login flow, role-based permissions
- E2E tests: login → access control → logout

---

### US-003: Comentarios con @Mentions y Notificaciones por Email

**Estado:** 🟦 READY FOR DEVELOPMENT  
**Prioridad:** P0 - BLOCKER  
**Estimación:** 13 sp (estimado)  
**Criterio de Aceptación:** 8 CA definidos + email service integration

#### Descripción
**Como** usuario colaborador en Mini Jira  
**Quiero** comentar en tickets, mencionar a colegas y recibir notificaciones  
**Para que** me mantenga informado y colabore efectivamente en tiempo real

#### Contexto
- Email service: Sendgrid/AWS SES configurado
- Formato mención: @usuario
- Template genérico (sin branding corporativo)
- Deduplicación de notificaciones < 500ms

#### Criterios de Aceptación

| ID | Scenario | Status |
|---|---|---|
| CA-3.1 | Crear comentario inmutable (nunca puede borrarse/editarse) | ✅ VALIDADO |
| CA-3.2 | @mención → email inmediato con snippet + link | ✅ VALIDADO |
| CA-3.3 | Asignación → email inmediato (1 sola vez, sin duplicados) | ✅ VALIDADO |
| CA-3.4 | Cambio de estado → email notificación con context | ✅ VALIDADO |
| CA-3.5 | Mención + asignación + cambio estado < 500ms → 1 email consolidado | ✅ VALIDADO |
| CA-3.6 | Comentario inmutable (no hay botones editar/borrar) | ✅ VALIDADO |
| CA-3.7 | Mención se envía aunque usuario NO esté asignado | ✅ VALIDADO |
| CA-3.8 | Email falla → retry 3 veces con exponential backoff (2s, 4s, 8s) | ✅ VALIDADO |

#### Triggers de Notificación

1. **Mención (@usuario):** Inmediata, incluso si no asignado
2. **Asignación:** Inmediata, 1 vez
3. **Cambio de estado de propio ticket:** Inmediata
4. **Comentario en seguimiento:** Futuro MVP (no incluido)

#### Deduplicación
- **Ventana:** < 500ms
- **Clave:** usuario + acción por hour
- **Resultado:** 1 email consolidado con lista de cambios

#### Detalles Técnicos
- **Email template:** Genérico (no branding), contiene: asunto, snippet (100 chars), link directo
- **Mención validación:** Backend valida usuario existe
- **HTML escape:** Comentarios escapados contra XSS
- **Retry logic:** Exponential backoff hasta 3 intentos

#### Testing Requerido
- Unit tests: parsing mención, deduplicación
- Integration tests: email sending, retry logic
- E2E tests: mención → email received
- Load tests: concurrencia de comentarios

---

## 🚨 Edge Cases - Escenarios de Fallo

### EC-001: Edición Concurrente (Last-Write-Wins con Merge por Campo)

**Estado:** 🟥 MUST TEST  
**Prioridad:** P0 - CRITICAL (data integrity)  
**Tipo:** Concurrency Control  

#### Descripción
Dos usuarios editan el mismo ticket simultáneamente. Si editan campos diferentes, ambos cambios se aplican (merge). Si editan el mismo campo, el último gana (timestamp).

#### Scenarios

**EC-001.1: Merge de Campos Diferentes** ✅
- Sofía edita descripción → "Crear 5 endpoints + validaciones" (14:00:05Z)
- Roberto edita prioridad → "High" (14:00:08Z)
- **Esperado:** Ambos cambios se aplican, ambos reciben 200 OK, version=3

**EC-001.2: Last-Write-Wins en Mismo Campo** ✅
- Sofía edita prioridad → "High" (14:00:05Z)
- Roberto edita prioridad → "Urgent" (14:00:08Z)
- **Esperado:** Roberto gana, prioridad="Urgent", ambos reciben 200 OK, auditoría registra ambos

**EC-001.3: Rechazo de Timestamp Anticuado** ✅
- Sofía cargó ticket en 14:00:00Z (version=1)
- Roberto cambió en 14:00:30Z (version=2)
- Sofía intenta guardar con timestamp 14:00:00Z
- **Esperado:** HTTP 409 "Conflicto de versión", Sofía recibe error, debe recargar

#### Validación Implementada
- [ ] Cada campo tiene `updated_at` independiente
- [ ] Comparación: incoming_timestamp vs db_timestamp
- [ ] Versionado: incrementa en CADA cambio
- [ ] Auditoría: registra todos los timestamps

---

### EC-002: Validación de Entradas Nulas, Límites y Ataques

**Estado:** 🟥 MUST TEST  
**Prioridad:** P0 - CRITICAL (security + data quality)  
**Tipo:** Input Validation & Security  

#### Descripción
Validación en frontend + backend de entradas nulas, límites de caracteres e inyecciones (SQL, XSS).

#### Scenarios

**EC-002.1: Título Vacío** ✅
- Input: título = ""
- **Esperado:** Frontend error "Obligatorio", botón deshabilitado, NO request

**EC-002.2: Descripción Nula** ✅
- Input: descripción = null/vacío
- **Esperado:** Frontend error, botón deshabilitado

**EC-002.3: Exceder Límite Título (>120)** ✅
- Input: 125 caracteres
- **Esperado:** Frontend bloquea entrada después de 120, contador "120/120" rojo

**EC-002.4: Exceder Límite Descripción (>5000)** ✅
- Input: 5500 caracteres
- **Esperado:** Frontend bloquea después de 5000

**EC-002.5: Prioridad Inválida (Inyección)** ✅
- Input: prioridad="Crítica" (vía DevTools)
- **Esperado:** Backend rechaza HTTP 400 "Must be Low|Medium|High|Urgent"

**EC-002.6: Etiqueta No Existente** ✅
- Input: etiqueta="Urgent-Fix"
- **Esperado:** Backend HTTP 400 "Etiqueta inválida. Válidas: Bug, Feature, Improvement, Documentation"

**EC-002.7: Asignación a Usuario No Existente** ✅
- Input: usuario_id=999
- **Esperado:** Frontend rechaza, error "Usuario no válido o desactivado"

**EC-002.8: Comentario Vacío** ✅
- Input: comentario = ""
- **Esperado:** Frontend error, botón deshabilitado

**EC-002.9: Mención a Usuario Fantasma** ✅
- Input: "@usuario_fantasma por favor revisa"
- **Esperado:** Backend HTTP 400 "Usuario '@usuario_fantasma' no existe"

**EC-002.10: SQL Injection en Título** ✅
- Input: `'; DROP TABLE tickets; --`
- **Esperado:** String se escapa, tabla protegida, se registra en logs "Potential SQL injection attempt"

**EC-002.11: XSS Injection en Comentario** ✅
- Input: `<script>alert('Hacked')</script>`
- **Esperado:** HTML escapado (`&lt;` / `&gt;`), renderiza como texto literal, se registra en logs "Potential XSS attempt"

#### Validación Implementada
- [ ] Frontend: required fields, max length, enum validation
- [ ] Backend: prepared statements, HTML escape, input sanitization
- [ ] Logging: inyecciones detectadas registradas

---

## 🔄 Máquina de Estados - Transiciones Válidas

```
┌─────────────┐
│  Por Hacer  │
└──────┬──────┘
       │
       ↕ (ida y vuelta)
       │
┌──────┴──────────────┐
│   En Progreso       │ ← ← ← ← ← Bloqueado (puede volver)
└──────┬──────────────┘
       │
       ↓
┌──────────────┐
│    Review    │
└──────┬───────┘
       │
    ┌──┴──┐
    ↓     ↓
 Listo  Bloqueado
(TERMINAL)
```

### Transiciones Permitidas
- Por Hacer ↔ En Progreso
- En Progreso → Review
- Review → Bloqueado
- Review → Listo (TERMINAL)
- Bloqueado → En Progreso

### Transiciones Rechazadas
- ❌ Bloqueado → Listo (DEBE pasar por En Progreso)
- ❌ Listo → Cualquier estado (terminal)
- ❌ Saltos directos no permitidos (ej: Por Hacer → Review)

---

## 📋 Criterios de Aceptación Transversales

### Performance
| Métrica | Target | Status |
|---------|--------|--------|
| API response time (p95) | < 500ms | ✅ VALIDADO |
| Carga de página | < 2s | ✅ VALIDADO |
| Concurrencia soportada | 10 users simultáneos | 🟦 TESTING |

### Testing
| Tipo | Cobertura | Status |
|------|-----------|--------|
| Unit tests | 80% mínimo | 🟦 REQUERIDO |
| Integration tests | 80% mínimo | 🟦 REQUERIDO |
| E2E tests | Scenarios BDD | 🟦 REQUERIDO |
| Concurrency tests | EC-001 scenarios | 🟥 CRÍTICO |
| Security tests | EC-002 scenarios | 🟥 CRÍTICO |

### UI/UX (Inspiración Apple)
- ✅ Responsivo: Desktop + Tablet (≥ 1024px)
- ✅ Colores neutros: blanco, grises suaves
- ✅ Tipografía moderna y limpia
- ✅ Kanban: 4 columnas visibles (Por Hacer | En Progreso | Review | Listo)
- ❌ Dark Mode: OUT-OF-SCOPE MVP

### Documentación
- [ ] OpenAPI/Swagger completo
- [ ] README con Docker Compose setup
- [ ] Runbook deployment + rollback
- [ ] Architecture decision records

---

## 📦 Dependencias y Orden de Implementación

```
Week 1
├── [BLOCKER] Autenticación JWT + Roles (US-002)
│   └── [DEPENDS] Gestión de Tickets CRUD (US-001)
│       ├── [PARALLEL] Máquina de estados (US-001)
│       └── [PARALLEL] Commentarios + Emails (US-003)
│
Week 2
├── [DEPENDS on US-001] Edición Concurrente (EC-001)
├── [DEPENDS on US-003] Notificaciones deduplicadas
└── [CONCURRENT] Validación de Entradas (EC-002)
│
Week 3
├── Dashboard Métricas
├── Filtros & Búsqueda
├── Testing & QA
└── Deploy MVP
```

---

## ✅ Checklist de Validación Pre-Dev

- [x] Historias alineadas con PRD
- [x] Criterios de aceptación claros y testables
- [x] Edge cases identificados y priorizados
- [x] Máquina de estados documentada
- [x] Matriz de permisos definida
- [x] Dependencias mapeadas
- [ ] Estimación en sp (Planning Poker)
- [ ] Spike de autenticación completado
- [ ] Prototipo clickable aprobado
- [ ] Ambiente local (Docker) funcional

---

## 🎯 Métricas de Éxito (Definition of Done)

### MVP Ready for Production si:
- ✅ Todos los CA de US-001, US-002, US-003 pasan
- ✅ EC-001 y EC-002 testados y documentados
- ✅ 80% cobertura de tests
- ✅ Performance < 500ms (p95), < 2s carga
- ✅ UI responsive (desktop + tablet)
- ✅ Documentación API (Swagger) + deployment runbook
- ✅ Adopción 100% equipo en week 4 post-launch

---

## 📞 Escalaciones y Contactos

| Rol | Persona | Responsabilidad |
|-----|---------|-----------------|
| Product Owner | Laura | Decisiones de feature, prioridad |
| Tech Lead | Marcos | Arquitectura, decisiones técnicas |
| Project Manager | Roberto | Timeline, scope, blockers |

### Criterio de Escalación
Si hay conflicto technical vs. business → elevar a dirección

---

## 📝 Historial de Cambios

| Versión | Fecha | Cambio | Autor |
|---------|-------|--------|-------|
| 1.0 | 24 Oct | MVP backlog inicial con 3 historias + 2 edge cases | Laura (PO) |
| 1.1 (TODO) | - | Agregar dashboard metrics & search | - |
| 1.2 (TODO) | - | Post-MVP: Dark Mode, Time Tracking | - |

---

**Backlog Status:** ✅ READY FOR PLANNING POKER  
**Aprobado por:** Laura (PO)  
**Última actualización:** 24 de Octubre, 2024

---

## 📎 Anexos

### A. Referencias PRD
- Versión: 1.0
- Fecha: 24 de Octubre
- Timeline: 3 semanas MVP
- Equipo: 4 personas

### B. Stack Tecnológico (Referencia)
- **Backend:** Node.js + Express/Fastify + Prisma + PostgreSQL
- **Frontend:** React 18 + Tailwind + Shadcn/ui + React Beautiful DnD
- **Email:** Sendgrid/AWS SES
- **Testing:** Jest, Vitest, Cypress

### C. Links Relacionados
- `specs.md` - Product Requirements Document
- `HISTORIAS_DE_USUARIO_MVP.md` - Detalle expandido de CAs
- `USER_STORIES_MVP.feature` - Gherkin scenarios ejecutables
