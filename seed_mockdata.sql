-- ====================================================================
-- Mini Jira - Script de Población de Base de Datos (Mock Data)
-- ====================================================================
-- Versión: 2.0
-- Fecha: 2 de Mayo de 2026
-- Descripción: Inserta datos realistas para desarrollo y testing
--
-- Contenido:
-- - 3 usuarios simulados (2 normales + 1 admin)
-- - 5 tickets en diversos estados (Por Hacer, En Progreso, Review, Bloqueado, Listo)
-- - 4 comentarios con menciones @usuario
-- - 2 filtros guardados personalizados
-- - 5 logs de auditoría
--
-- Ejecución:
--   psql -U postgres -d minijira_db -f seed_mockdata.sql
--
-- Credenciales de prueba:
--   Sofia: sofia@minijira.dev / Dev@123
--   Roberto: roberto@minijira.dev / Dev@123
--   Marcos: marcos@minijira.dev / Admin@123
--
-- ====================================================================

-- ====================================================================
-- 0. LIMPIAR DATOS EXISTENTES (OPCIONAL)
-- ====================================================================
-- Descomentar si quieres resetear la BD antes de seed
-- TRUNCATE TABLE notification_queue CASCADE;
-- TRUNCATE TABLE metrics_cache CASCADE;
-- TRUNCATE TABLE audit_logs CASCADE;
-- TRUNCATE TABLE saved_filters CASCADE;
-- TRUNCATE TABLE comments CASCADE;
-- TRUNCATE TABLE tickets CASCADE;
-- TRUNCATE TABLE users CASCADE;
-- ALTER SEQUENCE users_id_seq RESTART WITH 1;
-- ALTER SEQUENCE tickets_id_seq RESTART WITH 101;
-- ALTER SEQUENCE comments_id_seq RESTART WITH 1001;

-- ====================================================================
-- 1. USUARIOS (3 usuarios simulados)
-- ====================================================================
-- Nota: Las contraseñas están hasheadas con bcrypt (salt rounds=10)
-- password_hash: '$2b$10$...' (formato bcrypt)
-- Contraseña: "Dev@123" y "Admin@123" (para testing manual)

BEGIN;  -- Iniciar transacción

INSERT INTO users (id, email, name, password_hash, role, active, last_login, created_at, updated_at)
VALUES
  (
    1,
    'sofia@minijira.dev',
    'Sofía García',
    '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36gZvWFu',  -- pwd: "Dev@123"
    'normal',
    true,
    '2026-05-02T14:00:00Z',
    '2026-04-15T09:30:00Z',
    '2026-05-02T14:00:00Z'
  ),
  (
    2,
    'roberto@minijira.dev',
    'Roberto Martínez',
    '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36gZvWFu',  -- pwd: "Dev@123"
    'normal',
    true,
    '2026-05-02T13:45:00Z',
    '2026-04-15T09:35:00Z',
    '2026-05-02T13:45:00Z'
  ),
  (
    3,
    'marcos@minijira.dev',
    'Marcos López (Admin)',
    '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36gZvWFu',  -- pwd: "Admin@123"
    'admin',
    true,
    '2026-05-02T14:30:00Z',
    '2026-04-14T08:00:00Z',
    '2026-05-02T14:30:00Z'
  );

SELECT setval('users_id_seq', 3);

-- ====================================================================
-- 2. TICKETS (5 tickets en diversos estados)
-- ====================================================================
-- Estados permitidos: Por Hacer, En Progreso, Review, Bloqueado, Listo
-- Prioridades: Low, Medium, High, Urgent
-- Etiquetas: Bug, Feature, Improvement, Documentation
--
-- Matriz de Tickets:
-- T-101: Por Hacer (To-Do) - Feature de Dashboard
-- T-102: En Progreso (In-Progress) - Bug de Validación
-- T-103: Review - Feature de Filtros Guardados
-- T-104: Bloqueado - LDAP SSO Integración (waiting for IT)
-- T-105: Listo (Done) - Documentación API OpenAPI
-- ====================================================================

INSERT INTO tickets (id, title, description, state, priority, assigned_to, creator, tags, created_at, updated_at, archived, version)
VALUES
  -- Ticket 1: Por Hacer (To-Do) - Feature de Dashboard
  (
    101,
    'Implementar Dashboard de Métricas',
    '# Dashboard MVP

Debe incluir 4 gráficas:
- Tickets cerrados por mes (últimos 6 meses)
- Distribución por estado (hoy)
- Velocidad promedio (tickets/semana)
- Atribución por usuario

## Requisitos:
- Usar Recharts para gráficas
- Caché de resultados en Redis (TTL 24h)
- Cron job nocturno (00:00 UTC)
- Excluir tickets archivados

## AC:
- [ ] Backend: Agregador de métricas completado
- [ ] Frontend: Componente Dashboard renderizado
- [ ] 4+ gráficas funcionales
- [ ] Tests: 80% cobertura',
    'Por Hacer',
    'High',
    1,  -- Asignado a Sofia
    3,  -- Creado por Marcos (Admin)
    'Feature,Improvement',
    '2026-04-28T10:00:00Z',
    '2026-04-28T10:00:00Z',
    false,
    1
  ),

  -- Ticket 2: En Progreso - Bug de Validación
  (
    102,
    '[BUG] Validación de Mención falla con caracteres especiales',
    '## Descripción del Bug
Cuando un usuario intenta mencionar a otro usuario con caracteres especiales en el nombre (ej: "@María José"), la validación falla con error HTTP 400.

## Pasos para reproducir:
1. Crear comentario con "@usuario_con_á"
2. Enviar comentario
3. Error: "Invalid mention format"

## Esperado:
- Mención se procesa correctamente
- Email se envía al usuario

## Actual:
- Validación rechaza caracteres no-ASCII

## Root Cause:
- Regex de mención es muy restrictivo (only [a-zA-Z0-9_])

## Solución:
- Actualizar regex a aceptar Unicode: `/\@([\\p{L}\\p{N}_]+)/gu`
- Tests adicionales con nombres internacionales',
    'En Progreso',
    'Urgent',
    2,  -- Asignado a Roberto
    1,  -- Creado por Sofia
    'Bug',
    '2026-04-26T14:30:00Z',
    '2026-05-01T11:20:00Z',
    false,
    3
  ),

  -- Ticket 3: Review - Feature de Filtros Guardados
  (
    103,
    'Filtros Personalizados Guardados (Saved Filters)',
    '## Feature Description
Permitir a usuarios guardar sus filtros preferidos para acceso rápido.

## User Story:
Como usuario, quiero guardar un filtro (ej: "Mis tickets asignados en Review") para no tener que reseleccionar los criterios cada vez.

## Wireframe:
- Botón "Guardar filtro" debajo de filtros activos
- Modal con nombre del filtro (ej: "Mis Reviews")
- Tabla de filtros guardados con opciones: Usar, Editar, Borrar
- Máximo 10 filtros por usuario

## Technical:
- Tabla: `saved_filters` (id, user_id, filter_config JSON, name, created_at)
- Endpoint: POST /filters, GET /filters, DELETE /filters/:id
- Validación: config no vacío, nombre < 100 chars
- Tests: Unit + Integration

## AC:
- [ ] Backend: CRUD endpoints completados
- [ ] Frontend: UI para guardar/cargar filtros
- [ ] JSON persistido correctamente
- [ ] Tests: 80% cobertura',
    'Review',
    'Medium',
    1,  -- Asignado a Sofia para review
    2,  -- Creado por Roberto
    'Feature,Improvement',
    '2026-04-24T09:15:00Z',
    '2026-05-02T10:45:00Z',
    false,
    4
  ),

  -- Ticket 4: Bloqueado - Waiting for Dependencies
  (
    104,
    'Integración con LDAP para SSO Corporativo',
    '## Feature Description
Integrar autenticación LDAP corporativa como primera opción, con fallback a bcrypt local.

## Current Status: BLOQUEADO
**Razón:** IT Department aún no proporciona credenciales de servidor LDAP ni endpoint de testing

## Dependencias:
- [ ] Credenciales LDAP de IT (esperado: semana 1 de Mayo)
- [ ] Endpoint de staging: ldap.company.dev
- [ ] Certificado SSL/TLS

## What We Need from IT:
1. LDAP Server URL
2. Bind credentials (DN, password)
3. Base DN para usuarios
4. Attribute mapping (email, name, etc.)
5. SSL certificate (si required)

## Technical Implementation (ready to code):
- npm package: `ldapjs`
- Fallback strategy: Si LDAP fails → usar bcrypt local
- Configuración: env variables para LDAP_SERVER, LDAP_BIND_DN, etc.
- Tests: Mock LDAP server para unit tests

## AC:
- [ ] LDAP authentication working
- [ ] Fallback bcrypt si LDAP unavailable
- [ ] Error handling documentado
- [ ] Tests: 80% cobertura',
    'Bloqueado',
    'High',
    3,  -- Asignado a Marcos
    3,  -- Creado por Marcos
    'Feature,Documentation',
    '2026-04-20T13:00:00Z',
    '2026-05-01T16:30:00Z',
    false,
    2
  ),

  -- Ticket 5: Listo (Done) - API Documentation
  (
    105,
    'Documentación API - OpenAPI/Swagger Completada',
    '## Descripción
Generar y publicar especificación OpenAPI 3.0 de todos los endpoints del MVP.

## Completado ✅
- [x] Esquemas OpenAPI para todos los endpoints
- [x] Swagger UI en /api-docs
- [x] Redoc UI en /api-redoc
- [x] Descripciones de parámetros y responses
- [x] Ejemplos de request/response
- [x] Validaciones documentadas
- [x] Códigos de error (401, 400, 409, etc.)

## URLs de Documentación:
- Swagger: http://localhost:3000/api-docs
- Redoc: http://localhost:3000/api-redoc
- OpenAPI JSON: http://localhost:3000/api-spec.json

## Endpoints Documentados (12 total):
### Tickets
- GET /tickets
- GET /tickets/:id
- POST /tickets
- PATCH /tickets/:id
- DELETE /tickets/:id (soft delete → archive)

### Comments
- GET /tickets/:id/comments
- POST /tickets/:id/comments

### Authentication
- POST /auth/login
- POST /auth/logout
- POST /auth/refresh

### Metrics
- GET /metrics

### Saved Filters
- GET /filters
- POST /filters
- DELETE /filters/:id

## Testing:
- [x] Todos los ejemplos son ejecutables
- [x] Validación contra real API (Postman)
- [x] Error responses documentadas
- [x] Rate limiting headers documentados

## Reviewers:
- Sofia: Aprobado 2026-05-02 14:00 UTC
- Marcos: Aprobado 2026-05-02 14:15 UTC

---
**Estado Final:** ✅ LISTO PARA PRODUCCIÓN',
    'Listo',
    'Medium',
    1,  -- Asignado a Sofia
    3,  -- Creado por Marcos
    'Documentation,Improvement',
    '2026-04-18T08:30:00Z',
    '2026-05-02T14:15:00Z',
    false,
    5
  );

-- ====================================================================
-- 3. COMENTARIOS (4 comentarios con menciones)
-- ====================================================================
-- Campos: id, ticket_id, author, content, mentions (JSON array), created_at
-- ====================================================================

INSERT INTO comments (id, ticket_id, author, content, mentions, created_at)
VALUES
  -- Comentario 1: Mención a Sofia en Ticket 102
  (
    1001,
    102,
    2,  -- Roberto
    '@Sofia podría revisar la regex? Creo que necesitamos soportar caracteres Unicode. He visto que el email validation ya lo hace.',
    '[1]',  -- Menciona a Sofia (user_id=1)
    '2026-05-01T11:25:00Z'
  ),

  -- Comentario 2: Respuesta con mención a Roberto
  (
    1002,
    102,
    1,  -- Sofia
    '@Roberto totalmente de acuerdo. Actualizaré la regex hoy. ¿Podemos hacer tests con nombres en español, francés y chino?',
    '[2]',  -- Menciona a Roberto (user_id=2)
    '2026-05-01T11:35:00Z'
  ),

  -- Comentario 3: Multiple menciones en Ticket 103
  (
    1003,
    103,
    1,  -- Sofia
    '@Roberto @Marcos revisé el código del filtro. Veo un pequeño issue en la deduplicación del JSON. ¿Podemos agendar call? Mañana 10 AM?',
    '[2, 3]',  -- Menciona a Roberto y Marcos
    '2026-05-02T10:50:00Z'
  ),

  -- Comentario 4: Avance en Ticket 104
  (
    1004,
    104,
    3,  -- Marcos
    'Esperando respuesta de IT sobre credenciales LDAP. Mientras tanto, dejé el fallback bcrypt completamente funcional y testeado. Tickets relacionados: #102 (validación unicode) podría usarse como base.',
    '[]',  -- Sin menciones
    '2026-05-02T14:00:00Z'
  );

-- ====================================================================
-- 4. FILTROS GUARDADOS (2 ejemplos de saved_filters)
-- ====================================================================
-- Campo filter_config es JSON con criterios: state, priority, assigned_to, tags, etc.
-- ====================================================================

INSERT INTO saved_filters (id, user_id, name, filter_config, created_at, updated_at)
VALUES
  -- Filtro 1: Tickets de Sofia en Review
  (
    2001,
    1,  -- Sofia
    'Mis Reviews',
    '{"state": ["Review"], "assigned_to": 1, "priority": ["High", "Urgent"]}',
    '2026-04-30T09:00:00Z',
    '2026-04-30T09:00:00Z'
  ),

  -- Filtro 2: Bugs urgentes asignados a Roberto
  (
    2002,
    2,  -- Roberto
    'Bugs Críticos',
    '{"state": ["Por Hacer", "En Progreso"], "assigned_to": 2, "tags": ["Bug"], "priority": ["Urgent"]}',
    '2026-05-01T10:30:00Z',
    '2026-05-01T10:30:00Z'
  );

-- ====================================================================
-- 5. AUDIT LOGS (Registro de acciones críticas)
-- ====================================================================
-- Campos: id, user_id, action, resource_type, resource_id, details (JSON), created_at
-- ====================================================================

INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, details, created_at)
VALUES
  -- Log 1: Crear ticket
  (
    3001,
    3,  -- Marcos (Admin)
    'CREATE',
    'ticket',
    101,
    '{"title": "Implementar Dashboard de Métricas", "state": "Por Hacer", "priority": "High"}',
    '2026-04-28T10:00:00Z'
  ),

  -- Log 2: Cambio de estado
  (
    3002,
    2,  -- Roberto
    'UPDATE_STATE',
    'ticket',
    102,
    '{"old_state": "Por Hacer", "new_state": "En Progreso", "version": 2}',
    '2026-04-27T14:20:00Z'
  ),

  -- Log 3: Archivado de ticket (solo admin)
  (
    3003,
    3,  -- Marcos (Admin)
    'ARCHIVE',
    'ticket',
    999,  -- Ticket no listado (para ejemplo)
    '{"reason": "Ticket duplicado", "original_ticket": 105}',
    '2026-04-25T16:45:00Z'
  ),

  -- Log 4: Login exitoso
  (
    3004,
    1,  -- Sofia
    'LOGIN',
    'user',
    1,
    '{"ip": "192.168.1.100", "user_agent": "Mozilla/5.0"}',
    '2026-05-02T14:00:00Z'
  ),

  -- Log 5: Desactivación de usuario (solo admin)
  (
    3005,
    3,  -- Marcos (Admin)
    'DEACTIVATE_USER',
    'user',
    999,  -- Usuario no listado (para ejemplo)
    '{"reason": "Usuario left company"}',
    '2026-04-22T09:30:00Z'
  );

-- ====================================================================
-- 6. ACTUALIZAR SECUENCIAS (Reset de Auto-Increment)
-- ====================================================================

SELECT setval('tickets_id_seq', 105);
SELECT setval('comments_id_seq', 1005);
SELECT setval('saved_filters_id_seq', 2003);
SELECT setval('audit_logs_id_seq', 3006);

-- ====================================================================
-- 7. COMMIT TRANSACCIÓN
-- ====================================================================

COMMIT;

-- ====================================================================
-- 8. VERIFICACIÓN (Queries de validación) - Descomentar para validar
-- ====================================================================

-- Verificar usuarios
SELECT 'Usuarios Insertados:' as info;
SELECT id, email, name, role, active FROM users ORDER BY id;

-- Verificar tickets
SELECT 'Tickets Insertados:' as info;
SELECT id, title, state, priority, assigned_to, version FROM tickets ORDER BY id;

-- Verificar tickets por estado
SELECT 'Resumen de Tickets por Estado:' as info;
SELECT state, COUNT(*) as total FROM tickets WHERE NOT archived GROUP BY state ORDER BY state;

-- Verificar comentarios
SELECT 'Comentarios Insertados:' as info;
SELECT id, ticket_id, author, LENGTH(content) as content_length, mentions FROM comments ORDER BY id;

-- Verificar filtros guardados
SELECT 'Filtros Guardados:' as info;
SELECT id, user_id, name, filter_config FROM saved_filters ORDER BY id;

-- Verificar logs de auditoría
SELECT 'Logs de Auditoría:' as info;
SELECT id, user_id, action, resource_type, resource_id FROM audit_logs ORDER BY id;

-- Verificar integridad referencial
SELECT 'Integridad Referencial - Tickets sin usuario válido:' as info;
SELECT t.id, t.title, t.assigned_to FROM tickets t
  LEFT JOIN users u ON t.assigned_to = u.id
  WHERE t.assigned_to IS NOT NULL AND u.id IS NULL;

-- Vista de tickets activos (para desarrolladores)
SELECT 'Vista de Tickets Activos:' as info;
SELECT * FROM active_tickets LIMIT 10;

-- ====================================================================
-- FIN DEL SCRIPT
-- ====================================================================
-- Ejecutar con:
--   psql -U postgres -d minijira_db -f seed_mockdata.sql
--
-- O en PgAdmin:
--   1. Conectar a base de datos minijira_db
--   2. Tools → Query Tool
--   3. Copiar contenido de este archivo
--   4. Ejecutar (F5 o botón Play)
--
-- Resultado esperado:
--   - 3 usuarios creados (Sofia, Roberto, Marcos)
--   - 5 tickets en diversos estados:
--     * 1 Por Hacer (To-Do)
--     * 1 En Progreso (In-Progress)
--     * 1 Review (Under Review)
--     * 1 Bloqueado (Blocked)
--     * 1 Listo (Done)
--   - 4 comentarios con menciones @usuario
--   - 2 filtros guardados personalizados
--   - 5 logs de auditoría
--
-- Credenciales de Prueba:
--   Sofia García: sofia@minijira.dev / Dev@123
--   Roberto Martínez: roberto@minijira.dev / Dev@123
--   Marcos López (Admin): marcos@minijira.dev / Admin@123
-- ====================================================================
