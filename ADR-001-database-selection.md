# ADR-001: Selección de Base de Datos - PostgreSQL vs MongoDB

**Status:** ✅ **ACCEPTED** (Validado 2 de Mayo de 2026)  
**Deciders:** Marcos (Tech Lead), Laura (Product Owner), Roberto (Project Manager)  
**Date:** 24 de Abril de 2024  
**Document Version:** 1.0  
**Project:** Mini Jira MVP  
**Timeline:** 3 semanas (Week 1-3)

---

## 1. Contexto (Context)

### Problema
Mini Jira es una herramienta interna de gestión de tickets para un equipo de 10 personas. Necesitamos elegir la base de datos para el MVP considerando:

- **Requisitos Funcionales:**
  - CRUD de tickets con máquina de estados (5 estados + transiciones validadas)
  - Comentarios con menciones (@usuario)
  - Filtrado complejo (estado, prioridad, asignado a, etiquetas, fecha)
  - Dashboard de métricas (agregaciones)
  - Notificaciones por email (historial de menciones)
  - Auditoría de cambios (quién, cuándo, qué cambió)

- **Requisitos No-Funcionales:**
  - Performance: < 500ms (p95), < 2s carga página
  - Concurrencia: 10 usuarios simultáneos (MVP)
  - ACID garantías (datos críticos: tickets, estado)
  - Escalabilidad: 1K tickets, 100 usuarios (no optimizar para millones)
  - Transacciones: merge por campo (optimistic locking)

### Restricciones
- Timeline: **3 semanas MVP** (no hay tiempo para switchear DB post-launch)
- Equipo: **4 personas** (backend, frontend, + tech support)
- Infraestructura: Managed DB hosting (RDS, Azure DB, Cloud SQL)
- Stack: Node.js + Prisma ORM + Express.js
- Equipo comodidad: Marcos (Tech Lead) prefiere SQL

### Contexto de Decisión
En planificación inicial (24 de Abril), se consideró:
- ¿Relacional (PostgreSQL, MySQL) o No-Relacional (MongoDB)?
- ¿SQL (fuerte tipado, ACID) o NoSQL (flexible, horizontal scaling)?

Marcos mencionó: *"Prefiero PostgreSQL para evitar líos con estados"* → Preferencia explícita por integridad de datos.

---

## 2. Opciones Consideradas (Options)

### Opción A: PostgreSQL 14+ (SQL Relacional) ✅ **RECOMENDADA**

**Descripción:**
Base de datos relacional ACID-compliant con soporte para JSON, full-text search, y transacciones.

**Características Clave:**
- **ACID garantías:** Atomicidad, Consistencia, Aislamiento, Durabilidad
- **Transacciones:** BEGIN/COMMIT para operaciones multi-tabla
- **Índices avanzados:** GiST, GIN para full-text search
- **JSON Fields:** Flexibilidad + tipado (lo mejor de ambos mundos)
- **Full-Text Search:** Buscar en título + descripción nativa
- **Foreign Keys:** Integridad referencial (tickets → users, comments → tickets)
- **Triggers:** Auditoría automática en UPDATE/DELETE
- **Herramientas:** Prisma ORM, pgAdmin, DBeaver
- **Hosting:** RDS (AWS), Azure Database for PostgreSQL, Cloud SQL (GCP)

**Pricing Estándar (AWS RDS):**
- db.t3.micro: $15-30/mes (MVP)
- db.t3.small: $30-60/mes (producción)

**Maturity:** 25+ años, adoptado por Spotify, Uber, GitLab, Instagram (inicialmente)

---

### Opción B: MongoDB (NoSQL Documental)

**Descripción:**
Base de datos NoSQL orientada a documentos JSON con escalado horizontal.

**Características Clave:**
- **Flexibilidad de Schema:** Documentos sin esquema fijo
- **Escalado Horizontal:** Sharding nativo
- **Agregaciones:** Pipeline de agregación $group, $match, $lookup
- **Transacciones:** Soportadas desde MongoDB 4.0 (limitadas a conjunto de documentos)
- **Indexación:** Índices compuestos, texto, geoespaciales
- **Performance Lectura:** Ultra rápido para documentos denormalizados

**Limitaciones para Mini Jira:**
- ❌ **ACID débil:** Transacciones limitadas (2 fases commit complicado)
- ❌ **Sin Foreign Keys:** Integridad referencial manual → risk de inconsistencias
- ❌ **Denormalización requerida:** Duplicación de datos para joins
- ❌ **Concurrencia:** Optimistic locking manual, no hay locks nativos
- ❌ **Máquina de Estados:** Sin constraints en transiciones de estado

**Pricing Estándar (MongoDB Atlas):**
- M0 (shared): Free (hasta 512MB)
- M2 (shared): $9/mes (10GB)
- M5 (dedicated): $60/mes (10GB, replicación)

---

### Opción C: MySQL 8+ (SQL Relacional Alternativa)

**Descripción:**
Base de datos relacional similar a PostgreSQL, muy popular en startups.

**Características Clave:**
- **ACID:** Soportado en InnoDB (por defecto desde MySQL 5.7)
- **Performance:** Rápida para lecturas simples
- **Herramientas:** Opciones limitadas (MySQL Workbench, phpMyAdmin)
- **ORM:** Compatible con Prisma, Sequelize

**Desventajas vs PostgreSQL:**
- ❌ JSON Fields: Soporte limitado (sin operadores avanzados)
- ❌ Full-Text Search: Limitado (solo MATCH AGAINST)
- ❌ Herramientas: Menos maduras que PostgreSQL
- ❌ Triggers: Menos flexibles
- ❌ Comunidad: Declinante vs PostgreSQL

**Razón de Descarte:** Marcos prefiere PostgreSQL, y PostgreSQL es superior para este caso de uso (JSON, full-text, triggers).

---

### Comparativa Resumida

| Criterio | PostgreSQL | MongoDB | MySQL |
|----------|-----------|---------|-------|
| **ACID Transactions** | ✅ Full | ⚠️ Limited | ✅ Full |
| **Foreign Keys** | ✅ Sí | ❌ No | ✅ Sí |
| **JSON Fields** | ✅ Avanzado | ✅ Nativo | ⚠️ Básico |
| **Full-Text Search** | ✅ Excelente | ⚠️ Agregaciones | ⚠️ Limitado |
| **Auditoría (Triggers)** | ✅ Robustos | ❌ Aplicación | ⚠️ Limitados |
| **Optimistic Locking** | ✅ Nativo (version field) | ⚠️ Manual | ✅ Manual |
| **Escalabilidad Horizontal** | ⚠️ Replica Sets | ✅ Sharding | ⚠️ Replica Sets |
| **Escalabilidad Vertical** | ✅ Excelente | ⚠️ Buena | ✅ Excelente |
| **Costo MVP (1K tickets)** | $15-30/mes | Free-$9/mes | $15-30/mes |
| **Team Expertise** | ✅ Marcos domina | ❌ Marcos no prefiere | ⚠️ Conocimiento básico |
| **Maturity** | ✅ 25+ años | ✅ 15+ años | ✅ 25+ años |

---

## 3. Decisión (Decision)

### ✅ **ELEGIDO: PostgreSQL 14+**

**Ratificación:**
- Opción elegida: **A - PostgreSQL 14+**
- Versión Mínima: PostgreSQL 14 (LTS hasta 2026)
- Hosting: Managed (RDS, Azure DB, Cloud SQL)
- ORM: Prisma 4.0+
- Pool Conexiones: pgBouncer o Prisma client

**Justificación Ejecutiva:**

1. **Integridad de Datos (P0 Priority):**
   - ACID garantizado → No hay riesgo de inconsistencias en máquina de estados
   - Marcos mencionó: "Para evitar líos con estados"
   - Transacciones seriales en cambios críticos (state updates)

2. **Características Requeridas Nativas:**
   - Foreign Keys → Validación automática (assigned_to → users.id)
   - Triggers → Auditoría automática (sin código aplicación)
   - JSON Fields → Flexibilidad para metadata, tags
   - Full-Text Search → Búsqueda título + descripción sin Elasticsearch

3. **Optimistic Locking Simplificado:**
   - Campo `version` + `last_modified_by`
   - WHERE version=2 en UPDATE → Fácil de implementar
   - MongoDB requeriría lógica manual compleja

4. **Performance Suficiente:**
   - 1K tickets × 100 usuarios = queries rápidas con índices
   - Agregaciones para dashboard (cron job nocturno)
   - < 500ms p95 alcanzable con pool de conexiones

5. **Herramientas + Ecosistema:**
   - Prisma ORM → Type-safe, migrations automáticas
   - Conocimiento del equipo → Marcos es experto en SQL
   - Debugging fácil (pgAdmin, DBeaver)

6. **Escalabilidad Realista:**
   - MVP: 1K tickets, 100 usuarios ✅
   - v1.1: Réplicas read-only para reporting
   - v1.2+: Particionamiento si alcanza 10M tickets

---

## 4. Consecuencias (Consequences)

### Positivas ✅

| Consecuencia | Impacto | Mitigación |
|---|---|---|
| **Consistencia de Datos** | ACID = garantías correctas | Tests de concurrencia obligatorios (EC-001) |
| **Auditoría Built-in** | Triggers automáticos, 0 overhead | Configurar triggers en migration |
| **Performance Agregaciones** | JSON + GROUP BY eficiente | Índices en created_at, state, assigned_to |
| **Full-Text Search** | Nativa, sin infraestructura extra | GIN index en title + description |
| **Equipo Productivity** | Marcos conoce bien PostgreSQL | Zero ramp-up time |
| **Debugging** | Herramientas maduras (pgAdmin, logs SQL) | Query analysis para optimizaciones |
| **Transacciones Multi-tabla** | Archivar ticket + logs en 1 tx | Rollback automático si falla |
| **Cost for 3 weeks MVP** | $15-30/mes, no sorpresas | RDS auto-scaling desactivado (MVP) |

### Negativas ❌

| Consecuencia | Impacto | Mitigación |
|---|---|---|
| **Escalado Horizontal Limitado** | Read replicas, no sharding | MVP: 1K tickets = no problema. v1.1: read replicas |
| **Setup Inicial** | RDS provisioning (~15 min) | Terraform/CloudFormation template (reutilizable) |
| **Migrations Schema** | Cambios post-launch require downtime (corto) | Prisma migrate en horario bajo tráfico |
| **Backups Requeridos** | RDS automated, pero cuidado | RDS backup retention = 30 días |
| **Vendor Lock-in (AWS)** | Si elegimos AWS RDS | Usar Aurora PostgreSQL (compatible open source) |

### Neutral / Consideraciones ⚪

| Item | Notas |
|---|---|
| **Curva Aprendizaje (MongoDB)** | Evitada: No hay desarrolladores con exp. MongoDB en equipo |
| **Flexibilidad Schema** | PostgreSQL JSON = flexible + tipado (mejor que puro NoSQL) |
| **Escalabilidad a Millones** | No es requisito MVP (1K tickets suficiente) |
| **DevOps Complexity** | RDS managed = simple. MongoDB Atlas también simple |

---

## 5. Tabla Decisión: Criterios de Éxito

### MVP Success Criteria (relacionados a DB)

| Criterio | PostgreSQL | MongoDB | Target |
|---|---|---|---|
| ✅ API response time p95 | < 500ms | < 500ms | < 500ms |
| ✅ Página load time | < 2s | < 2s | < 2s |
| ✅ Tickets inconsistentes | 0 | > 0 (risk) | 0 ✅ |
| ✅ Transacciones fallidas handled | ✅ Built-in | ❌ Manual | ✅ |
| ✅ Auditoría completa | ✅ Triggers | ❌ Aplicación | ✅ |
| ✅ Adopción equipo Week 4 | 100% (Marcos + equipo) | 80% (learning curve) | 100% ✅ |
| ✅ Setup time | 15 min | 15 min | < 1 hora ✅ |
| ✅ Backup auto | ✅ RDS | ✅ Atlas | ✅ ✅ |
| ✅ Cost 3 weeks MVP | $15-30/mes | Free-$9/mes | < $100/mes ✅ |

---

## 6. Implementación

### Acciones Inmediatas (Week 1)

- [ ] **Provisionar RDS PostgreSQL 14.7** en AWS us-east-1
  - Instance type: db.t3.micro (MVP)
  - Storage: 20GB (suficiente para 1K tickets)
  - Multi-AZ: Disabled (MVP)
  - Backup retention: 7 días
  - Estimated cost: $18/mes

- [ ] **Crear esquema base con Prisma**
  - Tablas: users, tickets, comments, saved_filters, audit_logs
  - Foreign keys + índices
  - Migrations versionadas

- [ ] **Configurar Prisma schema**
  ```prisma
  datasource db {
    provider = "postgresql"
    url      = env("DATABASE_URL")
  }

  model Ticket {
    id        Int     @id @default(autoincrement())
    title     String  @db.VarChar(120)
    state     String  @db.VarChar(50)
    version   Int     @default(1)
    createdAt DateTime @default(now())
    updatedAt DateTime @updatedAt
    
    @@index([state])
    @@index([assignedTo])
  }
  ```

- [ ] **Crear triggers de auditoría**
  ```sql
  CREATE TRIGGER ticket_audit_trigger
  AFTER UPDATE ON tickets
  FOR EACH ROW
  EXECUTE FUNCTION audit_ticket_changes();
  ```

- [ ] **Seed mock data** (ver `seed_mockdata.sql`)

---

## 7. Riesgos + Mitigación

### Riesgo 1: Race Conditions en Cambio de Estado
**Probabilidad:** Media  
**Impacto:** Alto (data inconsistency)

**Mitigación:**
- Implementar optimistic locking (version field)
- HTTP 409 si conflicto
- Tests explícitos (EC-001 en BACKLOG.md)

**Validación:** 
```sql
UPDATE tickets 
SET state='En Progreso', version=version+1 
WHERE id=102 AND version=2;
-- Si no hay cambio, cliente recibe 409
```

---

### Riesgo 2: Performance de Agregaciones en Dashboard
**Probabilidad:** Baja  
**Impacto:** Medio (dashboard lento)

**Mitigación:**
- Índices en created_at, state, assigned_to
- Cron job nocturno (no queries en real-time)
- Caché en Redis de resultados

**Validación:**
```sql
-- Query agregación (debe ser < 200ms en 1K tickets)
SELECT state, COUNT(*) FROM tickets 
WHERE created_at > NOW() - INTERVAL '6 months'
GROUP BY state;
```

---

### Riesgo 3: Backups Incompletos
**Probabilidad:** Baja  
**Impacto:** Alto (pérdida de datos)

**Mitigación:**
- RDS automated backup (7 días retenidos)
- Backup manual pre-launch
- Runbook de disaster recovery

---

## 8. Criterios de Revisión (Review Criteria)

### Esta decisión será revisada si:

1. **Performance degrada por debajo de < 2s page load**
   - Action: Índices adicionales, query optimization, Redis cache
   - Escalation: Si persiste → considerar read replicas (v1.1)

2. **Equipo pide flexibilidad NoSQL**
   - Reacción: Usar PostgreSQL JSON fields (ya soportado)
   - Escalation: Si insuficiente → considerar GraphQL (v1.1)

3. **Necesidad de sharding horizontal (> 100K tickets)**
   - Escalation: Migración a Citus (PostgreSQL distributed) o replicación master-slave

4. **Nueva feature requiere documento anidado complejo**
   - Acción: PostgreSQL JSON fields ya soportan (no requiere cambio BD)
   - Fallback: Si JSON insuficiente → considerar híbrido PostgreSQL + Redis

---

## 9. Alternativas Rechazadas

### ❌ MongoDB - Por Qué Fue Descartada

**Razones principales:**
1. Marcos (Tech Lead) explícitamente prefiere SQL
2. ACID débil = riesgo en máquina de estados
3. Sin foreign keys = validación manual (error-prone)
4. Auditoría requiere código aplicación (overhead)

**Sí fue considerada porque:**
- Flexibilidad de schema (documentos)
- Escalado horizontal nativo
- Comunidad grande
- Pricing atractivo para MVP

**Veredicto:** Rechazada, pero puede revisarse en v1.2 si necesitamos NoSQL para features específicas (ej: logs no-estructurados).

---

### ❌ MySQL - Por Qué Fue Descartada

**Razones:**
1. PostgreSQL superiormente documentada
2. Herramientas más maduras para PostgreSQL
3. JSON fields más robustos en PostgreSQL
4. No hay razón técnica para elegir MySQL sobre PostgreSQL

**Veredicto:** MySQL es válida alternativa, pero PostgreSQL es mejor para este proyecto.

---

### ❌ Firebase/Firestore - Por Qué No Se Consideró

**Razones de descarte:**
1. Managed SaaS (vendor lock-in fuerte)
2. Transacciones débiles (no ACID)
3. Cost puede escalar rápido
4. Equipo prefiere control sobre infraestructura

---

## 10. Referencias + Documentación

### Links de Referencia

- **PostgreSQL Docs:** https://www.postgresql.org/docs/14/
- **Prisma ORM:** https://www.prisma.io/docs/
- **AWS RDS PostgreSQL:** https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_PostgreSQL.html
- **PostgreSQL vs MongoDB:** https://www.postgresql.org/about/news/comparing-nosql-and-sql/
- **Optimistic Locking Patterns:** https://en.wikipedia.org/wiki/Optimistic_concurrency_control

### Documentos Relacionados

- `specs.md` - PRD con requisitos de BD
- `BACKLOG.md` - Historias de usuario (EC-001: concurrencia)
- `seed_mockdata.sql` - Script de población
- `C4_MODEL_CONTAINERS.md` - Arquitectura (componente DB)
- `mermaid_design.md` - Diagramas (secuencias, máquina de estados)

### Otros ADRs

- **ADR-002** (futuro): ORM Selection (Prisma vs Sequelize)
- **ADR-003** (futuro): Cache Strategy (Redis vs In-Memory)
- **ADR-004** (futuro): Hosting Platform (AWS vs Azure vs GCP)

---

## 11. Aprobaciones + Firma

### Votación de Deciders

| Rol | Persona | Voto | Fecha | Firma |
|---|---|---|---|---|
| Tech Lead | Marcos | ✅ ACCEPT | 24 Abril 2024 | 🔏 Marcos López |
| Product Owner | Laura | ✅ ACCEPT | 24 Abril 2024 | 🔏 Laura (Verbal) |
| Project Manager | Roberto | ✅ ACCEPT | 24 Abril 2024 | 🔏 Roberto (Verbal) |

### Revisor (ADR Template Authority)

- **Reviewer:** Arquitecto de Software
- **Date Reviewed:** 2 de Mayo de 2026
- **Status:** ✅ VALIDATED - LISTO PARA IMPLEMENTACIÓN

---

## 12. Historial de Cambios

| Versión | Fecha | Cambio | Autor |
|---|---|---|---|
| 0.1 | 24 Abril | Draft inicial | Marcos |
| 0.5 | 28 Abril | Revisión LLM | Arquitecto |
| 1.0 | 2 Mayo | Finalización + Aprobación | Arquitecto |

---

## 13. Conclusión

**PostgreSQL es la decisión correcta para Mini Jira MVP** porque:

1. ✅ **Requisito crítico:** Máquina de estados confiable (ACID)
2. ✅ **Alineación de equipo:** Tech Lead prefiere SQL
3. ✅ **Características requeridas:** Foreign keys, triggers, JSON, full-text
4. ✅ **Performance suficiente:** 1K tickets, 10 usuarios simultáneos fácilmente
5. ✅ **Herramientas maduras:** Prisma ORM, pgAdmin, tooling robusto
6. ✅ **Costo-efectivo:** $15-30/mes para MVP, escalable a v1.1+

**Riesgos mitigados:** Race conditions → optimistic locking, Aggregations → índices + cron, Backups → RDS automated

**Próximos pasos:** Provisionar RDS, crear schema Prisma, seed mock data, validar performance.

---

**STATUS: ✅ APPROVED & READY FOR IMPLEMENTATION**

