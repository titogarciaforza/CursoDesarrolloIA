-- ====================================================================
-- Mini Jira - Script DDL (Data Definition Language)
-- PostgreSQL 14+ Initialization
-- ====================================================================
-- Versión: 1.0
-- Fecha: 2 de Mayo de 2026
-- Descripción: Crea esquema completo con tablas, índices, constraints,
--              foreign keys, triggers y funciones de auditoría
--
-- Ejecución:
--   psql -U postgres -d minijira_db -f init_db.sql
-- ====================================================================

-- ====================================================================
-- 1. CREAR EXTENSIONES REQUERIDAS
-- ====================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- Para full-text search
CREATE EXTENSION IF NOT EXISTS "unaccent";

-- ====================================================================
-- 2. CREAR TIPOS CUSTOM (ENUM)
-- ====================================================================

-- Estados de Ticket (máquina de estados)
CREATE TYPE ticket_state AS ENUM (
  'Por Hacer',
  'En Progreso',
  'Review',
  'Bloqueado',
  'Listo'
);

-- Prioridades
CREATE TYPE ticket_priority AS ENUM (
  'Low',
  'Medium',
  'High',
  'Urgent'
);

-- Etiquetas predefinidas
CREATE TYPE ticket_tag AS ENUM (
  'Bug',
  'Feature',
  'Improvement',
  'Documentation'
);

-- Roles de usuario
CREATE TYPE user_role AS ENUM (
  'normal',
  'admin'
);

-- Tipos de auditoría
CREATE TYPE audit_action AS ENUM (
  'CREATE',
  'UPDATE',
  'DELETE',
  'UPDATE_STATE',
  'ARCHIVE',
  'LOGIN',
  'LOGOUT',
  'ACTIVATE_USER',
  'DEACTIVATE_USER',
  'RESET_PASSWORD'
);

-- ====================================================================
-- 3. TABLA: USERS (Usuarios del sistema)
-- ====================================================================

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,  -- bcrypt hash
  role user_role NOT NULL DEFAULT 'normal',
  active BOOLEAN NOT NULL DEFAULT true,
  last_login TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}$'),
  CONSTRAINT name_not_empty CHECK (LENGTH(name) > 0),
  CONSTRAINT password_not_empty CHECK (LENGTH(password_hash) > 0)
);

-- Índices en USERS
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_active ON users(active);

-- ====================================================================
-- 4. TABLA: TICKETS (Tickets de trabajo)
-- ====================================================================

CREATE TABLE tickets (
  id SERIAL PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  description TEXT,  -- Markdown, max 5000 chars
  state ticket_state NOT NULL DEFAULT 'Por Hacer',
  priority ticket_priority NOT NULL DEFAULT 'Medium',
  tags ticket_tag[] DEFAULT ARRAY[]::ticket_tag[],  -- Array de etiquetas
  assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
  creator INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  
  -- Auditoría y Versionado (Optimistic Locking)
  version INTEGER NOT NULL DEFAULT 1,
  last_modified_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  -- Soft Delete
  archived BOOLEAN NOT NULL DEFAULT false,
  archived_at TIMESTAMP WITH TIME ZONE,
  archived_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  archive_reason TEXT,
  
  -- Constraints
  CONSTRAINT title_not_empty CHECK (LENGTH(TRIM(title)) > 0),
  CONSTRAINT title_max_length CHECK (LENGTH(title) <= 120),
  CONSTRAINT description_max_length CHECK (LENGTH(description) <= 5000),
  CONSTRAINT valid_state_transition CHECK (
    -- Validaciones básicas de transición (se valida en aplicación)
    state IN ('Por Hacer', 'En Progreso', 'Review', 'Bloqueado', 'Listo')
  ),
  CONSTRAINT creator_not_null CHECK (creator IS NOT NULL),
  CONSTRAINT version_positive CHECK (version > 0),
  CONSTRAINT archive_consistency CHECK (
    -- Si archived=true, debe tener archived_at
    (archived AND archived_at IS NOT NULL) OR (NOT archived AND archived_at IS NULL)
  )
);

-- Índices en TICKETS para performance
CREATE INDEX idx_tickets_state ON tickets(state) WHERE NOT archived;
CREATE INDEX idx_tickets_assigned_to ON tickets(assigned_to) WHERE NOT archived;
CREATE INDEX idx_tickets_creator ON tickets(creator);
CREATE INDEX idx_tickets_created_at ON tickets(created_at DESC) WHERE NOT archived;
CREATE INDEX idx_tickets_priority ON tickets(priority) WHERE NOT archived;
CREATE INDEX idx_tickets_tags ON tickets USING GIN(tags);
CREATE INDEX idx_tickets_archived ON tickets(archived);

-- Full-text search índice
CREATE INDEX idx_tickets_search ON tickets 
  USING GIN(to_tsvector('spanish', title || ' ' || COALESCE(description, '')));

-- ====================================================================
-- 5. TABLA: COMMENTS (Comentarios en tickets)
-- ====================================================================

CREATE TABLE comments (
  id SERIAL PRIMARY KEY,
  ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  author INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  content TEXT NOT NULL,  -- Markdown
  mentions INTEGER[] DEFAULT ARRAY[]::INTEGER[],  -- Array de user_ids mencionados
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  -- Immutability: No hay updated_at, comentarios no se editan
  
  -- Constraints
  CONSTRAINT content_not_empty CHECK (LENGTH(TRIM(content)) > 0),
  CONSTRAINT content_max_length CHECK (LENGTH(content) <= 10000),
  CONSTRAINT author_not_null CHECK (author IS NOT NULL)
);

-- Índices en COMMENTS
CREATE INDEX idx_comments_ticket_id ON comments(ticket_id);
CREATE INDEX idx_comments_author ON comments(author);
CREATE INDEX idx_comments_created_at ON comments(created_at DESC);
CREATE INDEX idx_comments_mentions ON comments USING GIN(mentions);

-- ====================================================================
-- 6. TABLA: SAVED_FILTERS (Filtros personalizados por usuario)
-- ====================================================================

CREATE TABLE saved_filters (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  filter_config JSONB NOT NULL,  -- Estructura: {state: [...], priority: [...], ...}
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT name_not_empty CHECK (LENGTH(TRIM(name)) > 0),
  CONSTRAINT name_max_length CHECK (LENGTH(name) <= 100),
  CONSTRAINT filter_config_not_empty CHECK (filter_config IS NOT NULL AND filter_config != 'null'::jsonb)
);

-- Índices en SAVED_FILTERS
CREATE INDEX idx_saved_filters_user_id ON saved_filters(user_id);
CREATE INDEX idx_saved_filters_config ON saved_filters USING GIN(filter_config);

-- ====================================================================
-- 7. TABLA: AUDIT_LOGS (Registro de auditoría)
-- ====================================================================

CREATE TABLE audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action audit_action NOT NULL,
  resource_type VARCHAR(50) NOT NULL,  -- 'ticket', 'user', 'comment', etc.
  resource_id INTEGER,
  old_values JSONB,  -- Valores anteriores (si aplicable)
  new_values JSONB,  -- Valores nuevos (si aplicable)
  details JSONB,     -- Metadata adicional
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT action_not_null CHECK (action IS NOT NULL),
  CONSTRAINT resource_type_not_empty CHECK (LENGTH(resource_type) > 0)
);

-- Índices en AUDIT_LOGS
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_resource_type ON audit_logs(resource_type);
CREATE INDEX idx_audit_logs_resource_id ON audit_logs(resource_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- ====================================================================
-- 8. TABLA: NOTIFICATION_QUEUE (Cola de notificaciones)
-- ====================================================================

CREATE TABLE notification_queue (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  event_type VARCHAR(50) NOT NULL,  -- 'mention', 'assignment', 'state_change', etc.
  event_data JSONB NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',  -- pending, sent, failed, consolidated
  retry_count INTEGER NOT NULL DEFAULT 0,
  last_retry_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  sent_at TIMESTAMP WITH TIME ZONE,
  
  -- Constraints
  CONSTRAINT event_type_valid CHECK (event_type IN ('mention', 'assignment', 'state_change', 'comment')),
  CONSTRAINT status_valid CHECK (status IN ('pending', 'sent', 'failed', 'consolidated'))
);

-- Índices en NOTIFICATION_QUEUE
CREATE INDEX idx_notification_queue_user_id ON notification_queue(user_id);
CREATE INDEX idx_notification_queue_status ON notification_queue(status) WHERE status = 'pending';
CREATE INDEX idx_notification_queue_created_at ON notification_queue(created_at DESC);

-- ====================================================================
-- 9. TABLA: METRICS_CACHE (Cache de métricas precalculadas)
-- ====================================================================

CREATE TABLE metrics_cache (
  id SERIAL PRIMARY KEY,
  metric_key VARCHAR(100) NOT NULL UNIQUE,
  metric_value JSONB NOT NULL,
  calculated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  
  -- Constraints
  CONSTRAINT metric_key_not_empty CHECK (LENGTH(metric_key) > 0),
  CONSTRAINT expires_after_calculated CHECK (expires_at > calculated_at)
);

-- Índices en METRICS_CACHE
CREATE INDEX idx_metrics_cache_expires_at ON metrics_cache(expires_at);

-- ====================================================================
-- 10. FUNCIONES DE AUDITORÍA (Triggers)
-- ====================================================================

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Función para registrar cambios en tickets
CREATE OR REPLACE FUNCTION audit_ticket_changes()
RETURNS TRIGGER AS $$
DECLARE
  v_action audit_action;
  v_old_values JSONB;
  v_new_values JSONB;
BEGIN
  -- Determinar acción
  IF TG_OP = 'INSERT' THEN
    v_action := 'CREATE'::audit_action;
    v_new_values := jsonb_build_object(
      'title', NEW.title,
      'state', NEW.state,
      'priority', NEW.priority,
      'assigned_to', NEW.assigned_to
    );
  ELSIF TG_OP = 'UPDATE' THEN
    -- Detectar si es cambio de estado
    IF NEW.state != OLD.state THEN
      v_action := 'UPDATE_STATE'::audit_action;
    ELSIF NEW.archived AND NOT OLD.archived THEN
      v_action := 'ARCHIVE'::audit_action;
    ELSE
      v_action := 'UPDATE'::audit_action;
    END IF;
    
    -- Capturar valores anteriores y nuevos
    v_old_values := jsonb_build_object(
      'state', OLD.state,
      'priority', OLD.priority,
      'assigned_to', OLD.assigned_to,
      'version', OLD.version
    );
    v_new_values := jsonb_build_object(
      'state', NEW.state,
      'priority', NEW.priority,
      'assigned_to', NEW.assigned_to,
      'version', NEW.version
    );
  ELSIF TG_OP = 'DELETE' THEN
    v_action := 'DELETE'::audit_action;
    v_old_values := jsonb_build_object(
      'title', OLD.title,
      'state', OLD.state
    );
  END IF;
  
  -- Insertar log de auditoría
  INSERT INTO audit_logs (user_id, action, resource_type, resource_id, old_values, new_values, created_at)
  VALUES (
    COALESCE(NEW.last_modified_by, OLD.last_modified_by, NULL),
    v_action,
    'ticket',
    COALESCE(NEW.id, OLD.id),
    v_old_values,
    v_new_values,
    NOW()
  );
  
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Función para registrar cambios en usuarios
CREATE OR REPLACE FUNCTION audit_user_changes()
RETURNS TRIGGER AS $$
DECLARE
  v_action audit_action;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_action := 'ACTIVATE_USER'::audit_action;
  ELSIF TG_OP = 'UPDATE' AND NOT NEW.active AND OLD.active THEN
    v_action := 'DEACTIVATE_USER'::audit_action;
  ELSIF TG_OP = 'UPDATE' AND NEW.active AND NOT OLD.active THEN
    v_action := 'ACTIVATE_USER'::audit_action;
  ELSE
    RETURN NEW;
  END IF;
  
  INSERT INTO audit_logs (user_id, action, resource_type, resource_id, created_at)
  VALUES (
    CASE WHEN TG_OP = 'INSERT' THEN NEW.id ELSE OLD.id END,
    v_action,
    'user',
    CASE WHEN TG_OP = 'INSERT' THEN NEW.id ELSE OLD.id END,
    NOW()
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ====================================================================
-- 11. CREAR TRIGGERS
-- ====================================================================

-- Trigger para actualizar updated_at en Users
CREATE TRIGGER users_updated_at_trigger
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Trigger para auditoría de Tickets
CREATE TRIGGER tickets_audit_trigger
AFTER INSERT OR UPDATE OR DELETE ON tickets
FOR EACH ROW
EXECUTE FUNCTION audit_ticket_changes();

-- Trigger para auditoría de Usuarios
CREATE TRIGGER users_audit_trigger
AFTER INSERT OR UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION audit_user_changes();

-- Trigger para actualizar updated_at en Tickets
CREATE TRIGGER tickets_updated_at_trigger
BEFORE UPDATE ON tickets
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Trigger para actualizar updated_at en Saved Filters
CREATE TRIGGER saved_filters_updated_at_trigger
BEFORE UPDATE ON saved_filters
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- ====================================================================
-- 12. VISTAS ÚTILES (Views)
-- ====================================================================

-- Vista: Tickets activos (no archivados)
CREATE OR REPLACE VIEW active_tickets AS
SELECT
  t.id,
  t.title,
  t.state,
  t.priority,
  t.assigned_to,
  u.name AS assigned_to_name,
  t.creator,
  uc.name AS creator_name,
  t.tags,
  t.created_at,
  t.updated_at,
  t.version
FROM tickets t
LEFT JOIN users u ON t.assigned_to = u.id
LEFT JOIN users uc ON t.creator = uc.id
WHERE NOT t.archived
ORDER BY t.created_at DESC;

-- Vista: Tickets por estado (resumen)
CREATE OR REPLACE VIEW tickets_by_state AS
SELECT
  t.state,
  COUNT(*) AS total,
  COUNT(CASE WHEN t.assigned_to IS NOT NULL THEN 1 END) AS assigned,
  COUNT(CASE WHEN t.assigned_to IS NULL THEN 1 END) AS unassigned
FROM tickets t
WHERE NOT t.archived
GROUP BY t.state
ORDER BY 
  CASE t.state
    WHEN 'Por Hacer' THEN 1
    WHEN 'En Progreso' THEN 2
    WHEN 'Review' THEN 3
    WHEN 'Bloqueado' THEN 4
    WHEN 'Listo' THEN 5
  END;

-- Vista: Actividad reciente (últimos 30 días)
CREATE OR REPLACE VIEW recent_activity AS
SELECT
  al.id,
  al.user_id,
  u.name AS user_name,
  al.action,
  al.resource_type,
  al.resource_id,
  al.created_at
FROM audit_logs al
LEFT JOIN users u ON al.user_id = u.id
WHERE al.created_at > NOW() - INTERVAL '30 days'
ORDER BY al.created_at DESC;

-- ====================================================================
-- 13. POLÍTICAS DE ACCESO A NIVEL DE ROW (Row-Level Security - Opcional v1.1)
-- ====================================================================

-- Nota: RLS es un feature avanzado. Para MVP, confiar en autorización a nivel aplicación.
-- Descomentar en v1.1 si se necesita seguridad de BD adicional.

-- ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE comments ENABLE ROW LEVEL SECURITY;

-- ====================================================================
-- 14. COMENTARIOS DE REFERENCIA (SCHEMA DOCUMENTATION)
-- ====================================================================

-- TABLA USERS:
--   - id: Primary key (serial)
--   - email: Único, validado con regex
--   - password_hash: bcrypt hash (nunca almacenar plaintext)
--   - role: 'normal' o 'admin'
--   - active: soft delete para usuarios (comentarios permanecen)
--   - last_login: timestamp para auditoría de acceso
--   - created_at, updated_at: automáticos, con trigger

-- TABLA TICKETS:
--   - id: Primary key (serial)
--   - state: enum de 5 estados (máquina de estados)
--   - version: para optimistic locking (concurrencia)
--   - archived: soft delete lógico
--   - tags: array de enums (múltiples etiquetas por ticket)
--   - assigned_to, creator: foreign keys a users
--   - Índices en state, assigned_to, created_at, priority para performance

-- TABLA COMMENTS:
--   - Immutable: no tiene updated_at ni permitir edición
--   - mentions: array de user_ids (@mention parsing)
--   - foreign key CASCADE en tickets (si borran ticket, borran comments)

-- TABLA SAVED_FILTERS:
--   - filter_config: JSONB flexible para cualquier filtro
--   - user_id: FK a users con CASCADE (si borran usuario, borran filtros)

-- TABLA AUDIT_LOGS:
--   - Registro de toda actividad crítica
--   - old_values, new_values: JSONB para comparación
--   - Alimentada por triggers automáticos

-- TABLA NOTIFICATION_QUEUE:
--   - Cola asincrónica de notificaciones por email
--   - status: pending, sent, failed, consolidated
--   - retry_count: para exponential backoff

-- ====================================================================
-- 15. EJEMPLO DE QUERIES COMUNES
-- ====================================================================

-- Ver todos los tickets activos de un usuario asignado
-- SELECT * FROM active_tickets WHERE assigned_to = 1 ORDER BY priority DESC, created_at DESC;

-- Ver tickets en Review creados por usuario específico
-- SELECT * FROM active_tickets WHERE state = 'Review' AND creator = 1;

-- Ver cambios recientes en un ticket (últimas 10 acciones)
-- SELECT * FROM audit_logs WHERE resource_type = 'ticket' AND resource_id = 102 ORDER BY created_at DESC LIMIT 10;

-- Búsqueda full-text
-- SELECT * FROM active_tickets WHERE to_tsvector('spanish', title || ' ' || COALESCE(description, '')) @@ to_tsquery('spanish', 'bug & crítico');

-- ====================================================================
-- 16. STATEMENT DE INICIALIZACIÓN COMPLETADA
-- ====================================================================

-- Si todo se ejecutó exitosamente, mostrar mensaje
DO $$
BEGIN
  RAISE NOTICE 'Mini Jira Database Schema initialized successfully!';
  RAISE NOTICE 'Tables: users, tickets, comments, saved_filters, audit_logs, notification_queue, metrics_cache';
  RAISE NOTICE 'Triggers: 5 (audit + updated_at)';
  RAISE NOTICE 'Views: 3 (active_tickets, tickets_by_state, recent_activity)';
  RAISE NOTICE 'Ready for seed_mockdata.sql';
END $$;

-- ====================================================================
-- FIN DEL SCRIPT DDL
-- ====================================================================
