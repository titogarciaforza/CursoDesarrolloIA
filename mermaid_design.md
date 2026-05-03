# Mini Jira - Diseño Arquitectónico C4 + Secuencias (Mermaid.js)

**Versión:** 2.0  
**Fecha:** 2 de Mayo de 2026  
**Basado en:** specs.md + BACKLOG.md  
**Responsable:** Arquitecto de Software  

---

## 📋 Índice

1. [C4 - System Context](#c4---system-context)
2. [C4 - Containers](#c4---containers)
3. [C4 - Components (Backend)](#c4---components-backend)
4. [Máquina de Estados](#máquina-de-estados)
5. [Flujos de Secuencia Críticos](#flujos-de-secuencia-críticos)
6. [Matriz de Permisos](#matriz-de-permisos)
7. [Edge Cases - Diagrama de Decisiones](#edge-cases---diagrama-de-decisiones)

---

## C4 - System Context

Nivel 1: Vista de alto nivel del sistema Mini Jira y sus usuarios/sistemas externos.

```mermaid
graph TB
    subgraph "Usuarios"
        USER1["👤 Usuario Normal<br/>(10 personas equipo)"]
        ADMIN["👤 Admin<br/>(Tech Support)"]
    end
    
    subgraph "Sistema Mini Jira"
        MINIJIRA["🎯 Mini Jira<br/>Herramienta de Gestión<br/>de Tickets Interna<br/><br/>- Kanban Board<br/>- CRUD Tickets<br/>- Comentarios<br/>- Métricas"]
    end
    
    subgraph "Sistemas Externos"
        SENDGRID["📮 SendGrid<br/>Email Service"]
        LDAP["🔑 LDAP/OAuth<br/>SSO Corporativo"]
    end
    
    USER1 -->|Accede Web| MINIJIRA
    ADMIN -->|Gestiona Usuarios| MINIJIRA
    MINIJIRA -->|Envía Notificaciones| SENDGRID
    MINIJIRA -->|Valida Credenciales| LDAP
    
    style USER1 fill:#e1f5ff,stroke:#01579b,stroke-width:2px
    style ADMIN fill:#f3e5f5,stroke:#4a148c,stroke-width:2px
    style MINIJIRA fill:#fff3e0,stroke:#e65100,stroke-width:2px
    style SENDGRID fill:#fff9c4,stroke:#f57f17,stroke-width:2px
    style LDAP fill:#fff9c4,stroke:#f57f17,stroke-width:2px
```

---

## C4 - Containers

Nivel 2: Arquitectura de contenedores (aplicaciones, BD, servicios).

```mermaid
graph TB
    subgraph "Cliente"
        WEB["🌐 Web Application<br/>React 18 + TypeScript<br/>(Kanban, Metrics, Comments)"]
    end
    
    subgraph "Gateway"
        NGINX["⚙️ Nginx Reverse Proxy<br/>(HTTPS, Load Balancing,<br/>Cache Static Assets)"]
    end
    
    subgraph "Backend Services"
        API["🔌 API REST<br/>Express.js + Node.js<br/>(Routes, Controllers,<br/>Business Logic)"]
        
        AUTH["🔐 Auth Module<br/>JWT + bcrypt<br/>(Login, Token Management)"]
        
        STATE["📊 State Machine<br/>(Ticket State Transitions<br/>Validation)"]
        
        NOTIF["📧 Notification Service<br/>(Email Queue,<br/>Deduplication)"]
        
        METRICS["📈 Metrics Aggregator<br/>(Daily Cron Job,<br/>Dashboard Data)"]
    end
    
    subgraph "Data Layer"
        DB["🗄️ PostgreSQL 14+<br/>(Tickets, Users,<br/>Comments, Audit Logs)"]
        
        CACHE["⚡ Redis Cache<br/>(Sessions, Filters,<br/>Rate Limiting)"]
    end
    
    subgraph "External Services"
        SENDGRID["📮 SendGrid API<br/>(Email Delivery)"]
        LDAP["🔑 LDAP/OAuth<br/>(SSO Integration)"]
    end
    
    subgraph "Infrastructure"
        DOCKER["🐳 Docker Containers<br/>(Backend, Frontend,<br/>PostgreSQL, Redis)"]
        
        LOGGING["📝 Logging System<br/>(Winston/Pino)"]
    end
    
    %% Frontend → Gateway
    WEB -->|HTTPS Request| NGINX
    NGINX -->|Reverse Proxy| API
    NGINX -->|Serve Assets| WEB
    
    %% API → Internal Services
    API -->|Validate Auth| AUTH
    API -->|Check Transitions| STATE
    API -->|Trigger Events| NOTIF
    API -->|Query Data| METRICS
    
    %% Services → Database
    API -->|CRUD Operations| DB
    AUTH -->|User Queries| DB
    STATE -->|Update State| DB
    NOTIF -->|Log Events| DB
    METRICS -->|Historical Data| DB
    
    %% Caching
    API -->|Cache/Session| CACHE
    AUTH -->|Refresh Tokens| CACHE
    METRICS -->|Results Cache| CACHE
    
    %% External Integrations
    NOTIF -->|HTTP POST| SENDGRID
    AUTH -->|Validate SSO| LDAP
    
    %% Logging
    API -->|Structured Logs| LOGGING
    NOTIF -->|Audit Trail| LOGGING
    
    %% Infrastructure
    DOCKER -->|Runs| API
    DOCKER -->|Runs| DB
    DOCKER -->|Runs| CACHE
    
    style WEB fill:#e1f5ff,stroke:#01579b,stroke-width:2px
    style NGINX fill:#f1f8e9,stroke:#33691e,stroke-width:2px
    style API fill:#fff3e0,stroke:#e65100,stroke-width:2px
    style AUTH fill:#f3e5f5,stroke:#4a148c,stroke-width:2px
    style STATE fill:#f3e5f5,stroke:#4a148c,stroke-width:2px
    style NOTIF fill:#e8f5e9,stroke:#1b5e20,stroke-width:2px
    style METRICS fill:#e8f5e9,stroke:#1b5e20,stroke-width:2px
    style DB fill:#fce4ec,stroke:#880e4f,stroke-width:2px
    style CACHE fill:#fce4ec,stroke:#880e4f,stroke-width:2px
    style SENDGRID fill:#fff9c4,stroke:#f57f17,stroke-width:2px
    style LDAP fill:#fff9c4,stroke:#f57f17,stroke-width:2px
    style DOCKER fill:#eceff1,stroke:#263238,stroke-width:2px
    style LOGGING fill:#eceff1,stroke:#263238,stroke-width:2px
```

---

## C4 - Components (Backend)

Nivel 3: Componentes internos del Backend API.

```mermaid
graph TB
    subgraph "API Request Handling"
        ROUTER["🔀 Express Router<br/>(Route Definition)"]
        MIDDLEWARE["🛡️ Middleware Stack<br/>(Auth, Validation,<br/>Error Handling)"]
    end
    
    subgraph "Core Business Logic"
        TICKETCTRL["🎫 Ticket Controller<br/>(CRUD Logic)"]
        TICKETSRV["🎯 Ticket Service<br/>(Business Rules,<br/>Validation)"]
        
        COMMENTCTRL["💬 Comment Controller"]
        COMMENTSRV["💬 Comment Service<br/>(@mention parsing,<br/>Email triggers)"]
        
        AUTHCTRL["🔐 Auth Controller<br/>(Login, Logout)"]
        AUTHSRV["🔐 Auth Service<br/>(JWT Gen/Validation,<br/>bcrypt)"]
        
        USERSRV["👤 User Service<br/>(Role Management,<br/>Activation)"]
    end
    
    subgraph "Domain Logic"
        STATEMACH["📊 State Machine<br/>(Transition Validation,<br/>Conflict Detection)"]
        
        PERMISSIONSVC["🔑 Permission Service<br/>(Role-Based Access,<br/>Resource Authorization)"]
    end
    
    subgraph "Integration Services"
        EMAILSVC["📧 Email Service<br/>(Queue Management,<br/>SendGrid Client,<br/>Retry Logic)"]
        
        NOTIFDEDUP["🔔 Notification Dedup<br/>(Consolidation Logic,<br/>< 500ms Window)"]
        
        METRICSSVC["📈 Metrics Service<br/>(Aggregation,<br/>Cache Management)"]
    end
    
    subgraph "Data Access"
        TICKETREPO["🗂️ Ticket Repository<br/>(Prisma ORM)"]
        COMMENTREPO["🗂️ Comment Repository"]
        USERREPO["🗂️ User Repository"]
        LOGGINGREPO["🗂️ Audit Log Repository"]
    end
    
    subgraph "External Adapters"
        SENDGRIDADAPTER["📮 SendGrid Adapter<br/>(API Client,<br/>Rate Limiting)"]
        
        LDAPADAPTER["🔑 LDAP Adapter<br/>(SSO Integration)"]
    end
    
    %% Request Flow
    ROUTER -->|Route to Handler| MIDDLEWARE
    MIDDLEWARE -->|Validate JWT| AUTHSRV
    MIDDLEWARE -->|Parse Input| ROUTER
    
    %% Ticket Endpoints
    ROUTER -->|POST/GET/PATCH| TICKETCTRL
    TICKETCTRL -->|Business Logic| TICKETSRV
    TICKETSRV -->|Check State| STATEMACH
    TICKETSRV -->|Check Permissions| PERMISSIONSVC
    TICKETSRV -->|Persist| TICKETREPO
    TICKETREPO -->|ORM Query| DB[(PostgreSQL)]
    
    %% Comments & Notifications
    ROUTER -->|POST| COMMENTCTRL
    COMMENTCTRL -->|Process| COMMENTSRV
    COMMENTSRV -->|Parse Mentions| NOTIFDEDUP
    COMMENTSRV -->|Persist| COMMENTREPO
    NOTIFDEDUP -->|Enqueue Email| EMAILSVC
    EMAILSVC -->|Send via API| SENDGRIDADAPTER
    SENDGRIDADAPTER -->|HTTP POST| SENDGRID[SendGrid]
    
    %% Auth Flow
    ROUTER -->|POST /auth/login| AUTHCTRL
    AUTHCTRL -->|Validate| AUTHSRV
    AUTHSRV -->|Check SSO| LDAPADAPTER
    AUTHSRV -->|Fallback bcrypt| USERREPO
    USERREPO -->|Query| DB
    
    %% Metrics
    ROUTER -->|GET /metrics| PERMISSIONSVC
    PERMISSIONSVC -->|Aggregate| METRICSSVC
    METRICSSVC -->|Cache/Query| DB
    
    %% Logging
    TICKETSRV -->|Audit Log| LOGGINGREPO
    COMMENTSRV -->|Audit Log| LOGGINGREPO
    AUTHSRV -->|Audit Log| LOGGINGREPO
    
    style ROUTER fill:#fff3e0,stroke:#e65100,stroke-width:2px
    style MIDDLEWARE fill:#fff3e0,stroke:#e65100,stroke-width:2px
    style TICKETCTRL fill:#fff3e0,stroke:#e65100,stroke-width:2px
    style TICKETSRV fill:#fff3e0,stroke:#e65100,stroke-width:2px
    style COMMENTCTRL fill:#fff3e0,stroke:#e65100,stroke-width:2px
    style COMMENTSRV fill:#fff3e0,stroke:#e65100,stroke-width:2px
    style AUTHCTRL fill:#f3e5f5,stroke:#4a148c,stroke-width:2px
    style AUTHSRV fill:#f3e5f5,stroke:#4a148c,stroke-width:2px
    style USERSRV fill:#f3e5f5,stroke:#4a148c,stroke-width:2px
    style STATEMACH fill:#ffe0b2,stroke:#e65100,stroke-width:2px
    style PERMISSIONSVC fill:#ffe0b2,stroke:#e65100,stroke-width:2px
    style EMAILSVC fill:#e8f5e9,stroke:#1b5e20,stroke-width:2px
    style NOTIFDEDUP fill:#e8f5e9,stroke:#1b5e20,stroke-width:2px
    style METRICSSVC fill:#e8f5e9,stroke:#1b5e20,stroke-width:2px
    style TICKETREPO fill:#fce4ec,stroke:#880e4f,stroke-width:2px
    style COMMENTREPO fill:#fce4ec,stroke:#880e4f,stroke-width:2px
    style USERREPO fill:#fce4ec,stroke:#880e4f,stroke-width:2px
    style LOGGINGREPO fill:#fce4ec,stroke:#880e4f,stroke-width:2px
    style SENDGRIDADAPTER fill:#fff9c4,stroke:#f57f17,stroke-width:2px
    style LDAPADAPTER fill:#fff9c4,stroke:#f57f17,stroke-width:2px
```

---

## Máquina de Estados

Estados permitidos y transiciones válidas para tickets.

```mermaid
stateDiagram-v2
    [*] --> PorHacer: Ticket Created
    
    PorHacer <--> EnProgreso: Start/Pause Work
    
    EnProgreso --> Review: Submit for Review
    
    Review --> Listo: Approve
    Review --> Bloqueado: Found Issues
    
    Bloqueado --> EnProgreso: Resume Work
    
    Listo --> [*]: Complete (TERMINAL)
    
    note right of PorHacer
        Initial state
        User can transition to
        En Progreso
    end note
    
    note right of EnProgreso
        Active work state
        Can transition back to
        Por Hacer or forward to Review
    end note
    
    note right of Review
        Peer review state
        Can transition to Listo or
        Bloqueado (no going back to En Progreso)
    end note
    
    note right of Bloqueado
        Blocked/Failed Review
        Must go back to En Progreso
        (cannot jump directly to Listo)
    end note
    
    note right of Listo
        Terminal state
        No transitions allowed
    end note
```

---

## Flujos de Secuencia Críticos

### 1. Flujo: Crear Ticket (US-001 - CA-1.1)

```mermaid
sequenceDiagram
    actor User
    participant Frontend as 🌐 Frontend<br/>React
    participant API as 🔌 API<br/>Express
    participant Auth as 🔐 Auth
    participant Validator as ✅ Validator<br/>Joi/Zod
    participant TicketSrv as 🎯 Ticket Service
    participant StateMach as 📊 State Machine
    participant DB as 🗄️ PostgreSQL
    participant Notif as 📧 Notification
    participant SendGrid as 📮 SendGrid
    
    User->>Frontend: Click "New Ticket"
    Frontend->>Frontend: Validate required fields<br/>(Title, Description, Priority, Tags)
    User->>Frontend: Enter Title, Description, etc.
    Frontend->>Frontend: Disable button if invalid
    User->>Frontend: Click "Create"
    
    Frontend->>API: POST /tickets<br/>{title, description, priority, tags, assigned_to}
    
    API->>Auth: Validate JWT Token
    Auth-->>API: ✅ Valid, user_id=123
    
    API->>Validator: Validate Input Schema
    Validator-->>API: ✅ Schema valid
    
    API->>TicketSrv: createTicket(payload, creator=123)
    TicketSrv->>StateMach: validateInitialState()
    StateMach-->>TicketSrv: ✅ Por Hacer is valid initial
    
    TicketSrv->>DB: INSERT ticket<br/>(state='Por Hacer', created_by=123, version=1)
    DB-->>TicketSrv: id=456, created_at=2026-05-02...
    
    TicketSrv->>Notif: emitEvent('ticket_created', {ticket_id=456, assigned_to})
    
    Notif->>Notif: Check if assigned_to != creator
    
    alt assigned_to exists
        Notif->>SendGrid: POST /mail/send<br/>(assigned_to, "New ticket assigned to you")
        SendGrid-->>Notif: ✅ Email queued
    end
    
    TicketSrv-->>API: {id: 456, status: 'Por Hacer', ...}
    API-->>Frontend: 201 Created {ticket}
    Frontend->>Frontend: Add card to "Por Hacer" column
    Frontend-->>User: ✅ Ticket created successfully
```

---

### 2. Flujo: Cambio de Estado (US-001 - CA-1.2) + Race Condition

```mermaid
sequenceDiagram
    actor Sofia
    actor Roberto
    participant Frontend1 as 🌐 Frontend<br/>(Sofia)
    participant Frontend2 as 🌐 Frontend<br/>(Roberto)
    participant API as 🔌 API<br/>Express
    participant StateMach as 📊 State Machine
    participant DB as 🗄️ PostgreSQL
    participant Notif as 📧 Notification
    
    Note over Sofia,Roberto: Both edit ticket simultaneously<br/>version=1, last_modified=14:00:00Z
    
    Sofia->>Frontend1: Drag ticket to "En Progreso"
    Roberto->>Frontend2: Drag ticket to "Review"
    
    par Sofia's Request
        Frontend1->>API: PATCH /tickets/456<br/>{state: 'En Progreso', version: 1, last_modified: 14:00:00Z}
        API->>StateMach: validateTransition('Por Hacer' → 'En Progreso')
        StateMach-->>API: ✅ Valid transition
        API->>DB: SELECT ticket WHERE id=456
        DB-->>API: version=1, state='Por Hacer'
        API->>DB: Check version match (1 == 1) ✅
        API->>DB: UPDATE ticket SET state='En Progreso', version=2, updated_at=14:00:01Z
        DB-->>API: ✅ Updated
        API->>Notif: emitEvent('state_changed', state='En Progreso')
        API-->>Frontend1: 200 OK {state: 'En Progreso', version: 2}
    and Roberto's Request (starts at 14:00:00Z)
        Frontend2->>API: PATCH /tickets/456<br/>{state: 'Review', version: 1, last_modified: 14:00:00Z}
        API->>StateMach: validateTransition('Por Hacer' → 'Review')
        StateMach-->>API: ❌ Invalid (must go through En Progreso)
    end
    
    API-->>Frontend2: 400 Bad Request<br/>"Invalid state transition:<br/>Por Hacer → Review not allowed"
    
    Frontend1-->>Sofia: ✅ State changed to "En Progreso"
    Frontend2-->>Roberto: ❌ Error: Invalid transition<br/>Reloading ticket...
    
    Roberto->>Frontend2: User reloads
    Frontend2->>API: GET /tickets/456
    API-->>Frontend2: {state: 'En Progreso', version: 2}
    Frontend2->>Frontend2: Update display
    Roberto->>Frontend2: Drag from "En Progreso" to "Review"
    Frontend2->>API: PATCH /tickets/456<br/>{state: 'Review', version: 2}
    API->>StateMach: validateTransition('En Progreso' → 'Review') ✅
    API->>DB: UPDATE ticket SET state='Review', version=3
    API-->>Frontend2: 200 OK
    Frontend2-->>Roberto: ✅ State changed to "Review"
```

---

### 3. Flujo: Menciones en Comentario (US-003 - CA-3.2)

```mermaid
sequenceDiagram
    actor User1 as 👤 Sofia
    actor User2 as 👤 Roberto
    participant Frontend as 🌐 Frontend
    participant API as 🔌 API
    participant Validator as ✅ Validator
    participant CommentSrv as 💬 Comment Service
    participant NotifDedup as 🔔 Deduplication
    participant EmailSvc as 📧 Email Service
    participant SendGrid as 📮 SendGrid
    participant DB as 🗄️ PostgreSQL
    
    User1->>Frontend: Write comment:<br/>"@Roberto please review"
    Frontend->>Frontend: Detect @mention regex
    Frontend->>API: POST /comments<br/>{ticket_id: 456, content: "@Roberto please review"}
    
    API->>Validator: validateMention("@Roberto")
    Validator->>DB: SELECT user WHERE username='Roberto'
    DB-->>Validator: user_id=789 ✅
    
    API->>CommentSrv: createComment(payload, author=123)
    CommentSrv->>DB: INSERT comment<br/>(ticket_id=456, author=123, content="...", mentions=[789])
    DB-->>CommentSrv: id=999, created_at=14:05:00Z
    
    CommentSrv->>NotifDedup: emitEvent('comment_with_mention', {user_id: 789, ticket_id: 456})
    
    NotifDedup->>NotifDedup: Check dedup window (< 500ms)<br/>Same user (Roberto=789) + action?
    NotifDedup->>NotifDedup: Add to queue
    
    Note over NotifDedup: If multiple events for Roberto<br/>in < 500ms window:<br/>- Mention + Assign + State Change<br/>→ CONSOLIDATE into 1 email
    
    NotifDedup->>EmailSvc: enqueueEmail({user_id: 789, type: 'mention', ticket_id: 456})
    EmailSvc->>EmailSvc: Wait 500ms for additional events
    EmailSvc->>EmailSvc: Build email template:<br/>Subject: "@Sofia mentioned you in ticket #456"<br/>Body: [snippet + link]
    
    EmailSvc->>SendGrid: POST /v3/mail/send<br/>{to: 'roberto@company.com', subject, html}
    SendGrid-->>EmailSvc: ✅ Email queued
    
    API-->>Frontend: 201 Created {comment_id: 999}
    Frontend-->>User1: ✅ Comment posted
    
    Note over User2: Roberto receives email in inbox (if configured)
    User2->>User2: Clicks email link
    User2->>Frontend: Redirected to ticket #456
    Frontend->>API: GET /tickets/456
    Frontend-->>User2: 🔗 Ticket displayed
```

---

### 4. Flujo: Autenticación con Fallback (US-002 - CA-2.1)

```mermaid
sequenceDiagram
    actor User
    participant Frontend as 🌐 Frontend
    participant API as 🔌 API
    participant AuthSrv as 🔐 Auth Service
    participant LDAP as 🔑 LDAP/OAuth
    participant BcryptFallback as 🔐 Bcrypt<br/>(Fallback)
    participant DB as 🗄️ PostgreSQL
    participant Cache as ⚡ Redis
    
    User->>Frontend: Enter username + password
    Frontend->>API: POST /auth/login<br/>{username, password}
    
    API->>AuthSrv: authenticate(username, password)
    
    alt SSO Available
        AuthSrv->>LDAP: Validate credentials via LDAP
        LDAP-->>AuthSrv: ✅ Valid
        AuthSrv->>DB: Sync user from LDAP
        DB-->>AuthSrv: user_id=123, role='normal'
    else SSO Unavailable / Fallback
        AuthSrv->>DB: SELECT user WHERE username=?
        DB-->>AuthSrv: user_hash='$2b$10$...'
        AuthSrv->>BcryptFallback: compare(password, user_hash)
        BcryptFallback-->>AuthSrv: ✅ Match
    end
    
    AuthSrv->>AuthSrv: Generate JWT<br/>payload={user_id: 123, role: 'normal', email: '...'}<br/>sign with SECRET, exp=24h
    
    AuthSrv->>Cache: SET jwt:refresh:123<br/>refresh_token='...'<br/>TTL=7d
    
    AuthSrv-->>API: {access_token: 'eyJ...', refresh_token: '...', expires_in: 86400}
    
    API-->>Frontend: 200 OK {access_token, refresh_token, expires_in}
    
    Frontend->>Frontend: Store access_token in localStorage
    Frontend->>Frontend: Store refresh_token in httpOnly cookie
    
    Frontend-->>User: ✅ Logged in successfully
    
    Note over Frontend: Subsequent requests include:<br/>Authorization: Bearer eyJ...
```

---

## Matriz de Permisos

```mermaid
graph LR
    subgraph "Permisos por Rol"
        direction LR
        
        subgraph "Usuario Normal"
            UN["✅ Ver todos tickets<br/>✅ Crear tickets<br/>✅ Editar propios<br/>✅ Cambiar estado propio<br/>✅ Comentar<br/>✅ Ver dashboard<br/>❌ Editar ajeno<br/>❌ Archivar<br/>❌ Gestionar usuarios"]
        end
        
        subgraph "Admin"
            AD["✅ Ver todos tickets<br/>✅ Crear tickets<br/>✅ Editar cualquiera<br/>✅ Cambiar estado cualquiera<br/>✅ Comentar<br/>✅ Ver dashboard<br/>✅ Editar ajeno<br/>✅ Archivar/Recuperar<br/>✅ Gestionar usuarios<br/>✅ Ver logs"]
        end
    end
    
    style UN fill:#e1f5ff,stroke:#01579b,stroke-width:2px
    style AD fill:#f3e5f5,stroke:#4a148c,stroke-width:2px
```

---

## Edge Cases - Diagrama de Decisiones

### EC-001: Edición Concurrente

```mermaid
graph TD
    A["Dos usuarios editan<br/>mismo ticket"] --> B{¿Mismo campo?}
    
    B -->|No| C["✅ Merge Campos<br/>Ambos cambios aplicados<br/>version incrementa<br/>ambos reciben 200 OK"]
    
    B -->|Sí| D{"¿Quién escribió<br/>primero?"}
    
    D -->|Sofia| E["⏰ Sofia: 14:00:05Z<br/>Roberto: 14:00:08Z"]
    E --> F["❌ Last-Write-Wins<br/>Roberto gana<br/>Sofia recibe 200 OK<br/>Auditoría registra ambos"]
    
    B -->|Timestamp Anticuado| G["Sofía cargó ticket<br/>en 14:00:00Z (v=1)<br/>Roberto cambió<br/>en 14:00:30Z (v=2)<br/>Sofía intenta guardar<br/>con timestamp antiguo"]
    
    G --> H["🚨 HTTP 409 Conflict<br/>Sofía recibe error<br/>Must reload ticket"]
    
    style C fill:#c8e6c9,stroke:#2e7d32,stroke-width:2px
    style F fill:#ffe0b2,stroke:#e65100,stroke-width:2px
    style H fill:#ffcdd2,stroke:#c62828,stroke-width:2px
```

### EC-002: Validación de Entradas

```mermaid
graph TD
    A["Input Validation<br/>Flow"] --> B{¿Campo vacío?}
    
    B -->|Sí| C["Frontend Error:<br/>Button disabled<br/>NO request sent"]
    
    B -->|No| D{¿Excede límite?}
    
    D -->|Sí Título >120| E["Frontend blocks after 120<br/>Counter red 120/120"]
    
    D -->|Sí Desc >5000| F["Frontend blocks after 5000<br/>Counter red"]
    
    D -->|No| G{¿Enum válido?<br/>Priority, Tags, etc.}
    
    G -->|No| H["Backend HTTP 400<br/>Must be Low|Medium|High|Urgent"]
    
    G -->|Sí| I{¿XSS/SQL Injection?}
    
    I -->|Sí| J["Backend HTTP 400<br/>+ Log 'Potential Attack'<br/>HTML escape content"]
    
    I -->|No| K["✅ Validation passed<br/>Proceed to save"]
    
    style C fill:#ffcccc,stroke:#c62828,stroke-width:2px
    style E fill:#ffcccc,stroke:#c62828,stroke-width:2px
    style F fill:#ffcccc,stroke:#c62828,stroke-width:2px
    style H fill:#ffcccc,stroke:#c62828,stroke-width:2px
    style J fill:#ffcccc,stroke:#c62828,stroke-width:2px
    style K fill:#c8e6c9,stroke:#2e7d32,stroke-width:2px
```

---

## Flujo de Deduplicación de Notificaciones

```mermaid
graph LR
    subgraph "Event Window < 500ms"
        E1["Event 1<br/>@mention<br/>14:05:00.100Z"]
        E2["Event 2<br/>assign<br/>14:05:00.250Z"]
        E3["Event 3<br/>state change<br/>14:05:00.400Z"]
    end
    
    subgraph "Consolidation"
        D["Dedup Engine<br/>- Same user (Roberto=789)<br/>- Same hour bucket<br/>- Combine 3 events"]
    end
    
    subgraph "Email Generation"
        TEMPLATE["1 Email Template<br/>Subject: 'Updates on Ticket #456'<br/>Body:<br/>- @Sofia mentioned you<br/>- Assigned to you<br/>- State changed to Review"]
    end
    
    subgraph "Send"
        SEND["SendGrid<br/>1 email to roberto@..."]
    end
    
    E1 --> D
    E2 --> D
    E3 --> D
    D --> TEMPLATE
    TEMPLATE --> SEND
    
    style E1 fill:#e1f5ff,stroke:#01579b
    style E2 fill:#e1f5ff,stroke:#01579b
    style E3 fill:#e1f5ff,stroke:#01579b
    style D fill:#ffe0b2,stroke:#e65100,stroke-width:2px
    style TEMPLATE fill:#fff3e0,stroke:#e65100,stroke-width:2px
    style SEND fill:#c8e6c9,stroke:#2e7d32,stroke-width:2px
```

---

## Dependencias de Desarrollo (Timeline)

```mermaid
graph TD
    subgraph "Week 1"
        A["🔐 US-002: Auth + Roles<br/>(JWT, bcrypt, SSO fallback)<br/>Est: 8 sp"]
        B["🎫 US-001: CRUD Tickets<br/>+ State Machine<br/>Est: 13 sp"]
    end
    
    subgraph "Week 2"
        C["💬 US-003: Comments<br/>+ @mentions<br/>+ Email Service<br/>Est: 13 sp"]
        D["🚨 EC-001: Concurrency Tests<br/>(Last-Write-Wins)<br/>Est: 5 sp"]
        E["✅ EC-002: Security Tests<br/>(Input validation)<br/>Est: 5 sp"]
    end
    
    subgraph "Week 3"
        F["📊 Dashboard Metrics<br/>+ Cron Aggregation<br/>Est: 8 sp"]
        G["🔍 Filters + Search<br/>Est: 5 sp"]
        H["📝 Testing + QA<br/>80% coverage<br/>Est: 8 sp"]
        I["🚀 Deploy MVP<br/>Est: 3 sp"]
    end
    
    A --> B
    B --> C
    B --> D
    B --> E
    C --> F
    C --> G
    D --> H
    E --> H
    F --> I
    G --> I
    H --> I
    
    style A fill:#f3e5f5,stroke:#4a148c,stroke-width:2px
    style B fill:#fff3e0,stroke:#e65100,stroke-width:2px
    style C fill:#e8f5e9,stroke:#1b5e20,stroke-width:2px
    style D fill:#ffcdd2,stroke:#c62828,stroke-width:2px
    style E fill:#ffcdd2,stroke:#c62828,stroke-width:2px
    style F fill:#ffe0b2,stroke:#e65100,stroke-width:2px
    style G fill:#ffe0b2,stroke:#e65100,stroke-width:2px
    style H fill:#bbdefb,stroke:#1565c0,stroke-width:2px
    style I fill:#c8e6c9,stroke:#2e7d32,stroke-width:2px
```

---

## Tabla de Transiciones Permitidas

| De Estado | A Estado | Permitido | Rol | Condiciones |
|-----------|----------|-----------|-----|------------|
| Por Hacer | En Progreso | ✅ | Cualquiera | Ninguna |
| En Progreso | Por Hacer | ✅ | Cualquiera | Ninguna |
| En Progreso | Review | ✅ | Cualquiera | Descripción debe estar completa |
| Review | Listo | ✅ | Admin/Creator | Estado terminal |
| Review | Bloqueado | ✅ | Admin/Creator | Requiere comentario de bloqueo |
| Bloqueado | En Progreso | ✅ | Cualquiera | Se reinicia trabajo |
| Bloqueado | Listo | ❌ | Nadie | Debe pasar por En Progreso primero |
| Por Hacer | Review | ❌ | Nadie | Debe pasar por En Progreso primero |
| Por Hacer | Bloqueado | ❌ | Nadie | No tiene sentido |
| Listo | Cualquiera | ❌ | Nadie | Estado terminal, no hay transición |

---

## Performance Targets

```mermaid
graph LR
    A["API Response<br/>(p95)"] -->|Target| B["< 500ms"]
    C["Page Load"] -->|Target| D["< 2s"]
    E["Concurrent Users"] -->|MVP| F["10 usuarios simultáneos"]
    G["Test Coverage"] -->|Mínimo| H["80% (unit + integration)"]
    
    style A fill:#e1f5ff,stroke:#01579b,stroke-width:2px
    style B fill:#c8e6c9,stroke:#2e7d32,stroke-width:2px
    style C fill:#e1f5ff,stroke:#01579b,stroke-width:2px
    style D fill:#c8e6c9,stroke:#2e7d32,stroke-width:2px
    style E fill:#ffe0b2,stroke:#e65100,stroke-width:2px
    style F fill:#fff3e0,stroke:#e65100,stroke-width:2px
    style G fill:#bbdefb,stroke:#1565c0,stroke-width:2px
    style H fill:#e1f5ff,stroke:#01579b,stroke-width:2px
```

---

## User Stories Mapeadas a Contenedores

| User Story | Contenedores Involucrados | Criterios de Aceptación |
|---|---|---|
| **US-001:** Gestión de Tickets | Frontend, API, State Machine, PostgreSQL, Redis | CA-1.1 a CA-1.7 |
| **US-002:** Autenticación | Frontend, API, Auth Service, LDAP, PostgreSQL | CA-2.1 a CA-2.6 |
| **US-003:** Comentarios + Menciones | Frontend, API, Comment Service, Email Service, SendGrid | CA-3.1 a CA-3.8 |
| **EC-001:** Concurrencia | State Machine, PostgreSQL, Versioning Logic | Escenarios 1.1-1.3 |
| **EC-002:** Validación Entrada | Frontend, API, Validator, Logging | Escenarios 2.1-2.11 |

---

## Decisiones Arquitectónicas Clave (ADRs)

### ADR-001: Monolito en MVP
- **Problema:** Escalabilidad vs. complejidad de desarrollo
- **Decisión:** Backend monolítico (Express.js)
- **Ratificación:** Equipo pequeño (4 personas), 3 semanas, 10 usuarios
- **Futuro:** Extraer Notificaciones a microservicio en v1.1+

### ADR-002: Concurrencia - Optimista
- **Problema:** Race conditions en edición simultánea
- **Decisión:** Last-Write-Wins con versionado, HTTP 409 para conflictos
- **Trade-off:** Permite mejor performance que locks pessimistic
- **Exception:** Estados con validaciones pueden rechazar (400)

### ADR-003: Email Inmediato sin Digest
- **Problema:** Notificación oportuna vs. spam
- **Decisión:** Email inmediato, deduplicación en < 500ms
- **Futuro:** Digest diario en v1.2

### ADR-004: Borrado Lógico
- **Problema:** Auditoría y recuperación
- **Decisión:** Soft delete (archived=true), nunca borrado físico
- **Beneficio:** Historial completo para compliance

---

## Flujo Completo: Mover Ticket de "Por Hacer" a "Listo"

### Diagrama de Secuencia - Transiciones Estado + Validaciones

**Nota:** Según máquina de estados, la ruta válida es:
```
Por Hacer → En Progreso → Review → Listo
```

Este diagrama muestra el flujo completo de una transición de estado con todas las validaciones, persistencia y notificaciones.

```mermaid
sequenceDiagram
    actor User as 👤 Usuario<br/>(Sofia)
    participant FE as 🌐 Frontend<br/>React Kanban
    participant API as 🔌 API<br/>Express
    participant Auth as 🔐 Auth Middleware<br/>JWT Validation
    participant StateMach as 📊 State Machine<br/>Validator
    participant PermSvc as 🔑 Permission Service<br/>RBAC
    participant TicketSrv as 🎯 Ticket Service<br/>Business Logic
    participant Repo as 🗂️ Ticket Repository<br/>Prisma ORM
    participant DB as 🗄️ PostgreSQL<br/>Transactional
    participant NotifSvc as 📧 Notification<br/>Service
    participant Audit as 📝 Audit Log<br/>Service
    
    box rgba(100, 150, 255, 0.1)
    participant User
    participant FE
    end
    
    box rgba(255, 150, 100, 0.1)
    participant API
    participant Auth
    participant StateMach
    participant PermSvc
    participant TicketSrv
    end
    
    box rgba(200, 150, 255, 0.1)
    participant Repo
    participant DB
    end
    
    box rgba(100, 200, 100, 0.1)
    participant NotifSvc
    participant Audit
    end
    
    %% ===== PASO 1: Usuario interactúa con Kanban =====
    Note over User,FE: PASO 1: Interacción Frontend (Drag-Drop)
    User->>FE: Arrastra Ticket #102 de columna<br/>"Por Hacer" a "En Progreso"
    
    FE->>FE: 1️⃣ Validar localmente:<br/>- Ticket existe en DOM<br/>- Estado destino válido<br/>- Usuario tiene permisos (optimista)
    
    FE->>FE: 2️⃣ Actualizar UI instantáneamente<br/>(Optimistic Update:<br/>Ticket se mueve a columna)
    
    FE->>FE: 3️⃣ Mostrar "Guardando..." indicator
    
    %% ===== PASO 2: Frontend envía request a API =====
    Note over FE,API: PASO 2: Request HTTP al Backend
    FE->>API: PATCH /tickets/102<br/>{<br/>  state: "En Progreso",<br/>  version: 2,<br/>  last_modified: "2026-05-02T14:00:00Z"<br/>}<br/>Header: Authorization: Bearer eyJ...
    
    %% ===== PASO 3: API Middleware - Validación JWT =====
    Note over API,Auth: PASO 3: Middleware - Autenticación
    API->>Auth: 4️⃣ Validar JWT Token
    Auth->>Auth: Verificar firma (SECRET)<br/>Verificar expiración (24h)<br/>Decodificar payload
    Auth-->>API: ✅ Valid<br/>{user_id: 1, role: "normal", email: "sofia@..."}
    
    %% ===== PASO 4: API - Validación de Entrada =====
    Note over API,StateMach: PASO 4: Validación de Entrada
    API->>API: 5️⃣ Validar Schema (Joi/Zod):<br/>- state es string<br/>- version es number<br/>- last_modified es ISO8601
    
    API->>PermSvc: 6️⃣ ¿Usuario tiene permisos<br/>para editar ticket #102?
    PermSvc->>PermSvc: Verificar:<br/>- ¿Creador del ticket? Sí (sofia)<br/>- ¿Es admin? No<br/>- ¿Puede cambiar estado propios? Sí
    PermSvc-->>API: ✅ Permiso otorgado
    
    %% ===== PASO 5: API - Validación Máquina de Estados =====
    Note over StateMach: PASO 5: State Machine Validation
    API->>StateMach: 7️⃣ Validar transición:<br/>Estado actual: "Por Hacer"<br/>Estado destino: "En Progreso"
    
    StateMach->>StateMach: Buscar en tabla transiciones:<br/>Por Hacer ↔ En Progreso ✅<br/>Transición VÁLIDA
    
    StateMach-->>API: ✅ Transición permitida
    
    %% ===== PASO 6: API - Lógica de Negocio =====
    Note over TicketSrv,DB: PASO 6: Ticket Service & Repository
    API->>TicketSrv: 8️⃣ actualizarEstadoTicket(<br/>  id: 102,<br/>  nuevoEstado: "En Progreso",<br/>  version: 2<br/>)
    
    TicketSrv->>Repo: 9️⃣ Actualizar ticket<br/>(usando Prisma ORM)
    
    Repo->>DB: BEGIN TRANSACTION
    
    Repo->>DB: 🔟 SELECT ticket WHERE id=102<br/>FOR UPDATE (lock pessimista opcional)
    DB-->>Repo: {<br/>  id: 102,<br/>  state: "Por Hacer",<br/>  version: 2,<br/>  updated_at: "2026-05-01T11:20:00Z"<br/>}
    
    Note over Repo,DB: Verificar Optimistic Lock
    Repo->>DB: 1️⃣1️⃣ Verificar version incoming (2)<br/>vs version DB (2)<br/>✅ MATCH - Puede proceder
    
    Repo->>DB: 1️⃣2️⃣ UPDATE tickets SET<br/>  state = 'En Progreso',<br/>  version = version + 1,<br/>  updated_at = NOW(),<br/>  last_modified_by = 1<br/>WHERE id = 102<br/>AND version = 2
    DB-->>Repo: ✅ 1 row updated
    
    Repo->>DB: 1️⃣3️⃣ SELECT * FROM tickets<br/>WHERE id = 102
    DB-->>Repo: {<br/>  id: 102,<br/>  state: "En Progreso",<br/>  version: 3,<br/>  updated_at: "2026-05-02T14:05:00Z"<br/>}
    
    Repo->>DB: COMMIT TRANSACTION
    DB-->>Repo: ✅ Committed
    
    %% ===== PASO 7: Auditoría =====
    Note over TicketSrv,Audit: PASO 7: Audit Logging
    TicketSrv->>Audit: 1️⃣4️⃣ Log UPDATE_STATE<br/>{<br/>  user_id: 1,<br/>  ticket_id: 102,<br/>  old_state: "Por Hacer",<br/>  new_state: "En Progreso",<br/>  version: 3,<br/>  timestamp: "2026-05-02T14:05:00Z"<br/>}
    Audit->>DB: INSERT INTO audit_logs (...)
    DB-->>Audit: ✅ Logged
    
    %% ===== PASO 8: Notificaciones =====
    Note over TicketSrv,NotifSvc: PASO 8: Notificaciones (Async)
    TicketSrv->>NotifSvc: 1️⃣5️⃣ emitEvent('state_changed')<br/>{<br/>  ticket_id: 102,<br/>  old_state: "Por Hacer",<br/>  new_state: "En Progreso",<br/>  changed_by: 1<br/>}
    
    par Notificación Asincrónica
        NotifSvc->>NotifSvc: Check: ¿Asignado a otro usuario?<br/>assigned_to = 2 (Roberto)<br/>changed_by = 1 (Sofia)<br/>→ Roberto debe recibir notif
        
        NotifSvc->>NotifSvc: Consolidar en ventana < 500ms<br/>Si hay @mention + assign + state<br/>→ 1 email consolidado
        
        NotifSvc->>DB: POST email queue (async)
    end
    
    %% ===== PASO 9: Response del API =====
    Note over API,FE: PASO 9: Response HTTP del API
    TicketSrv-->>API: {<br/>  id: 102,<br/>  state: "En Progreso",<br/>  version: 3,<br/>  updated_at: "2026-05-02T14:05:00Z"<br/>}
    
    API-->>FE: 200 OK<br/>{<br/>  success: true,<br/>  ticket: {...},<br/>  message: "Ticket actualizado"<br/>}
    
    %% ===== PASO 10: Frontend actualiza UI =====
    Note over FE: PASO 10: Frontend Update
    FE->>FE: 1️⃣6️⃣ Actualizar ticket en estado<br/>local (Zustand store):<br/>- state = "En Progreso"<br/>- version = 3<br/>- updated_at = nuevo timestamp
    
    FE->>FE: 1️⃣7️⃣ Remover "Guardando..."<br/>Mostrar checkmark ✓
    
    FE->>FE: 1️⃣8️⃣ Re-renderizar Kanban:<br/>Ticket visualmente en columna<br/>"En Progreso"
    
    FE-->>User: ✅ Ticket movido exitosamente
    
    %% ===== Flujo alternativo: Error =====
    alt ❌ Conflicto de Versión (Race Condition)
        Note over Repo,DB: Si version NO coincide (optimistic lock failed)
        DB-->>Repo: Error: Version mismatch
        Repo-->>API: HTTP 409 Conflict
        API-->>FE: 409 Conflict<br/>{error: "Versión anticuada,<br/>por favor recarga"}
        FE->>FE: Deshacer optimistic update
        FE->>FE: GET /tickets/102 (refresh)
        FE-->>User: ⚠️ Conflicto detectado.<br/>Recarga para ver cambios
    end
    
    alt ❌ Transición Inválida
        Note over StateMach: Por Hacer → Bloqueado<br/>(NO permitido)
        StateMach-->>API: ❌ Invalid transition
        API-->>FE: 400 Bad Request<br/>{error: "Transición no permitida"}
        FE->>FE: Deshacer optimistic update
        FE-->>User: ❌ No puedes mover<br/>a ese estado directamente
    end
```

---

### Resumen: 18 Pasos Detallados

| Paso | Componente | Acción | Resultado |
|---|---|---|---|
| 1️⃣ | Frontend | Usuario arrastra ticket en Kanban | UI validada localmente |
| 2️⃣ | Frontend | Optimistic update (UI instant) | Ticket visualmente movido |
| 3️⃣ | Frontend | Enviar PATCH /tickets/102 | Request con JWT, version, timestamp |
| 4️⃣ | Auth Middleware | Validar JWT token | ✅ Usuario identificado (sofia) |
| 5️⃣ | API | Validar schema entrada | ✅ Parámetros válidos |
| 6️⃣ | Permission Service | Verificar permisos RBAC | ✅ Sofia puede editar propio ticket |
| 7️⃣ | State Machine | Validar transición permitida | ✅ Por Hacer → En Progreso OK |
| 8️⃣ | Ticket Service | Preparar cambios | Call to Repository |
| 9️⃣ | Ticket Repository | BEGIN TRANSACTION | Lock pessimista opcional |
| 🔟 | Database | SELECT FOR UPDATE | Bloquear fila para consistencia |
| 1️⃣1️⃣ | Repository | Verificar optimistic lock (version) | ✅ Versión coincide |
| 1️⃣2️⃣ | Database | UPDATE con WHERE version | ✅ Actualización exitosa |
| 1️⃣3️⃣ | Database | SELECT ticket actualizado | Confirmar cambios |
| 1️⃣4️⃣ | Audit Logger | INSERT en audit_logs | Registro de acción |
| 1️⃣5️⃣ | Notification Service | emitEvent (async) | Email enqueue a Roberto |
| 1️⃣6️⃣ | Frontend | Actualizar Zustand store | Estado local sincronizado |
| 1️⃣7️⃣ | Frontend | UI feedback (✓ check) | "Guardando..." desaparece |
| 1️⃣8️⃣ | Frontend | Re-render Kanban | Ticket en nueva columna |

---

### Casos de Error - Manejo de Excepciones

#### Caso 1: Versión Anticuada (HTTP 409)
```mermaid
graph LR
    A["Roberto edita prioridad<br/>version=2 en 14:00:08Z"] -->|Envía| B["PATCH /tickets/102<br/>version=2"]
    C["Sofia edita estado<br/>version=2 en 14:00:05Z"] -->|Envía primero| D["PATCH /tickets/102<br/>version=2"]
    D -->|Database UPDATE| E["version=3 ✅"]
    B -->|Llega después| F["WHERE version=2<br/>Falla: actual=3"]
    F -->|Retorna| G["HTTP 409 Conflict<br/>Version mismatch"]
    G -->|Frontend| H["Deshacer optimistic<br/>reload ticket"]
    
    style E fill:#c8e6c9,stroke:#2e7d32,stroke-width:2px
    style G fill:#ffcdd2,stroke:#c62828,stroke-width:2px
```

#### Caso 2: Transición Inválida (HTTP 400)
```mermaid
graph LR
    A["Usuario intenta:<br/>Review → Listo SIN pasar<br/>por Bloqueado"] -->|Valida| B["State Machine"]
    B -->|Comprueba| C["Review → Listo?"]
    C -->|Sí, permitido| D["✅ Transición OK"]
    
    A2["Usuario intenta:<br/>Bloqueado → Listo<br/>DIRECTAMENTE"] -->|Valida| B2["State Machine"]
    B2 -->|Comprueba| C2["Bloqueado → Listo?"]
    C2 -->|No, NO permitido| D2["❌ HTTP 400<br/>Must go via En Progreso"]
    
    style D fill:#c8e6c9,stroke:#2e7d32,stroke-width:2px
    style D2 fill:#ffcdd2,stroke:#c62828,stroke-width:2px
```

---

### Performance & Guarantees

| Métrica | Target | Implementación |
|---|---|---|
| **Latencia API** | < 500ms p95 | Connection pooling PostgreSQL, índices en state/updated_at |
| **Transacción DB** | Atomicidad ACID | BEGIN/COMMIT, FK constraints |
| **Optimistic Lock** | Sin bloqueos | Version field + timestamp check |
| **Auditoría** | 100% cobertura | Trigger automático en UPDATE |
| **Notificaciones** | Async/no-blocking | Event emitter, queue manager |
| **Consistencia** | Strong | Transacciones seriales en DB |

---

## Conclusión

Este documento Mermaid.js define la arquitectura de **Mini Jira** integrando:

✅ **4 niveles C4:** System Context → Containers → Components → Classes  
✅ **Flujos críticos:** Autenticación, CRUD, Concurrencia, Notificaciones  
✅ **Edge Cases:** Deduplicación, Validación, Ataques  
✅ **Máquina de Estados:** Transiciones permitidas/rechazadas  
✅ **Dependencias:** Timeline Week 1-3  
✅ **ADRs:** Decisiones arquitectónicas documentadas  

**Status:** ✅ READY FOR IMPLEMENTATION

