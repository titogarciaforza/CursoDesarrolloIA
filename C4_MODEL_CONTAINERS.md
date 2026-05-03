# Modelo C4 - Nivel de Contenedores (Mini Jira)

**Versión:** 1.0  
**Fecha:** 2 de Mayo de 2026  
**Responsable:** Arquitecto de Software  
**Proyecto:** Mini Jira MVP

---

## Descripción General

El modelo C4 a nivel de contenedores describe la arquitectura técnica de Mini Jira, desglosando el sistema en contenedores independientes (servicios, aplicaciones, bases de datos, etc.) y sus relaciones de comunicación.

### Tecnologías Identificadas:
- **Backend:** Node.js + Express.js
- **Frontend:** React 18+ con TypeScript
- **Base de Datos:** PostgreSQL 14+
- **Email Service:** SendGrid API
- **Autenticación:** JWT + bcrypt
- **Hosting:** Docker + AWS/Azure/GCP
- **Reverse Proxy:** Nginx

---

## Diagrama C4 - Contenedores (Mermaid.js)

```mermaid
graph TB
    subgraph "Sistema Mini Jira"
        subgraph "Cliente"
            WEB["🌐 Aplicación Web<br/>React 18 + TypeScript<br/>(Kanban Board, Métricas,<br/>Comentarios, Filtros)"]
        end
        
        subgraph "API Gateway & Reverse Proxy"
            NGINX["⚙️ Nginx Reverse Proxy<br/>(HTTPS, Balanceo de Carga,<br/>Cache de Assets)"]
        end
        
        subgraph "Backend"
            API["🔌 API REST<br/>Express.js + Node.js<br/>(Controllers, Servicios,<br/>Validación Joi/Zod)"]
            AUTH["🔐 Autenticación<br/>JWT + bcrypt<br/>(Login, Token Refresh,<br/>Validación de Sesiones)"]
            STATE["📊 Máquina de Estados<br/>(Por Hacer, En Progreso,<br/>Review, Bloqueado, Listo)"]
            NOTIF["📧 Servicio de Notificaciones<br/>(Menciones, Asignaciones,<br/>Cambios de Estado,<br/>Deduplicación)"]
            METRICS["📈 Agregador de Métricas<br/>(Tickets/mes, Distribución,<br/>Velocidad, Atribución)"]
        end
        
        subgraph "Persistencia"
            DB["🗄️ PostgreSQL 14+<br/>(Tickets, Usuarios,<br/>Comentarios, Logs)"]
            CACHE["⚡ Redis (Opcional)<br/>(Sesiones, Caché de Filtros,<br/>Rate Limiting)"]
        end
        
        subgraph "Servicios Externos"
            SENDGRID["📮 SendGrid API<br/>(Envío de Emails,<br/>Templates)"]
            LDAP["🔑 LDAP/OAuth Corporativo<br/>(SSO Integración,<br/>Fallback: Login Manual)"]
        end
        
        subgraph "Infraestructura & Monitoreo"
            LOGGING["📝 Winston/Pino Logging<br/>(Logs Estructurados,<br/>Debugging)"]
            DOCKER["🐳 Docker Containers<br/>(Backend, Frontend,<br/>PostgreSQL, Redis)"]
            CI_CD["🔄 CI/CD<br/>GitHub Actions<br/>(Tests, Build, Deploy)"]
        end
    end
    
    %% Relaciones - Frontend
    WEB -->|HTTPS Request| NGINX
    
    %% Relaciones - Nginx
    NGINX -->|Reverse Proxy| API
    NGINX -->|Serve Assets| WEB
    
    %% Relaciones - API Backend
    API -->|Autenticación| AUTH
    API -->|Validación| STATE
    AUTH -->|Generar JWT| API
    API -->|Validar Estados| STATE
    API -->|Crear Evento| NOTIF
    API -->|Query/Aggregate| METRICS
    
    %% Relaciones - Persistencia
    API -->|CRUD| DB
    AUTH -->|Consultas Usuario| DB
    STATE -->|Actualizar Estado| DB
    NOTIF -->|Log Notificación| DB
    METRICS -->|Lectura Histórica| DB
    API -->|Sesión/Caché| CACHE
    
    %% Relaciones - Notificaciones
    NOTIF -->|HTTP POST| SENDGRID
    NOTIF -->|Log Evento| LOGGING
    
    %% Relaciones - Autenticación Corporativa
    AUTH -->|Validar SSO| LDAP
    
    %% Relaciones - Monitoreo
    API -->|Structured Logs| LOGGING
    STATE -->|Error Logs| LOGGING
    NOTIF -->|Audit Trail| LOGGING
    
    %% Relaciones - Infraestructura
    DOCKER -->|Contiene| API
    DOCKER -->|Contiene| DB
    DOCKER -->|Contiene| CACHE
    CI_CD -->|Deploy| DOCKER
    
    %% Estilos
    style WEB fill:#e1f5ff,stroke:#01579b,stroke-width:2px
    style API fill:#fff3e0,stroke:#e65100,stroke-width:2px
    style AUTH fill:#f3e5f5,stroke:#4a148c,stroke-width:2px
    style STATE fill:#f3e5f5,stroke:#4a148c,stroke-width:2px
    style NOTIF fill:#e8f5e9,stroke:#1b5e20,stroke-width:2px
    style METRICS fill:#e8f5e9,stroke:#1b5e20,stroke-width:2px
    style DB fill:#fce4ec,stroke:#880e4f,stroke-width:2px
    style CACHE fill:#fce4ec,stroke:#880e4f,stroke-width:2px
    style NGINX fill:#f1f8e9,stroke:#33691e,stroke-width:2px
    style SENDGRID fill:#fff9c4,stroke:#f57f17,stroke-width:2px
    style LDAP fill:#fff9c4,stroke:#f57f17,stroke-width:2px
    style LOGGING fill:#eceff1,stroke:#263238,stroke-width:2px
    style DOCKER fill:#eceff1,stroke:#263238,stroke-width:2px
    style CI_CD fill:#eceff1,stroke:#263238,stroke-width:2px
```

---

## Descripción Detallada de Contenedores

### 1. **Aplicación Web (React 18+)**
- **Tipo:** Single Page Application (SPA)
- **Responsabilidades:**
  - Interfaz Kanban (4 columnas: Por Hacer, En Progreso, Review, Listo)
  - Gestión de comentarios y menciones (@usuario)
  - Filtrado avanzado (estado, prioridad, etiquetas, asignado a, fecha)
  - Dashboard de métricas (gráficas: tickets/mes, distribución, velocidad, atribución)
  - Autenticación (login, logout, token refresh)
- **Tecnología:** React 18, TypeScript, Tailwind CSS, Shadcn/ui, React Hook Form, Zustand (state management), React Beautiful DnD (drag-drop)
- **Comunicación:** HTTPS REST API con Axios (interceptores para auth, retry logic)

### 2. **API REST (Express.js + Node.js)**
- **Tipo:** Backend Monolítico
- **Responsabilidades:**
  - CRUD de tickets con validación de máquina de estados
  - Gestión de comentarios y menciones
  - Filtrado y búsqueda full-text (PostgreSQL)
  - Autenticación y autorización (JWT)
  - Orquestación de servicios (notificaciones, métricas)
  - Rate limiting y validación de input (Joi/Zod)
- **Tecnología:** Node.js 18+, Express.js, Prisma ORM, Joi/Zod validation
- **Endpoints principales:** `/tickets`, `/comments`, `/users`, `/auth`, `/metrics`, `/filters`

### 3. **Autenticación (JWT + bcrypt)**
- **Tipo:** Servicio de Autenticación (módulo interno)
- **Responsabilidades:**
  - Validación de credenciales (bcrypt)
  - Generación de JWT access/refresh tokens
  - Validación de tokens en cada request
  - Integración SSO corporativo (LDAP/OAuth fallback)
  - Gestión de sesiones sin estado (stateless)
- **Tecnología:** bcrypt, JWT, LDAP client (optional), OAuth 2.0

### 4. **Máquina de Estados**
- **Tipo:** Lógica de Dominio
- **Responsabilidades:**
  - Validación de transiciones de estado permitidas
  - Enforcement de reglas de negocio (ej: Bloqueado → En Progreso requerido antes de Listo)
  - Detección de race conditions (HTTP 409 Conflict)
  - Versionado de cambios (version field, last_modified timestamp)
- **Transiciones válidas:**
  ```
  Por Hacer ↔ En Progreso
  En Progreso → Review
  Review → Bloqueado | Listo
  Bloqueado → En Progreso
  ```

### 5. **Servicio de Notificaciones**
- **Tipo:** Servicio Asincrónico
- **Responsabilidades:**
  - Procesamiento de eventos (menciones, asignaciones, cambios de estado)
  - Deduplicación de notificaciones (consolidación por usuario+acción/hora)
  - Envío de emails vía SendGrid API
  - Log de auditoría de notificaciones
- **Triggers:** Menciones (@usuario), asignación, cambio de estado, seguimiento de ticket
- **Tecnología:** Event-driven (MessageQueue o async handlers), SendGrid SDK

### 6. **Agregador de Métricas**
- **Tipo:** Servicio de Reporting (Lectura)
- **Responsabilidades:**
  - Agregación diaria de datos (cron job nocturno)
  - Cálculo de: tickets cerrados/mes, distribución por estado, velocidad (tickets/semana), atribución por usuario
  - Caché de resultados para dashboards (Redis)
  - Exclusión de tickets archivados en métricas
- **Frecuencia:** Cron job nocturno (update diario)

### 7. **PostgreSQL 14+**
- **Tipo:** Base de Datos Relacional
- **Responsabilidades:**
  - Almacenamiento de tickets, usuarios, comentarios
  - Índices para performance (state, created_at, assigned_to)
  - Full-text search en título+descripción
  - JSON fields para metadata flexible
  - Transacciones ACID para integridad de datos
  - Timestamps y versionado (last_modified, version)
- **Schemas principales:**
  - `users` (id, email, name, role, password_hash, active)
  - `tickets` (id, title, description, state, priority, assigned_to, creator, tags, created_at, updated_at, archived, version)
  - `comments` (id, ticket_id, author, content, mentions, created_at)
  - `saved_filters` (id, user_id, filter_config, created_at)

### 8. **Redis (Opcional - Caché)**
- **Tipo:** Almacenamiento en Memoria
- **Responsabilidades:**
  - Caché de sesiones JWT (refresh tokens)
  - Caché de filtros guardados por usuario
  - Rate limiting counter por usuario
  - Resultados de métricas pre-calculadas
- **TTL:** Configurables por tipo de dato

### 9. **Nginx Reverse Proxy**
- **Tipo:** API Gateway
- **Responsabilidades:**
  - Terminación TLS/HTTPS
  - Balanceo de carga (si múltiples replicas de API)
  - Cache de assets estáticos (frontend compiled)
  - Rate limiting a nivel de proxy
  - Compresión gzip
- **Configuración:** SSL certificates, upstream servers, gzip, cache-control headers

### 10. **SendGrid API**
- **Tipo:** Servicio Externo (SaaS)
- **Responsabilidades:**
  - Envío de emails transaccionales
  - Templates de emails (menciones, asignaciones, cambios de estado)
  - Tracking de aperturas/clicks (opcional)
- **Autenticación:** API Key

### 11. **LDAP/OAuth Corporativo**
- **Tipo:** Servicio Externo (Autenticación)
- **Responsabilidades:**
  - Validación de credenciales corporativas (SSO)
  - Sincronización de usuarios (si aplica)
  - Fallback: Login manual con bcrypt local si SSO no disponible

### 12. **Logging (Winston/Pino)**
- **Tipo:** Servicio de Logging Centralizado
- **Responsabilidades:**
  - Registro estructurado de eventos
  - Logs de autenticación, cambios de estado, notificaciones
  - Audit trail para acciones críticas (archivado, cambios de permiso)
  - Almacenamiento local (MVP) → ELK Stack en v1.1

### 13. **Docker Containers**
- **Tipo:** Orquestación de Contenedores
- **Responsabilidades:**
  - Empaquetamiento de API, Frontend, PostgreSQL, Redis en imágenes Docker
  - Docker Compose para desarrollo local
  - Reproducibilidad en múltiples ambientes
- **Dockerfile:** Backend (Node.js), Frontend (Node.js build → Nginx serve), DB (PostgreSQL image oficial)

### 14. **CI/CD (GitHub Actions)**
- **Tipo:** Pipeline de Integración Continua
- **Responsabilidades:**
  - Ejecución de tests (Jest, Vitest)
  - Linting (ESLint, Prettier)
  - Build de imágenes Docker
  - Push a registry (Docker Hub, ECR)
  - Deployment automático a staging/producción
- **Triggers:** Push a `main`, PR, manual trigger

---

## Flujos de Comunicación Principales

### A. **Flujo de Autenticación**
```
1. Usuario ingresa credenciales (Login)
   ↓
2. Frontend → API POST /auth/login
   ↓
3. API → Validar (bcrypt) en DB
   ↓
4. API → Generar JWT (access + refresh token)
   ↓
5. Frontend recibe JWT → Almacena en localStorage/sessionStorage
   ↓
6. Requests subsecuentes incluyen Authorization: Bearer <JWT>
   ↓
7. API Middleware valida JWT → Continúa o 401 Unauthorized
```

### B. **Flujo de Creación de Ticket**
```
1. Usuario crea ticket en Kanban UI
   ↓
2. Frontend POST /tickets { title, description, priority, tags, assigned_to }
   ↓
3. API valida schema (Joi/Zod)
   ↓
4. API valida permisos (JWT payload)
   ↓
5. API INSERT en PostgreSQL (state='Por Hacer', created_by=current_user)
   ↓
6. API emite evento "ticket_created"
   ↓
7. Servicio Notificaciones → Si assigned_to != creator → Enviar email vía SendGrid
   ↓
8. Frontend recibe { id, created_at, ... } → Actualiza Kanban en tiempo real (WebSocket opcional)
```

### C. **Flujo de Cambio de Estado (Race Condition Handled)**
```
1. Usuario arrastra ticket de "Por Hacer" a "En Progreso"
   ↓
2. Frontend PATCH /tickets/:id { state: 'En Progreso' }
   ↓
3. API Máquina de Estados valida transición
   ↓
4. API SELECT ticket FOR UPDATE (lock pessimista opcional)
   ↓
5. API verifica version (optimista: si timestamp_incoming > timestamp_db, procede)
   ↓
6. API UPDATE tickets SET state=..., version=version+1, updated_at=now()
   ↓
7. Si conflict (otro usuario ya cambió): HTTP 409 → Frontend recarga
   ↓
8. API emite evento "state_changed"
   ↓
9. Servicio Notificaciones → Si ticket tiene seguidores → Email consolidado
```

### D. **Flujo de Menciones en Comentarios**
```
1. Usuario escribe comentario con @otroUsuario
   ↓
2. Frontend POST /comments { ticket_id, content }
   ↓
3. API detecta regex @usuario en content
   ↓
4. API valida que usuario existe en DB
   ↓
5. API INSERT comment con mentions array
   ↓
6. API emite evento "comment_created + mentions"
   ↓
7. Servicio Notificaciones → Deduplicación (usuario mention + asignación en <500ms = 1 email)
   ↓
8. Servicio Notificaciones → POST https://api.sendgrid.com/v3/mail/send
   ↓
9. SendGrid envía email con template (mention + context del ticket)
```

### E. **Flujo de Dashboard de Métricas**
```
1. Cron Job (24:00) dispara agregación diaria
   ↓
2. Agregador Métricas → SELECT COUNT(*) FROM tickets WHERE state=? (últimos 6 meses)
   ↓
3. Calcula: 
   - Tickets cerrados por mes
   - Distribución por estado (hoy)
   - Velocidad promedio (tickets completados/semana)
   - Atribución por usuario (asignaciones activas)
   ↓
4. Excluye archived=true
   ↓
5. Guarda resultados en Redis (TTL 24h)
   ↓
6. Usuario accede a Dashboard → GET /metrics
   ↓
7. API devuelve datos cacheados (Redis hit)
   ↓
8. Frontend renderiza gráficas (Recharts/Chart.js)
```

---

## Decisiones Arquitectónicas (ADR)

### **ADR-001: Monolito vs Microservicios**
- **Decisión:** Monolito en MVP (Backend unificado)
- **Razón:** Equipo pequeño (4 personas), timeline ajustado (3 semanas), usuarios limitados (10 inicialmente)
- **Futuro:** Extracción de Notificaciones + Métricas a servicios separados en v1.1+ si escalabilidad lo requiere

### **ADR-002: Concurrencia - Optimista vs Pessimista**
- **Decisión:** Optimista (Last-Write-Wins con versionado)
- **Razón:** Evita deadlocks, mejor performance, apropiado para equipos pequeños con cambios controlados
- **Excepción:** Estados usan pessimistic locks (HTTP 409 si conflicto)

### **ADR-003: Caching**
- **Decisión:** Redis opcional en MVP, recomendado para sesiones + métricas
- **Razón:** Reduce carga en DB para filtros guardados, acelera dashboard

### **ADR-004: Notificaciones**
- **Decisión:** Email inmediato (no digest en MVP)
- **Razón:** Simplicidad, feedback rápido a usuarios
- **Deduplicación:** Consolida múltiples eventos por usuario+acción en ventana de 1 hora

### **ADR-005: Autenticación**
- **Decisión:** JWT stateless + bcrypt
- **Razón:** Escalable, sin sesiones server-side, fácil de testear

---

## Restricciones de Implementación

| Restricción | Descripción |
|---|---|
| **Performance API** | p95 < 500ms, carga pagina < 2s |
| **Cobertura Tests** | 80% mínimo (unit + integration) |
| **Uptime MVP** | 99.5% (no SLA formal) |
| **Capacidad Inicial** | 1K tickets, 100 usuarios (no optimizar para millones) |
| **Borrado Datos** | Lógico (soft delete), no borrado físico |
| **Race Conditions** | Testeo explícito, documentación de mitigaciones |

---

## Notas de Implementación

1. **Migrations DB:** Usar Prisma Migrate para versionado de schema
2. **API Documentation:** OpenAPI/Swagger (Swagger UI en `/api-docs`)
3. **Rollback Strategy:** Git tags + Docker rollback a imagen anterior
4. **Monitoring:** Prometheus + Grafana en v1.1 (MVP: logs locales + Winston)
5. **Load Testing:** k6 script para simular 10 usuarios concurrentes (MVP opcional)

---

## Próximos Pasos

1. **Refinamiento de ADRs:** Validar con Marcos (Tech Lead)
2. **Diagramas de Secuencia:** Detallar flujos críticos (race conditions, SSO fallback)
3. **Diagrama C4 - Componentes:** Desglosar cada contenedor en componentes internos
4. **API OpenAPI:** Generar spec de endpoints del Core Backend
5. **Documento de Deployment:** Instrucciones de despliegue en Docker + AWS/Azure

