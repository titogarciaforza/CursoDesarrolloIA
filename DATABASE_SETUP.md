# Mini Jira - Guía de Configuración de Base de Datos

**Versión:** 1.0  
**Fecha:** 2 de Mayo de 2026  
**Sistema:** PostgreSQL 14+  

---

## 📋 Contenido

1. [Prerequisitos](#prerequisitos)
2. [Instalación & Setup](#instalación--setup)
3. [Scripts DDL + Seed](#scripts-ddl--seed)
4. [Credenciales de Prueba](#credenciales-de-prueba)
5. [Verificación](#verificación)
6. [Troubleshooting](#troubleshooting)

---

## Prerequisitos

### Requerimientos

- **PostgreSQL 14+** instalado y corriendo
- **Cliente psql** (incluido en PostgreSQL)
- **Acceso como superuser** (postgres) o usuario con permisos CREATE

### Instalación PostgreSQL

#### macOS
```bash
brew install postgresql@14
brew services start postgresql@14
```

#### Ubuntu/Debian
```bash
sudo apt-get install postgresql postgresql-contrib
sudo systemctl start postgresql
```

#### Windows
- Descargar desde https://www.postgresql.org/download/windows/
- Ejecutar installer (por defecto escucha en localhost:5432)
- User: `postgres`, Password: `postgres` (por defecto)

---

## Instalación & Setup

### 1. Conectar a PostgreSQL

```bash
# Conectar como superuser
psql -U postgres

# Si pedirá password, ingresa la contraseña de postgres
```

### 2. Crear Base de Datos

```sql
-- Ejecutar en psql
CREATE DATABASE minijira_db 
  OWNER postgres 
  ENCODING 'UTF8' 
  LC_COLLATE 'C' 
  LC_CTYPE 'C';

-- Verificar que se creó
\l
-- Debería ver: minijira_db | postgres | UTF8 | ...
```

### 3. Conectar a la BD

```bash
psql -U postgres -d minijira_db
```

O directamente con URI:
```bash
psql postgresql://postgres:postgres@localhost:5432/minijira_db
```

---

## Scripts DDL + Seed

### Opción A: Ejecutar desde Línea de Comandos

```bash
# 1. Crear esquema
psql -U postgres -d minijira_db -f init_db.sql

# 2. Poblar con mock data
psql -U postgres -d minijira_db -f seed_mockdata.sql
```

### Opción B: Ejecutar desde PgAdmin GUI

1. Conectar a `minijira_db` en PgAdmin
2. Tools → Query Tool
3. Copiar contenido de `init_db.sql`
4. Ejecutar (F5 o botón Play ▶️)
5. Esperar confirmación: *"Mini Jira Database Schema initialized successfully!"*
6. Repetir pasos 2-4 con `seed_mockdata.sql`

### Opción C: Ejecutar con Docker Compose

Si tienes Docker:

```yaml
# docker-compose.yml
version: '3.8'
services:
  postgres:
    image: postgres:14
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: minijira_db
    ports:
      - "5432:5432"
    volumes:
      - ./init_db.sql:/docker-entrypoint-initdb.d/01-init.sql
      - ./seed_mockdata.sql:/docker-entrypoint-initdb.d/02-seed.sql
```

Luego:
```bash
docker-compose up -d
```

---

## Credenciales de Prueba

### Usuarios Creados

| Email | Nombre | Rol | Contraseña |
|---|---|---|---|
| sofia@minijira.dev | Sofía García | normal | Dev@123 |
| roberto@minijira.dev | Roberto Martínez | normal | Dev@123 |
| marcos@minijira.dev | Marcos López | admin | Admin@123 |

**Nota:** Las contraseñas están hasheadas con bcrypt. Para testing, usar estas contraseñas en el login frontend.

---

## Verificación

### Ejecutar en psql

```bash
psql -U postgres -d minijira_db

# Verificar usuarios
SELECT id, email, name, role FROM users ORDER BY id;

# Verificar tickets
SELECT id, title, state, priority, assigned_to FROM tickets ORDER BY id;

# Contar datos
SELECT 
  (SELECT COUNT(*) FROM users) as usuarios,
  (SELECT COUNT(*) FROM tickets) as tickets,
  (SELECT COUNT(*) FROM comments) as comentarios,
  (SELECT COUNT(*) FROM audit_logs) as logs;

# Resumen por estado
SELECT state, COUNT(*) as total FROM tickets GROUP BY state ORDER BY state;
```

### Resultado Esperado

```
 usuarios | tickets | comentarios | logs
----------+---------+-------------+------
        3 |       5 |           4 |    5
```

### Listar Tickets Activos

```sql
-- Ver todos los tickets activos
SELECT * FROM active_tickets;

-- Ver tickets por usuario asignado
SELECT * FROM active_tickets WHERE assigned_to = 1;  -- Sofia

-- Ver tickets en progreso
SELECT * FROM active_tickets WHERE state = 'En Progreso';

-- Tickets creados por Marcos (Admin)
SELECT * FROM active_tickets WHERE creator = 3;
```

---

## Troubleshooting

### Error: "psql: command not found"

**Solución:**
- macOS: `brew install postgresql@14`
- Linux: `sudo apt-get install postgresql-client`
- Windows: Agregar PostgreSQL a PATH

### Error: "FATAL: Ident authentication failed"

**Solución:** Cambiar método de autenticación en `postgresql.conf`:
```bash
# Editar postgresql.conf
sudo nano /etc/postgresql/14/main/postgresql.conf

# Cambiar:
# host    all    all    127.0.0.1/32    ident
# a:
# host    all    all    127.0.0.1/32    md5
```

Luego:
```bash
sudo systemctl restart postgresql
```

### Error: "role 'postgres' does not exist"

**Solución:** Crear rol:
```bash
sudo -u postgres psql -c "CREATE ROLE postgres WITH SUPERUSER LOGIN;"
```

### Error: "database 'minijira_db' does not exist"

**Solución:** Crear BD:
```bash
psql -U postgres -c "CREATE DATABASE minijira_db;"
```

### Error en Triggers: "function ... does not exist"

**Solución:** Ejecutar `init_db.sql` primero (schema debe existir antes de seed)

```bash
psql -U postgres -d minijira_db -f init_db.sql  # Primero
psql -U postgres -d minijira_db -f seed_mockdata.sql  # Después
```

### Limpiar BD Completamente

```bash
psql -U postgres -c "DROP DATABASE minijira_db;"
psql -U postgres -c "CREATE DATABASE minijira_db;"
psql -U postgres -d minijira_db -f init_db.sql
psql -U postgres -d minijira_db -f seed_mockdata.sql
```

---

## Datos Creados

### Usuarios (3)
- **Sofia García** (ID: 1) - Normal user
  - Asignada a: T-101 (Dashboard), T-103 (Filters), T-105 (API Docs)
  
- **Roberto Martínez** (ID: 2) - Normal user
  - Asignado a: T-102 (Bug validación)
  - Creó: T-103 (Filters)

- **Marcos López** (ID: 3) - Admin
  - Asignado a: T-104 (LDAP SSO)
  - Creó: T-101, T-104

### Tickets (5)

| ID | Título | Estado | Prioridad | Asignado | Creador |
|---|---|---|---|---|---|
| 101 | Implementar Dashboard Métricas | **Por Hacer** | High | Sofia | Marcos |
| 102 | [BUG] Validación Mención falla | **En Progreso** | Urgent | Roberto | Sofia |
| 103 | Filtros Personalizados Guardados | **Review** | Medium | Sofia | Roberto |
| 104 | Integración LDAP SSO | **Bloqueado** | High | Marcos | Marcos |
| 105 | Documentación API OpenAPI | **Listo** ✅ | Medium | Sofia | Marcos |

### Comentarios (4)
- #102: Roberto menciona a @Sofia
- #102: Sofia responde a @Roberto
- #103: Sofia menciona a @Roberto y @Marcos
- #104: Marcos comenta sobre LDAP

### Filtros Guardados (2)
- Sofia: "Mis Reviews" (filtro: state=Review, priority=High|Urgent)
- Roberto: "Bugs Críticos" (filtro: state=Por Hacer|En Progreso, tags=Bug, priority=Urgent)

### Logs de Auditoría (5)
- CREATE ticket T-101
- UPDATE_STATE ticket T-102
- ARCHIVE ticket (ejemplo)
- LOGIN user Sofia
- DEACTIVATE_USER (ejemplo)

---

## Próximos Pasos

### 1. Verificar Conexión desde Aplicación

```nodejs
// src/config/database.js
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Verificar conexión
prisma.$connect()
  .then(() => console.log('✅ Connected to minijira_db'))
  .catch(err => console.error('❌ Connection failed:', err))
  .finally(() => prisma.$disconnect());
```

### 2. Ejecutar Migrations (si es necesario)

```bash
npm run prisma:migrate
```

### 3. Generar Tipos TypeScript (Prisma)

```bash
npm run prisma:generate
```

### 4. Seed desde Aplicación (Opcional)

```bash
npm run db:seed  # Si existe script de seed en package.json
```

---

## Estadísticas BD

### Tamaño
```sql
SELECT 
  pg_size_pretty(pg_database_size('minijira_db')) as total_size;
```

**Estimado para MVP:** 1-5 MB

### Queries Comunes

```sql
-- Buscar tickets por usuario
SELECT * FROM active_tickets WHERE assigned_to = $1;

-- Buscar por estado
SELECT * FROM active_tickets WHERE state = $1;

-- Full-text search
SELECT * FROM active_tickets 
WHERE to_tsvector('spanish', title || ' ' || COALESCE(description, '')) 
      @@ to_tsquery('spanish', $1);

-- Contar tickets por estado
SELECT * FROM tickets_by_state;

-- Ver actividad reciente
SELECT * FROM recent_activity LIMIT 50;
```

---

## Documentación Relacionada

- **ADR-001:** [Database Selection (PostgreSQL vs MongoDB)](ADR-001-database-selection.md)
- **specs.md:** [Product Requirements](specs.md)
- **mermaid_design.md:** [Architecture Diagrams](mermaid_design.md)
- **init_db.sql:** [DDL Schema](init_db.sql)
- **seed_mockdata.sql:** [Mock Data Population](seed_mockdata.sql)

---

## Soporte

Si tienes problemas:

1. Verificar PostgreSQL está corriendo: `pg_isready`
2. Revisar logs: `tail -f /var/log/postgresql/postgresql.log`
3. Conectar directamente: `psql -U postgres -d minijira_db`
4. Ejecutar queries de verificación (arriba)

---

**Status:** ✅ READY FOR DEVELOPMENT

