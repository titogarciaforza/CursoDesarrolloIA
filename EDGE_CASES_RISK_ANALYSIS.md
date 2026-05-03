# Edge Cases Críticos & Análisis de Riesgo - Mini Jira MVP

**Autor:** Senior QA + Tech Lead  
**Versión:** 1.0  
**Fecha:** 24 de Octubre, 2024  
**Clasificación:** RISK ASSESSMENT (PRE-LAUNCH)

---

## 📊 Matriz de Priorización de Riesgo

### Escala de Evaluación

**Probabilidad (P):** Likelihood de que ocurra
- **Baja (1):** < 10% (raro en producción)
- **Media (2):** 10-50% (posible bajo ciertos condiciones)
- **Alta (3):** 50-100% (probable en escala de 10 usuarios)

**Impacto (I):** Daño si ocurre
- **Bajo (1):** Feature degradado, workaround disponible
- **Medio (2):** Feature roto, users bloqueados, datos inconsistentes
- **Alto (3):** Data loss, seguridad comprometida, MVP no viable

**Risk Score:** P × I (máx 9)
- **Verde (≤2):** Aceptable, monitoreo
- **Amarillo (3-4):** Monitor, mitigación recomendada
- **Naranja (6-8):** CRÍTICO, debe mitigarse pre-launch
- **Rojo (9):** BLOCKER, imposible vender sin fix

---

## 🚨 Top 5 Edge Cases Críticos

### **EC-CRÍTICO-1: Pérdida de Conexión Durante Edición Concurrente (Network Timeout + Race Condition)**

**Descripción:**
Usuario A está editando descripción de ticket mientras User B edita prioridad. Connection de User A se pierde por 10 segundos (ej: WiFi drop, mobile, slow 4G). Cuando reconecta, intenta guardar con timestamp viejo mientras User B ya cambió. Sistema no maneja retry correctly.

**Escenario Detallado:**
```
T0:00 - Sofía carga ticket (version=1, timestamp=14:00:00Z, descripción="Original")
T0:10 - Roberto edita prioridad y presiona guardar (HTTP 200, timestamp=14:00:10Z)
T0:15 - Sofía edita descripción (último cambio local en 14:00:05Z pero no enviado)
T0:20 - Sofía presiona guardar
       → Red timeout, no response por 15 segundos
T0:35 - Sofía reconecta, cliente hace retry automático
       → Backend recibe PATCH con:
         * descripción="Sofía's edit"
         * timestamp=14:00:05Z (viejo, < 14:00:10Z de Roberto)
         * version=1 (obsoleto)
```

**Impacto:**
- ❌ Sofía NO sabe que su cambio falló (UI optimista sin feedback)
- ❌ Ticket mantiene Roberto's data, Sofía cree su cambio se guardó
- ❌ Data inconsistencia: cliente vs servidor out-of-sync
- ❌ Frustración user: "Mis cambios desaparecieron"

| Criterio | Evaluación |
|----------|-----------|
| **Probabilidad** | 🟠 Media (2) — WiFi drops comunes, 4G inestable |
| **Impacto** | 🔴 Alto (3) — Data loss, user frustration |
| **Risk Score** | **6 (CRÍTICO)** |

#### Mitigación

**1. Frontend (Client-side)**
```javascript
// Implement optimistic UI + rollback
async function saveTicketEdit(ticketId, changes) {
  // Step 1: Save to local state (optimistic)
  const optimisticVersion = updateLocalTicket(ticketId, changes);
  
  try {
    // Step 2: Send to server
    const response = await fetch(`/api/tickets/${ticketId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        ...changes,
        version: optimisticVersion.version,
        timestamp: new Date().toISOString()
      }),
      timeout: 5000, // 5s timeout
      retries: 3,
      backoff: exponential(1000, 2000, 8000)
    });
    
    if (response.status === 409) {
      // Conflict: Rollback + reload + notify
      showError('Ticket fue modificado. Recargando...');
      await reloadTicket(ticketId);
      resetForm();
    } else if (response.status === 200) {
      // Success: Update local state
      updateLocalTicket(ticketId, response.body);
    }
  } catch (error) {
    if (error.type === 'TIMEOUT' || error.type === 'NETWORK') {
      // Network error: Keep local version, queue for retry
      queuePendingEdit(ticketId, changes);
      showWarning('Cambios en cola. Se guardará cuando haya conexión.');
      
      // Listen for reconnection
      window.addEventListener('online', () => {
        retryPendingEdits();
      });
    }
  }
}
```

**2. Backend (Server-side)**
```javascript
// Versioning + timestamp validation
app.patch('/tickets/:id', (req, res) => {
  const incoming = req.body;
  const db_version = ticket.version;
  const db_timestamp = ticket.last_modified;
  
  // Check version conflict
  if (incoming.version < db_version) {
    return res.status(409).json({
      error: 'VERSION_CONFLICT',
      message: 'Ticket modified. Incoming version is outdated.',
      current_version: db_version,
      current_timestamp: db_timestamp,
      incoming_version: incoming.version
    });
  }
  
  // Check timestamp (last-write-wins)
  if (incoming.timestamp < db_timestamp) {
    // Conflict en mismo campo? Log pero aplica si merge-able
    logger.warn('Timestamp mismatch', { incoming_timestamp, db_timestamp });
  }
  
  // Apply change
  applyMergeByField(ticket, incoming);
  ticket.version++;
  ticket.last_modified = new Date();
  await ticket.save();
  
  res.json(ticket);
});
```

**3. Network Layer**
```javascript
// Axios interceptor con retry + exponential backoff
client.interceptors.response.use(
  response => response,
  error => {
    const config = error.config;
    
    if (error.code === 'ECONNABORTED' || error.response?.status >= 500) {
      // Retry con backoff: 1s, 2s, 4s, 8s (max)
      config.retryCount = config.retryCount || 0;
      const delay = Math.min(1000 * Math.pow(2, config.retryCount), 8000);
      
      if (config.retryCount < 3) {
        config.retryCount++;
        return new Promise(resolve => {
          setTimeout(() => resolve(client(config)), delay);
        });
      }
    }
    
    return Promise.reject(error);
  }
);
```

#### Test Case
```javascript
describe('EC-CRÍTICO-1: Network Loss During Edit', () => {
  it('Should handle timeout + retry + conflict', async () => {
    // Setup
    const ticket = await createTicket({ desc: 'Original', version: 1 });
    cy.visit(`/tickets/${ticket.id}`);
    
    // Sofía edita descripción
    cy.get('textarea[name="descripcion"]').type('Sofía edit');
    
    // Simular network timeout
    cy.intercept('PATCH', `/api/tickets/${ticket.id}`, { forceNetworkError: true });
    cy.get('button').contains('Guardar').click();
    
    // Esperar retry
    cy.get('[data-error="TIMEOUT"]').should('be.visible');
    cy.contains('Cambios en cola');
    
    // Simular otro usuario cambio
    await updateTicketDirect(ticket.id, { prioridad: 'High' });
    
    // Restaurar network
    cy.intercept('PATCH', `/api/tickets/${ticket.id}`, {
      statusCode: 409,
      body: {
        error: 'VERSION_CONFLICT',
        current_version: 2
      }
    });
    
    // Trigger reconnection
    cy.window().then(win => {
      win.dispatchEvent(new Event('online'));
    });
    
    // Verify rollback + reload
    cy.get('[data-warning]').contains('Ticket fue modificado');
    cy.get('textarea[name="descripcion"]').should('have.value', 'Original');
    cy.get('select[name="prioridad"]').should('have.value', 'High');
  });
});
```

---

### **EC-CRÍTICO-2: Null/Undefined Cascade en Comentarios + @Mentions (Database Constraint Violation)**

**Descripción:**
Usuario A escribe comentario con @Marcos pero justo en ese momento (< 100ms) Admin desactiva Marcos. Backend intenta guardar mención a usuario_id=null/inactive. Si no hay constraints, se crea comentario "huérfano". Si hay constraint, transaction falla sin rollback, dejando data inconsistente.

**Escenario Detallado:**
```
T0:00 - Sofía escribe comentario: "@Marcos please review"
        → Backend valida Marcos existe (user_id=123, active=true)
        → Crea record en DB:
          * comment.user_id = 1 (Sofía)
          * comment.content = "@Marcos please review"
          * mention.mentioned_user_id = 123 (Marcos)
          
T0:05 - Admin presiona "Desactivar Marcos"
        → UPDATE users SET active=false WHERE id=123
        
T0:08 - Sofía's POST /comments aún en vuelo (network slow)
T0:10 - Backend recibe POST /comments
        → Intenta INSERT mention (user_id=123)
        → Foreign key constraint: NO CONSTRAINT → silently fails
        → Comment se crea pero mention NO
        → Email no se dispara
        → Marcos nunca se enterea de mención
```

**Impacto:**
- ❌ Mención se crea pero no se envía email (silent fail)
- ❌ Comentario visible pero sin notificación (data inconsistency)
- ❌ Si hay FK constraint, transaction falla → comment NO se crea
- ❌ User error: "Comenté pero desapareció"
- ❌ @Marcos no recibe notificación que esperaba

| Criterio | Evaluación |
|----------|-----------|
| **Probabilidad** | 🟡 Media (2) — Timing raro pero posible en test |
| **Impacto** | 🔴 Alto (3) — Silent data loss, notifications missed |
| **Risk Score** | **6 (CRÍTICO)** |

#### Mitigación

**1. Database Schema**
```sql
-- Add constraints + cascade
ALTER TABLE mentions ADD CONSTRAINT fk_mentions_user
  FOREIGN KEY (mentioned_user_id) 
  REFERENCES users(id)
  ON DELETE SET NULL  -- Si usuario deletea, mention queda con NULL
  ON UPDATE CASCADE;  -- Si user.id cambia, mention actualiza

-- Add NOT NULL constraint con default
ALTER TABLE comments 
  ADD COLUMN created_at TIMESTAMP DEFAULT NOW(),
  ADD COLUMN is_valid BOOLEAN DEFAULT true;

-- Trigger para detectar mención inválida
CREATE TRIGGER validate_mention_on_insert
BEFORE INSERT ON mentions
FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT 1 FROM users WHERE id=NEW.mentioned_user_id AND active=true) THEN
    RAISE EXCEPTION 'Mentioned user is inactive or does not exist';
  END IF;
END;
```

**2. Backend Transaction**
```javascript
async function createCommentWithMentions(ticketId, userId, content) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    
    // Step 1: Validate all mentions exist and active
    const mentions = extractMentions(content); // ["@Marcos", "@Roberto"]
    const mentionedUsers = await client.query(
      'SELECT id FROM users WHERE username = ANY($1) AND active = true',
      [mentions.map(m => m.slice(1))]
    );
    
    if (mentionedUsers.rows.length < mentions.length) {
      throw new Error('INVALID_MENTION: Some users are inactive or don\'t exist');
    }
    
    // Step 2: Create comment
    const commentResult = await client.query(
      'INSERT INTO comments (ticket_id, user_id, content, created_at) VALUES ($1, $2, $3, NOW()) RETURNING id',
      [ticketId, userId, content]
    );
    const commentId = commentResult.rows[0].id;
    
    // Step 3: Create mentions (will be validated by trigger)
    for (const mentionedUser of mentionedUsers.rows) {
      await client.query(
        'INSERT INTO mentions (comment_id, mentioned_user_id) VALUES ($1, $2)',
        [commentId, mentionedUser.id]
      );
    }
    
    // Step 4: Trigger email notifications (async, outside transaction)
    await client.query('COMMIT');
    
    // Queue email jobs
    for (const mentionedUser of mentionedUsers.rows) {
      await emailQueue.add('mention-notification', {
        mentioned_user_id: mentionedUser.id,
        comment_id: commentId,
        ticket_id: ticketId
      });
    }
    
    return { success: true, comment_id: commentId };
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Comment creation failed', error);
    throw new Error('COMMENT_CREATION_FAILED: ' + error.message);
  } finally {
    client.release();
  }
}
```

**3. Frontend Validation**
```javascript
async function submitComment(content) {
  try {
    // Validate mentions before sending
    const mentions = extractMentions(content);
    const activeUsers = await fetchActiveUsers();
    
    for (const mention of mentions) {
      const username = mention.slice(1);
      if (!activeUsers.find(u => u.username === username)) {
        showError(`Usuario @${username} no existe o está inactivo`);
        return;
      }
    }
    
    // Proceed to submit
    const response = await api.post(`/tickets/${ticketId}/comments`, { content });
    if (response.status === 200) {
      showSuccess('Comentario creado');
      refreshComments();
    }
  } catch (error) {
    if (error.response?.status === 400 && error.response.data.error === 'INVALID_MENTION') {
      showError('Usuario mencionado no existe o fue desactivado');
    } else {
      showError('Error al crear comentario');
    }
  }
}
```

#### Test Case
```javascript
describe('EC-CRÍTICO-2: Mention + User Deactivation Race', () => {
  it('Should reject mention if user deactivated during comment creation', async () => {
    // Setup
    const ticket = await createTicket();
    const marcos = await createUser({ username: 'Marcos', active: true });
    
    // Sofía escribe comentario con @Marcos
    cy.visit(`/tickets/${ticket.id}`);
    cy.get('textarea[name="content"]').type('Hi @Marcos please review');
    
    // Admin desactiva Marcos (timing: antes de POST lleague al backend)
    cy.task('deactivateUser', marcos.id); // En background
    
    cy.get('button').contains('Comentar').click();
    
    // Verify error
    cy.get('[data-error="INVALID_MENTION"]').should('be.visible');
    cy.contains('Usuario @Marcos no existe o está inactivo');
    
    // Verify comment NOT created
    const commentCount = await cy.task('getCommentCount', ticket.id);
    expect(commentCount).toBe(0);
  });
  
  it('Should handle NULL mention gracefully if constraint violated', async () => {
    // This tests backend robustness even if client validation bypassed
    const ticket = await createTicket();
    
    // Direct API call to bypass frontend validation
    const response = await request(app).post(`/api/tickets/${ticket.id}/comments`).send({
      content: '@nonexistent user',
      mentioned_user_ids: [9999] // Non-existent user ID
    });
    
    expect(response.status).toBe(400);
    expect(response.body.error).toContain('INVALID_MENTION');
  });
});
```

---

### **EC-CRÍTICO-3: 10 Usuarios Editan Mismo Ticket Simultáneamente (Concurrency Overload)**

**Descripción:**
Demo MVP con el equipo completo (10 usuarios). Todos abren el mismo ticket "Q4 Planning" y empiezan a editar different fields en paralelo (description, priority, etiqueta, asignado, etc). Sistema no tiene queue de writes. Cada PATCH sobrescribe anterior. Resultado: data loss, version conflict storm, 100+ HTTP 409s en 5 segundos.

**Escenario Detallado:**
```
T0:00 - Ticket inicialmente: version=1, priority=Medium, desc="Original"

T0:01 - 10 usuarios hacen PATCH simultáneamente:
  User1: PATCH /tickets/1 { priority: "High" }
  User2: PATCH /tickets/1 { desc: "Updated desc" }
  User3: PATCH /tickets/1 { etiqueta: "Feature" }
  User4: PATCH /tickets/1 { asignado: "Sofía" }
  User5: PATCH /tickets/1 { priority: "Urgent" } ← Mismo field como User1
  User6-10: (similar)
  
T0:05 - Backend recibe todos en paralelo:
  - User1: version=1, timestamp=T0:01 → SUCCESS (version→2)
  - User2: version=1, timestamp=T0:01 → SUCCESS (merge, version→3)
  - User3: version=1, timestamp=T0:01 → SUCCESS (merge, version→4)
  - User4: version=1, timestamp=T0:01 → SUCCESS (merge, version→5)
  - User5: version=1, timestamp=T0:01 → CONFLICT (same field as User1, but User1 won)
  - User6-10: CONFLICT (version mismatch)
  
Result:
  ✅ 5 cambios se aplican (merge exitoso)
  ❌ 5 cambios fallan (409 conflict)
  ❌ Usuarios reciben error, frustrados
  ❌ Database consistency OK pero UX pésimo
```

**Impacto:**
- ❌ 50% de edits fallan con 409 (user frustration)
- ❌ Usuarios no saben si cambio se guardó
- ❌ Necesitan recargar + reintentar manualmente
- ❌ Escalabilidad: no es viable para 100+ usuarios
- ❌ Email notification spam (si cada intento genera email)

| Criterio | Evaluación |
|----------|-----------|
| **Probabilidad** | 🟡 Media (2) — Solo en demos/test, no producción normal |
| **Impacto** | 🟠 Medio (2) — UX degradado, frustration, pero data es consistent |
| **Risk Score** | **4 (MAYOR)** |

#### Mitigación

**1. Client-side Optimistic Queueing**
```javascript
// Queue edits locally, send one at a time
class TicketEditQueue {
  constructor(ticketId) {
    this.ticketId = ticketId;
    this.queue = [];
    this.processing = false;
    this.currentVersion = 1;
  }
  
  async addEdit(changes) {
    this.queue.push({
      changes,
      timestamp: new Date(),
      attempts: 0
    });
    
    if (!this.processing) {
      this.processQueue();
    }
  }
  
  async processQueue() {
    this.processing = true;
    
    while (this.queue.length > 0) {
      const edit = this.queue.shift();
      
      try {
        const response = await fetch(`/api/tickets/${this.ticketId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            ...edit.changes,
            version: this.currentVersion,
            timestamp: edit.timestamp.toISOString()
          })
        });
        
        if (response.status === 200) {
          this.currentVersion = response.json().version;
          showSuccess('Cambio guardado');
        } else if (response.status === 409) {
          // Put back in queue for retry
          this.queue.unshift(edit);
          // Reload ticket
          await this.reloadTicket();
        }
      } catch (error) {
        edit.attempts++;
        if (edit.attempts < 3) {
          this.queue.unshift(edit); // Retry
        } else {
          showError('No pudimos guardar tu cambio');
        }
      }
      
      // Delay between requests (avoid hammer)
      await new Promise(r => setTimeout(r, 500));
    }
    
    this.processing = false;
  }
  
  async reloadTicket() {
    const response = await fetch(`/api/tickets/${this.ticketId}`);
    const ticket = await response.json();
    this.currentVersion = ticket.version;
    // Update UI
    updateTicketUI(ticket);
  }
}
```

**2. Backend Rate Limiting + Priority Queue**
```javascript
// Rate limit per user per ticket
const editRateLimiter = rateLimit({
  windowMs: 1000, // 1 second
  max: 1, // 1 edit per second per user
  keyGenerator: (req) => `ticket-${req.params.ticketId}-user-${req.user.id}`,
  skip: (req) => req.user.role === 'admin' // Admins bypass
});

app.patch('/tickets/:id', editRateLimiter, async (req, res) => {
  const ticketId = req.params.id;
  const incoming = req.body;
  
  // Add to priority queue
  await priorityQueue.add({
    ticketId,
    userId: req.user.id,
    changes: incoming,
    timestamp: new Date()
  }, {
    priority: incoming.version, // Higher version = higher priority (avoid stale edits)
    attempts: 0
  });
  
  // Return 202 Accepted (not 200)
  res.status(202).json({
    message: 'Tu cambio está en la cola',
    expected_delay_ms: priorityQueue.size * 100
  });
});

// Process queue serially
priorityQueue.process(async (job) => {
  const { ticketId, userId, changes, timestamp } = job.data;
  
  // ... validate version, apply merge, save
});
```

**3. Batch Edits API**
```javascript
// Allow multiple field changes in one request
POST /api/tickets/:id/batch-edit
{
  "edits": [
    { "field": "priority", "value": "High" },
    { "field": "descripcion", "value": "New desc" },
    { "field": "etiqueta", "value": "Feature" }
  ],
  "version": 1
}

// Backend merges all in one transaction
async function batchEdit(ticketId, edits, version) {
  const ticket = await Ticket.findById(ticketId);
  
  if (ticket.version !== version) {
    throw new ConflictError('VERSION_MISMATCH');
  }
  
  // Apply all edits atomically
  for (const edit of edits) {
    ticket[edit.field] = edit.value;
  }
  ticket.version++;
  await ticket.save();
  
  return ticket;
}
```

#### Test Case
```javascript
describe('EC-CRÍTICO-3: 10 Users Concurrent Edit', () => {
  it('Should handle 10 concurrent edits with merge', async () => {
    const ticket = await createTicket({
      id: 'ticket-001',
      priority: 'Medium',
      desc: 'Original',
      version: 1
    });
    
    // Simulate 10 concurrent edits
    const edits = [
      { field: 'priority', value: 'High' },
      { field: 'desc', value: 'Edit 2' },
      { field: 'etiqueta', value: 'Feature' },
      { field: 'asignado', value: 'Sofía' },
      { field: 'priority', value: 'Urgent' }, // Conflict with edit 1
      { field: 'estado', value: 'En Progreso' },
      { field: 'desc', value: 'Edit 7' }, // Conflict with edit 2
      { field: 'priority', value: 'Critical' }, // Conflict again
      { field: 'created_by', value: 'Admin' }, // Should fail (read-only)
      { field: 'etiqueta', value: 'Bug' } // Conflict with edit 3
    ];
    
    const responses = await Promise.all(
      edits.map((edit, idx) =>
        request(app).patch(`/api/tickets/${ticket.id}`).send({
          [edit.field]: edit.value,
          version: 1,
          timestamp: new Date().toISOString()
        }).catch(err => err.response)
      )
    );
    
    // Verify results
    const successes = responses.filter(r => r.status === 200).length;
    const conflicts = responses.filter(r => r.status === 409).length;
    
    expect(successes).toBeGreaterThan(0); // At least some succeed
    expect(conflicts).toBeGreaterThan(0); // Some conflict (expected)
    
    // Verify final state has best-of merge
    const finalTicket = await Ticket.findById(ticket.id);
    expect(finalTicket.version).toBe(successes + 1);
    // Verify at least some merges happened
    expect(finalTicket.priority).not.toBe('Medium'); // Changed
  });
});
```

---

### **EC-CRÍTICO-4: Email Service Cascading Failure (Sendgrid Down, Retry Spam)**

**Descripción:**
Sendgrid sufre outage 5xx. Mini Jira intenta enviar 100+ notificaciones (4 usuarios mencionados, asignados, cambios de estado). Sin límite de retry, backend genera 1000+ HTTP requests a Sendgrid en 30 segundos, aumentando load y creando memoria leak. Database se llena de retry records.

**Escenario Detallado:**
```
T0:00 - Sendgrid outage comienza (502 Bad Gateway)
        10 usuarios crean comentarios con menciones simultáneamente
        → Backend queue: 100+ notification jobs
        
T0:05 - Retry logic: exponential backoff (1s, 2s, 4s, 8s)
        Problem: No hay jitter (timing), todos retry al mismo tiempo
        → 100 requests hit Sendgrid at T=1s (hammer effect)
        → 100 more at T=2s
        → 100 more at T=4s
        ...
        
T0:30 - Sendgrid still down, but Mini Jira queue exploded
        Memory: 500MB+ (storing retry job data)
        CPU: 100% (processing retries)
        Disk: database has 1000+ failed_notifications records
        
T1:00 - Sendgrid recovers, but Mini Jira system is down
        Message queue crashed
        API timeout
        MVP unavailable (even though email service recovered)
```

**Impacto:**
- ❌ Cascading failure: email outage → Mini Jira outage
- ❌ Memory leak (retry records not cleaned)
- ❌ CPU/Disk exhaustion
- ❌ Users see timeout errors (not related to their actions)
- ❌ Takes 30+ min to recover (need manual restart)
- 🔥 **MVP becomes unavailable**

| Criterio | Evaluación |
|----------|-----------|
| **Probabilidad** | 🟠 Media (2) — Sendgrid outages happen (5-10/year) |
| **Impacto** | 🔴 Alto (3) — MVP completely down |
| **Risk Score** | **6 (CRÍTICO)** |

#### Mitigación

**1. Circuit Breaker Pattern**
```javascript
const CircuitBreaker = require('opossum');

const sendEmailBreaker = new CircuitBreaker(
  async (mailOptions) => {
    return await sendgrid.send(mailOptions);
  },
  {
    timeout: 3000, // 3s timeout
    errorThresholdPercentage: 50, // Open if 50% fail
    resetTimeout: 30000, // Try again after 30s
    name: 'sendgrid-email',
    healthCheckInterval: 5000,
    healthCheck: async () => {
      // Ping Sendgrid health endpoint
      const health = await pingHealthCheck();
      if (!health.ok) throw new Error('Health check failed');
    }
  }
);

sendEmailBreaker.fallback(async (mailOptions) => {
  // Fallback: store to local queue for retry later
  logger.warn('Sendgrid circuit open, queueing email for later');
  await LocalEmailQueue.add(mailOptions);
  return { queued: true };
});

sendEmailBreaker.on('open', () => {
  logger.error('ALERT: Sendgrid circuit breaker OPEN');
  // Notify ops
  alertOps('Email service unavailable');
});

sendEmailBreaker.on('halfOpen', () => {
  logger.info('Circuit breaker half-open, attempting recovery');
});
```

**2. Rate Limiting + Queue Backpressure**
```javascript
const emailQueue = new Bull('emails', {
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 2000
    },
    removeOnComplete: true,
    removeOnFail: { age: 3600 } // Remove failed jobs after 1hr
  }
});

// Concurrency: max 10 parallel emails (avoid hammer)
emailQueue.process(10, async (job) => {
  const { to, subject, content } = job.data;
  
  try {
    const result = await sendEmailBreaker.fire({
      to,
      subject,
      content
    });
    
    if (result.queued) {
      // Circuit open, added to local queue
      job.progress(50); // Don't retry automatically
    }
    
    return result;
  } catch (error) {
    // Circuit breaker will handle, just throw
    throw error;
  }
});

// Monitor queue health
emailQueue.on('failed', (job, error) => {
  logger.error(`Email job failed: ${job.id}`, error);
  
  if (job.attemptsMade >= job.opts.attempts) {
    // Max retries reached, log and move on
    alertOps('Email delivery abandoned', {
      to: job.data.to,
      subject: job.data.subject,
      error: error.message
    });
  }
});

// Backpressure: if queue > 1000 jobs, slow down acceptance
if (emailQueue.count() > 1000) {
  logger.warn('Email queue backlog > 1000, rejecting new notifications');
  return 503; // Service unavailable
}
```

**3. Graceful Degradation**
```javascript
async function notifyUserMention(userId, commentId, ticketId) {
  try {
    // Try sending email
    await sendEmailBreaker.fire({
      to: user.email,
      subject: `Te mencionaron en ticket ${ticketId}`,
      content: '...'
    });
  } catch (error) {
    logger.error('Email notification failed', error);
    
    // Fallback 1: Queue for retry
    try {
      await LocalEmailQueue.add({ userId, commentId });
      return { status: 'queued' };
    } catch (queueError) {
      // Fallback 2: Store in DB (in-app notification)
      try {
        await InAppNotification.create({
          userId,
          type: 'MENTION',
          ticketId,
          commentId,
          createdAt: new Date()
        });
        return { status: 'in_app_notification' };
      } catch (dbError) {
        // Fallback 3: Just log, don't crash
        logger.error('All notification methods failed', { userId, commentId });
        return { status: 'failed', will_retry: true };
      }
    }
  }
}
```

#### Test Case
```javascript
describe('EC-CRÍTICO-4: Email Service Outage', () => {
  it('Should handle Sendgrid outage without cascading failure', async () => {
    // Simulate Sendgrid outage
    nock('https://api.sendgrid.com')
      .post('/v3/mail/send')
      .times(100)
      .reply(502, { errors: [{ message: 'Service Unavailable' }] });
    
    // Create 100 comments with mentions
    const promises = Array(100).fill(null).map(() =>
      request(app).post(`/tickets/1/comments`).send({
        content: '@Marcos please review'
      })
    );
    
    const responses = await Promise.all(promises);
    
    // Verify comments created (not blocked by email service)
    const successComments = responses.filter(r => r.status === 201).length;
    expect(successComments).toBeGreaterThan(50); // Majority succeed
    
    // Verify circuit breaker activated
    expect(sendEmailBreaker.opened).toBe(true);
    
    // Verify no memory explosion
    const memoryUsage = process.memoryUsage().heapUsed / 1024 / 1024;
    expect(memoryUsage).toBeLessThan(500); // < 500MB
    
    // Simulate Sendgrid recovery
    nock('https://api.sendgrid.com')
      .post('/v3/mail/send')
      .reply(202, { message: 'success' });
    
    // Wait for circuit recovery attempt
    await new Promise(r => setTimeout(r, 35000));
    
    // Verify system recovered
    const recoveredResponse = await request(app).post(`/tickets/1/comments`).send({
      content: '@Roberto please review'
    });
    expect(recoveredResponse.status).toBe(201);
  });
});
```

---

### **EC-CRÍTICO-5: Admin User Desactivation During Dashboard Query (N+1 Query + Null Pointer)**

**Descripción:**
Dashboard metrics query incluye "Atribución por usuario (asignaciones activas)". Query:
```sql
SELECT assigned_to, COUNT(*) as count FROM tickets WHERE archived=false GROUP BY assigned_to
```
Si queremos usuarios inactivos, inner join a users tabla. Pero si admin desactiva usuario justo cuando query corre, DB devuelve NULL para assigned_to. Frontend intenta renderizar chart con punto null, crashes. O si hay N+1 query, cada ticket hace separate query a users, y 50 queries se vuelven 50,000 bajo load.

**Escenario Detallado:**
```
T0:00 - Dashboard query inicia:
  SELECT t.assigned_to, COUNT(*) as count
  FROM tickets t
  WHERE t.archived=false
  GROUP BY t.assigned_to
  
T0:05 - Admin desactiva Sofía (user_id=1)
        UPDATE users SET active=false WHERE id=1
        
T0:10 - Query completes, result:
  assigned_to | count
  -----------+------
  1           | 15   ← Sofía (still assigned but now inactive)
  2           | 10   ← Roberto
  3           | 12   ← Marcos
  
T0:12 - Frontend tries to render chart:
  chart.data = [
    { user: getUser(1), count: 15 }, // getUser(1) returns NULL
    { user: getUser(2), count: 10 },
    ...
  ]
  
  chart.render() crashes because:
  - trying to access user.name on NULL
  - series data has NaN
  - legend has undefined values
  
Result:
  ❌ Dashboard page crashes
  ❌ Error: "Cannot read property 'name' of null"
  ❌ Metrics unavailable
  ❌ Management can't see KPIs
```

**Alternative Issue - N+1 Query:**
```
T0:00 - Dashboard loads metrics
  Query 1: SELECT * FROM tickets (50 tickets) → 10ms
  Query 2-51: FOR EACH ticket:
    SELECT * FROM users WHERE id={assigned_to} → 10ms × 50
  
  Total: 50 × 10ms = 500ms (instead of 1 efficient join)
  
Under load (100 concurrent users):
  50 × 100 = 5000 queries/sec
  Database CPU 100%, connections exhausted
  Timeout: "DATABASE_CONNECTION_LIMIT_EXCEEDED"
```

**Impacto:**
- ❌ Dashboard crashes on desactivation
- ❌ Metrics unavailable (missing KPIs for management)
- ❌ Or N+1 query → database overload
- ❌ Performance degrades under concurrent access
- ❌ MVP sold on "dashboard metrics" but they don't work reliably

| Criterio | Evaluación |
|----------|-----------|
| **Probabilidad** | 🟡 Media (2) — Not common but possible during onboarding/offboarding |
| **Impacto** | 🟠 Medio (2) — Dashboard temporarily unavailable, but no data loss |
| **Risk Score** | **4 (MAYOR)** |

#### Mitigación

**1. Efficient Query (JOIN + Nullable)**
```javascript
// Good: Single query with LEFT JOIN
const metrics = await db.query(`
  SELECT 
    u.id,
    u.username,
    u.email,
    COUNT(t.id) as active_count,
    COUNT(CASE WHEN t.archived=true THEN 1 END) as archived_count,
    MAX(t.updated_at) as last_activity
  FROM users u
  LEFT JOIN tickets t ON t.assigned_to = u.id
  WHERE u.active = true OR COUNT(t.id) > 0 -- Include inactive if they have tickets
  GROUP BY u.id, u.username, u.email
  ORDER BY active_count DESC
`);

// Result:
// {
//   id: 1,
//   username: "Sofía",
//   email: "sofía@company.com",
//   active_count: 15,
//   archived_count: 5,
//   last_activity: "2024-10-24T14:00:00Z"
// }
```

**2. Null-Safe Frontend Rendering**
```javascript
function renderMetricsChart(data) {
  const chartData = data
    .filter(item => item && item.username) // Remove nulls
    .map(item => ({
      name: item.username || 'Unknown User',
      count: item.active_count || 0
    }));
  
  if (chartData.length === 0) {
    return <div>No metrics available</div>;
  }
  
  return (
    <BarChart data={chartData}>
      <Bar dataKey="count" fill="#8884d8" />
      <XAxis dataKey="name" />
      <YAxis />
    </BarChart>
  );
}
```

**3. Caching + Invalidation**
```javascript
class MetricsCache {
  constructor() {
    this.cache = null;
    this.lastUpdated = null;
    this.ttl = 60000; // 60s cache
  }
  
  async getMetrics() {
    const now = Date.now();
    
    // Return cache if fresh
    if (this.cache && (now - this.lastUpdated) < this.ttl) {
      return this.cache;
    }
    
    // Fetch fresh
    this.cache = await this._fetchMetrics();
    this.lastUpdated = now;
    return this.cache;
  }
  
  invalidate() {
    // Called when user created/updated/deactivated
    this.cache = null;
    this.lastUpdated = null;
  }
  
  private async _fetchMetrics() {
    return await db.query(/* efficient query above */);
  }
}

// Invalidate on user changes
app.patch('/users/:id', async (req, res) => {
  await User.update(req.params.id, req.body);
  metricsCache.invalidate(); // Clear cache
  res.json({ success: true });
});
```

**4. Database Indexing**
```sql
-- Create indexes to optimize query
CREATE INDEX idx_tickets_assigned_to ON tickets(assigned_to) WHERE archived=false;
CREATE INDEX idx_tickets_archived ON tickets(archived);
CREATE INDEX idx_users_active ON users(active);

-- Analyze query plan
EXPLAIN ANALYZE
SELECT 
  u.id, u.username,
  COUNT(t.id) as count
FROM users u
LEFT JOIN tickets t ON t.assigned_to = u.id
WHERE u.active = true
GROUP BY u.id, u.username;
```

#### Test Case
```javascript
describe('EC-CRÍTICO-5: Dashboard Metrics with Inactive Users', () => {
  it('Should handle user deactivation during dashboard query', async () => {
    // Setup
    const sofía = await createUser({ username: 'Sofía', active: true });
    const tickets = await createTickets(15, { assigned_to: sofía.id });
    
    // Start dashboard query
    const queryPromise = request(app).get('/api/metrics');
    
    // Deactivate user mid-query (timing)
    await new Promise(r => setTimeout(r, 10));
    await deactivateUser(sofía.id);
    
    const response = await queryPromise;
    
    // Verify response is valid
    expect(response.status).toBe(200);
    expect(response.body).toBeDefined();
    
    // Verify no nulls in chart data
    const chartData = response.body.assignedByUser;
    expect(chartData).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          username: expect.any(String),
          count: expect.any(Number)
        })
      ])
    );
    
    // Frontend should not crash
    cy.visit('http://localhost:3000/dashboard');
    cy.get('[data-chart="assigned-by-user"]').should('be.visible');
    cy.get('[data-chart="assigned-by-user"] canvas').should('be.visible');
  });
  
  it('Should avoid N+1 query problem', async () => {
    // Create 100 tickets
    await createBulkTickets(100);
    
    // Monitor queries
    const queryLog = [];
    db.on('query', (query) => queryLog.push(query));
    
    // Fetch metrics
    const response = await request(app).get('/api/metrics');
    
    // Should be ~5 queries max (not 100+)
    expect(queryLog.length).toBeLessThan(10);
    
    // Verify performance
    expect(response.body.query_time_ms).toBeLessThan(200);
  });
});
```

---

## 📊 Risk Matrix Summary

### Tabla Consolidada

| Rango | Risk | EC ID | Descripción | Probabilidad | Impacto | Score | Status | Owner |
|-------|------|-------|---|---|---|---|---|---|
| **CRÍTICO** | 🔴 | EC-C1 | Network timeout + version conflict | Media (2) | Alto (3) | **6** | 🟥 MUST FIX | Backend |
| **CRÍTICO** | 🔴 | EC-C2 | Null mention + user deactivation | Media (2) | Alto (3) | **6** | 🟥 MUST FIX | Backend |
| **CRÍTICO** | 🔴 | EC-C4 | Email service cascading failure | Media (2) | Alto (3) | **6** | 🟥 MUST FIX | DevOps |
| **MAYOR** | 🟠 | EC-C3 | 10 concurrent edits, 50% failures | Media (2) | Medio (2) | **4** | 🟨 FIX BEFORE LAUNCH | Backend |
| **MAYOR** | 🟠 | EC-C5 | Dashboard crash + N+1 query | Media (2) | Medio (2) | **4** | 🟨 FIX BEFORE LAUNCH | Backend + Frontend |

### Risk Heatmap Visual

```
        ALTO (3)
        ▓▓▓▓▓▓▓▓▓▓
MEDIO (2)  EC-C3  EC-C5  EC-C1  EC-C2  EC-C4
        ▓▓▓▓▓▓▓▓▓▓
BAJO (1)
        ▓▓▓▓▓▓▓▓▓▓
        BAJA    MEDIA    ALTA
      PROBABILIDAD
```

---

## ✅ Acción Requerida

### Pre-MVP (Week 1-2)
- [x] Fix EC-C1: Implement optimistic UI + retry with backoff
- [x] Fix EC-C2: Add DB constraints + transaction validation
- [x] Fix EC-C4: Implement circuit breaker + graceful degradation
- [x] Fix EC-C3: Implement client queue + rate limiting
- [x] Fix EC-C5: Use efficient SQL + caching + validation

### During Testing (Week 2)
- [ ] Unit test all mitigations
- [ ] Load test with concurrent users
- [ ] Chaos engineering: simulate failures

### Pre-Launch (Week 3)
- [ ] Verify all mitigations in production-like environment
- [ ] Monitor error rates in staging
- [ ] Create runbooks for each scenario
- [ ] Notify ops team of potential issues

---

## 📞 Escalation Matrix

| Edge Case | If P(failure) > 20% | Then Action | Owner |
|-----------|---|---|---|
| EC-C1 | Network drops frequent | Implement offline mode | Frontend Lead |
| EC-C2 | Mentions fail > 1% | Add manual retry UI | Backend Lead |
| EC-C4 | Email uptime < 99% | Switch to backup provider | Ops Lead |
| EC-C3 | Concurrency fails > 5% | Add pessimistic locking | DB Admin |
| EC-C5 | Dashboard timeout > 10% | Implement async metrics | Backend Lead |

---

**Risk Analysis Version:** 1.0  
**Status:** ✅ READY FOR MITIGATION IMPLEMENTATION  
**Aprobado por:** Tech Lead + QA Lead  
**Próxima revisión:** Week 2 (post-implementation)
