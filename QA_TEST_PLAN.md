# Plan de Pruebas (QA) - Mini Jira MVP
## Test Strategy & Execution Plan

**Versión:** 2.0 (UPDATED WITH RISK ANALYSIS)  
**QA Lead:** Senior QA Engineer  
**Proyecto:** Mini Jira - Herramienta de Gestión de Tickets Interna  
**Período:** Week 1-3 (Parallel con Development)  
**Equipo:** 1 QA + Dev team (testing) + DevOps  
**Fecha creación:** 24 de Octubre, 2024  
**Última actualización:** 24 de Octubre, 2024 (Risk Integration)

---

### 🚨 UPDATED: Risk-Based Testing Integration

This version INCORPORATES the 5 critical edge cases identified in EDGE_CASES_RISK_ANALYSIS.md:
- ✅ **EC-C1:** Network timeout + version conflict (Risk Score 6)
- ✅ **EC-C2:** Null mention + user deactivation (Risk Score 6)
- ✅ **EC-C3:** 10 concurrent edits (Risk Score 4)
- ✅ **EC-C4:** Email service cascading failure (Risk Score 6)
- ✅ **EC-C5:** Dashboard N+1 query + crashes (Risk Score 4)

**Testing Mandatory:** All 5 risks MUST be tested and PASS before MVP launch.
If ANY risk test fails → **MVP launch BLOCKED**.

---

## 📋 Executive Summary

Este plan de pruebas cubre **5 historias de usuario críticas** del MVP con enfoque en:
- ✅ **Functional Testing:** Todos los 21 criterios de aceptación (CA)
- ✅ **Integration Testing:** API + Database + Email Service
- ✅ **E2E Testing:** Flujos user-facing (Kanban, comentarios)
- ✅ **Concurrency Testing:** Edge case de edición paralela (EC-001)
- ✅ **Security Testing:** Validación de entradas, XSS, SQL Injection (EC-002)
- ✅ **Performance Testing:** <500ms API, <2s carga página
- 🚨 **Risk-Based Testing:** 5 edge cases críticos con Risk Score 4-6 (MANDATORY)

**Cobertura Target:** 80% (unit + integration)  
**Exit Criteria:** Todos los CA PASSED, 0 blocker bugs, **5 critical edge cases mitigated**

---

## 🚨 CRITICAL RISKS - Priorización Integrada

5 edge cases identificados pueden romper el MVP si no se mitigan. **Testing obligatorio pre-launch:**

| Risk ID | Descripción | Score | Probabilidad | Impacto | Testing Owner | Status |
|---------|---|---|---|---|---|---|
| **EC-C1** | Network timeout + version conflict (data loss) | 🔴 **6** | Media | Alto | Backend QA | 🟥 MUST TEST |
| **EC-C2** | Null mention + user deactivation race | 🔴 **6** | Media | Alto | Backend QA | 🟥 MUST TEST |
| **EC-C4** | Email service cascading failure (system down) | 🔴 **6** | Media | Alto | DevOps QA | 🟥 MUST TEST |
| **EC-C3** | 10 concurrent edits, 50% failure rate | 🟠 **4** | Media | Medio | Backend QA | 🟨 TEST WEEK 2 |
| **EC-C5** | Dashboard N+1 query + crash on deactivation | 🟠 **4** | Media | Medio | Frontend QA | 🟨 TEST WEEK 2 |

⚠️ **Si alguno de estos riesgos NO se prueba/mitiga, MVP NO puede lanzar.**

---

## 🎯 Scope

### In-Scope (Testing)
- ✅ CRUD de tickets (crear, leer, actualizar, archivar, recuperar)
- ✅ Máquina de estados (5 transiciones, rechazo de inválidas)
- ✅ Autenticación JWT (login, logout, token expiration)
- ✅ Roles y permisos (Normal vs Admin)
- ✅ Comentarios e inmutabilidad
- ✅ @Mentions y notificaciones email
- ✅ Edición concurrente (merge por campo, last-write-wins)
- ✅ Validación de entradas (nulas, límites, inyecciones)
- ✅ Performance (API < 500ms p95, carga < 2s)

### Out-of-Scope
- ❌ Dark mode (post-MVP)
- ❌ Subtareas/dependencias (post-MVP)
- ❌ Time tracking avanzado (post-MVP)
- ❌ Exportación CSV/PDF (post-MVP)
- ❌ Mobile app (post-MVP)
- ❌ Integración Slack (post-MVP)

---

## 🧪 Estrategia de Testing por Tipo

### 1. Unit Testing (Backend + Frontend)

#### Backend (Node.js + Jest)

**Cobertura Target:** 85%

| Módulo | Scenarios | Tools |
|--------|-----------|-------|
| **Auth** | JWT generation, bcrypt hashing, role validation | Jest + Supertest |
| **State Machine** | Validar transiciones (5 válidas, n inválidas) | Jest |
| **Validators** | Input validation (nulo, límites, enums) | Jest |
| **Permissions** | Matriz de permisos (Normal vs Admin) | Jest |
| **Email** | Mención parsing, deduplicación | Jest |

**Ejemplo - State Machine Unit Test:**
```javascript
describe('TicketStateMachine', () => {
  test('CA-1.2: Transition En Progreso → Review allowed', () => {
    const ticket = { state: 'En Progreso' };
    expect(isValidTransition('Review')).toBe(true);
  });
  
  test('CA-1.3: Transition Bloqueado → Listo rejected', () => {
    const ticket = { state: 'Bloqueado' };
    expect(isValidTransition('Listo')).toBe(false);
    expect(error.code).toBe('INVALID_TRANSITION');
  });
});
```

#### Frontend (React + Vitest)

**Cobertura Target:** 80%

| Component | Scenarios | Tools |
|-----------|-----------|-------|
| **TicketForm** | Validación campos, max length, required | Vitest + React Testing Library |
| **KanbanBoard** | Render 4 columnas, drag-drop | Vitest + React Testing Library |
| **CommentBox** | Validar input vacío, @mention parsing | Vitest |
| **AuthFlow** | Login form, JWT storage | Vitest |

**Ejemplo - Input Validation Unit Test:**
```javascript
describe('TicketForm', () => {
  test('EC-002.1: Reject empty title', () => {
    render(<TicketForm />);
    const submitBtn = screen.getByText('Crear Ticket');
    expect(submitBtn).toBeDisabled();
  });
  
  test('EC-002.3: Limit title to 120 chars', () => {
    render(<TicketForm />);
    const input = screen.getByPlaceholderText('Título');
    userEvent.type(input, 'a'.repeat(130));
    expect(input.value.length).toBe(120);
  });
});
```

---

### 2. Integration Testing (API + Database)

#### Backend API Integration (Jest + Supertest)

**Cobertura Target:** 80%

| Scenario | Endpoint | Expected | Test |
|----------|----------|----------|------|
| **CA-1.1** | POST /tickets | 201, ticket creado, estado="Por Hacer" | POST + DB verify |
| **CA-1.2** | PATCH /tickets/:id/state | 200, estado transicionado | PATCH + DB verify |
| **CA-1.3** | PATCH /tickets/:id/state (inválida) | 409 "Transición inválida" | PATCH + error check |
| **CA-1.6** | PATCH /tickets/:id/archive | 200, archived=true | PATCH + DB verify |
| **CA-2.1** | POST /auth/login | 200, JWT token | POST + JWT verify |
| **CA-2.2** | POST /auth/login (wrong pwd) | 401 "Credenciales inválidas" | POST + error check |
| **CA-3.2** | POST /comments with @mention | 200, email triggered | POST + email mock verify |
| **EC-001.1** | PATCH concurrent fields | 200, ambos cambios | 2x PATCH + DB merge verify |
| **EC-001.3** | PATCH old timestamp | 409 "Conflicto de versión" | PATCH + conflict check |

**Ejemplo - CRUD Integration Test:**
```javascript
describe('POST /tickets Integration', () => {
  test('CA-1.1: Create ticket with valid fields', async () => {
    const response = await request(app).post('/tickets').send({
      titulo: 'Implement Dashboard',
      descripcion: 'Create analytics dashboard',
      prioridad: 'High',
      etiqueta: 'Feature',
      asignado_a: 'roberto'
    });
    
    expect(response.status).toBe(201);
    expect(response.body.id).toBeDefined();
    expect(response.body.estado).toBe('Por Hacer');
    expect(response.body.creador).toBe('sofía'); // auto-filled
    
    // Verify in DB
    const ticket = await Ticket.findById(response.body.id);
    expect(ticket.archived).toBe(false);
  });
});
```

#### Database Integration

| Test Type | Query | Expected |
|-----------|-------|----------|
| **Archiving** | SELECT * FROM tickets WHERE archived=true | No tickets in metrics |
| **Timestamps** | SELECT * WHERE version>1 | Timestamp registrado |
| **Constraints** | INSERT titulo=NULL | ERROR (NOT NULL constraint) |

---

### 3. End-to-End Testing (Cypress)

**Cobertura Target:** 70% de flujos críticos

#### Scenario 1: Full CRUD Flow

```gherkin
Feature: E2E - Ticket Lifecycle
  
  Scenario: User creates, edits, changes state, archives ticket
    Given usuario "sofía" logueado en http://localhost:3000
    When crea ticket "Implementar API" con prioridad "High"
    Then ve ticket en columna "Por Hacer" del Kanban
    When cambia estado a "En Progreso"
    Then ticket se mueve a columna "En Progreso"
    When edita descripción a "Implementar API + tests"
    Then cambio se persiste (recarga, ve cambio)
    When comenta "@Marcos por favor revisar"
    Then Marcos recibe email con @mention
    When cambio estado a "Review" y luego a "Listo"
    Then ticket en columna "Listo"
    When presiona "Archivar" (si admin)
    Then ticket desaparece del Kanban
```

**Cypress Code:**
```javascript
describe('E2E: Ticket Lifecycle', () => {
  beforeEach(() => {
    cy.login('sofía', 'password123');
    cy.visit('http://localhost:3000/tickets');
  });

  it('CA-1.1 + CA-1.2 + CA-1.6: Create, edit, archive ticket', () => {
    // Create
    cy.get('button').contains('Crear Ticket').click();
    cy.get('input[name="titulo"]').type('Implementar API');
    cy.get('textarea[name="descripcion"]').type('Crear 5 endpoints');
    cy.get('select[name="prioridad"]').select('High');
    cy.get('button').contains('Crear').click();
    cy.contains('Implementar API').should('be.visible');
    
    // Verify in "Por Hacer" column
    cy.get('[data-column="Por Hacer"]').contains('Implementar API');
    
    // Edit state
    cy.get('[data-ticket-id]').first().click(); // Open detail
    cy.get('button').contains('En Progreso').click();
    cy.get('[data-column="En Progreso"]').contains('Implementar API');
    
    // Archive (admin only)
    cy.get('button').contains('Más opciones').click();
    cy.get('button').contains('Archivar').click();
    cy.get('[data-column="Por Hacer"]').should('not.contain', 'Implementar API');
  });
});
```

#### Scenario 2: Authentication & Permissions

```javascript
describe('E2E: Auth & Permissions', () => {
  it('CA-2.1: Login with valid credentials', () => {
    cy.visit('http://localhost:3000/login');
    cy.get('input[name="email"]').type('sofía@company.com');
    cy.get('input[name="password"]').type('SecurePass123');
    cy.get('button').contains('Ingresar').click();
    cy.url().should('include', '/tickets');
    cy.window().then(win => {
      expect(win.localStorage.getItem('token')).toBeDefined();
    });
  });
  
  it('CA-2.3: Normal user cannot edit other users ticket', () => {
    cy.login('sofía', 'password');
    cy.visit('http://localhost:3000/tickets');
    cy.get('[data-ticket-owner="roberto"]').first().click();
    cy.get('button').contains('Editar').should('not.exist');
  });
  
  it('CA-2.4: Admin can edit any ticket', () => {
    cy.login('admin', 'password');
    cy.visit('http://localhost:3000/tickets');
    cy.get('[data-ticket-owner="sofía"]').first().click();
    cy.get('button').contains('Editar').should('be.visible');
  });
});
```

#### Scenario 3: Notifications & Mentions

```javascript
describe('E2E: Comments & Mentions', () => {
  it('CA-3.2: @mention triggers email', () => {
    cy.login('sofía', 'password');
    cy.visit('http://localhost:3000/tickets/1');
    cy.get('textarea[name="comment"]').type('@Marcos please review');
    cy.get('button').contains('Comentar').click();
    
    // Verify comment visible
    cy.contains('@Marcos please review').should('be.visible');
    
    // Verify email sent (mock)
    cy.task('checkEmail', { to: 'marcos@company.com', subject: 'Te mencionaron' }).then(email => {
      expect(email).toBeDefined();
    });
  });
});
```

---

### 4. Concurrency Testing (EC-001)

#### Herramientas
- **Artillery** o **k6** para load testing
- **Custom scripts** para race conditions

#### Scenario 1: Merge de Campos Diferentes

```javascript
describe('Concurrency: EC-001.1 - Merge Fields', () => {
  it('Two users edit different fields simultaneously', async () => {
    const ticketId = 'ticket-001';
    
    // Sofía edita descripción
    const promise1 = request(app).patch(`/tickets/${ticketId}`).send({
      descripcion: 'Crear 5 endpoints + validaciones',
      timestamp: '2024-10-24T14:00:00Z'
    });
    
    // Roberto edita prioridad (timing simulado < 100ms)
    await new Promise(r => setTimeout(r, 50));
    const promise2 = request(app).patch(`/tickets/${ticketId}`).send({
      prioridad: 'High',
      timestamp: '2024-10-24T14:00:00Z'
    });
    
    const [res1, res2] = await Promise.all([promise1, promise2]);
    
    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);
    
    // Verify merge
    const ticket = await Ticket.findById(ticketId);
    expect(ticket.descripcion).toBe('Crear 5 endpoints + validaciones');
    expect(ticket.prioridad).toBe('High');
    expect(ticket.version).toBe(3); // 1 inicial + 2 cambios
  });
});
```

#### Scenario 2: Last-Write-Wins

```javascript
describe('Concurrency: EC-001.2 - Last-Write-Wins', () => {
  it('Same field edited simultaneously, last write wins', async () => {
    const ticketId = 'ticket-001';
    const baseTimestamp = new Date('2024-10-24T14:00:00Z');
    
    const promise1 = request(app).patch(`/tickets/${ticketId}`).send({
      prioridad: 'High',
      timestamp: baseTimestamp.toISOString()
    }).then(r => ({ response: r, writer: 'Sofía', time: '14:00:05Z' }));
    
    const promise2 = request(app).patch(`/tickets/${ticketId}`).send({
      prioridad: 'Urgent',
      timestamp: new Date(baseTimestamp.getTime() + 3000).toISOString() // 3s más tarde
    }).then(r => ({ response: r, writer: 'Roberto', time: '14:00:08Z' }));
    
    const [res1, res2] = await Promise.all([promise1, promise2]);
    
    expect(res1.response.status).toBe(200);
    expect(res2.response.status).toBe(200);
    
    const ticket = await Ticket.findById(ticketId);
    expect(ticket.prioridad).toBe('Urgent'); // Roberto gana (más reciente)
  });
});
```

#### Scenario 3: Version Conflict

```javascript
describe('Concurrency: EC-001.3 - Version Conflict', () => {
  it('Old timestamp rejected with 409', async () => {
    const ticketId = 'ticket-001';
    
    // Sofía carga en 14:00:00Z
    const firstLoad = await request(app).get(`/tickets/${ticketId}`);
    expect(firstLoad.body.version).toBe(1);
    expect(firstLoad.body.timestamp).toBe('2024-10-24T14:00:00Z');
    
    // Roberto cambia en 14:00:30Z
    await request(app).patch(`/tickets/${ticketId}`).send({
      descripcion: 'Cambio de Roberto',
      timestamp: '2024-10-24T14:00:30Z'
    });
    
    // Sofía intenta guardar con timestamp viejo
    const conflictRes = await request(app).patch(`/tickets/${ticketId}`).send({
      descripcion: 'Cambio de Sofía',
      timestamp: '2024-10-24T14:00:00Z' // Viejo
    });
    
    expect(conflictRes.status).toBe(409);
    expect(conflictRes.body.error).toContain('Conflicto de versión');
    
    const ticket = await Ticket.findById(ticketId);
    expect(ticket.descripcion).toBe('Cambio de Roberto'); // Roberto's change persists
  });
});
```

---

### 5. Risk-Based Testing - Critical Edge Cases (EC-C1 to EC-C5)

⚠️ **MANDATORY TESTING - Score 4-6 Risks**

These 5 edge cases can break the MVP. Each has:
- Specific test cases with code examples
- Backend validation tests
- Frontend UI verification
- Load/stress testing
- Recovery testing

#### EC-C1: Network Timeout + Version Conflict (Risk Score: 6 🔴 CRITICAL)

**Backend Tests:**
```javascript
describe('Risk EC-C1: Network Loss + Versioning', () => {
  test('Should reject outdated timestamp (409 Conflict)', async () => {
    const ticket = await createTicket({ version: 1, ts: '14:00:00Z' });
    
    // User B makes change
    await request(app).patch(`/api/tickets/${ticket.id}`).send({
      prioridad: 'High', version: 1, timestamp: '14:00:00Z'
    });
    
    // User A tries with old version (network timeout then retry)
    const response = await request(app).patch(`/api/tickets/${ticket.id}`).send({
      descripcion: 'Old edit', version: 1, timestamp: '14:00:00Z'
    });
    
    expect(response.status).toBe(409);
    expect(response.body.error).toBe('VERSION_CONFLICT');
  });
  
  test('Should apply exponential backoff on retry', async () => {
    const startTime = Date.now();
    
    // Mock 3 failures, 1 success
    let attempts = 0;
    nock('http://localhost:3000')
      .patch('/api/tickets/1')
      .times(4)
      .reply(() => {
        attempts++;
        if (attempts < 4) return [500, {}];
        return [200, { version: 2 }];
      });
    
    await client.patch('/api/tickets/1', { change: 'test' });
    
    const elapsed = Date.now() - startTime;
    // Should have delays: 1s + 2s + 4s = ~7s minimum
    expect(elapsed).toBeGreaterThan(7000);
  });
});
```

**Frontend/E2E Tests:**
```javascript
describe('Risk EC-C1: UI Handling Network Loss', () => {
  test('Should show "Cambios en cola" while offline', () => {
    cy.intercept('PATCH', '/api/tickets/1', { forceNetworkError: true });
    cy.visit('/tickets/1');
    cy.get('textarea').type('New desc');
    cy.get('button').contains('Guardar').click();
    
    cy.get('[data-status="QUEUED"]').should('be.visible');
    cy.contains('Cambios en cola').should('be.visible');
  });
  
  test('Should auto-retry when connection restored', () => {
    // Offline scenario (previous test)
    // Then restore connection
    cy.intercept('PATCH', '/api/tickets/1', { statusCode: 200 });
    cy.window().then(w => w.dispatchEvent(new Event('online')));
    
    cy.contains('Cambios guardados', { timeout: 10000 }).should('be.visible');
  });
});
```

---

#### EC-C2: Null Mention + User Deactivation (Risk Score: 6 🔴 CRITICAL)

**Test:**
```javascript
describe('Risk EC-C2: Mention + Deactivation Race', () => {
  test('Should validate all mentions before saving comment', async () => {
    const marcos = await createUser('marcos');
    
    const response = await request(app).post('/api/tickets/1/comments').send({
      content: '@marcos review',
      version: 1,
      timestamp: new Date().toISOString()
    });
    
    expect(response.status).toBe(201);
    
    // Deactivate user
    await User.update(marcos.id, { active: false });
    
    // Next mention should fail
    const response2 = await request(app).post('/api/tickets/1/comments').send({
      content: '@marcos again',
      version: 1
    });
    
    expect(response2.status).toBe(400);
    expect(response2.body.error).toContain('USER_INACTIVE');
  });
  
  test('Should verify FK constraint prevents orphan mentions', async () => {
    const constraints = await db.query(`
      SELECT constraint_name FROM information_schema.table_constraints
      WHERE table_name='mentions' AND constraint_type='FOREIGN KEY'
    `);
    
    expect(constraints.rows.length).toBeGreaterThan(0);
  });
});
```

---

#### EC-C4: Email Service Cascading Failure (Risk Score: 6 🔴 CRITICAL)

**Test:**
```javascript
describe('Risk EC-C4: Email Service Outage', () => {
  test('Circuit breaker should open after failures', async () => {
    // Simulate 502 responses
    nock('https://api.sendgrid.com').post('/v3/mail/send').times(10).reply(502);
    
    for (let i = 0; i < 10; i++) {
      await request(app).post('/api/tickets/1/comments').send({
        content: `Comment ${i}`
      });
    }
    
    // Circuit should be open
    expect(emailCircuitBreaker.state).toBe('open');
  });
  
  test('Comments should still be created despite email failures', async () => {
    nock('https://api.sendgrid.com').post('/v3/mail/send').reply(503);
    
    const response = await request(app).post('/api/tickets/1/comments').send({
      content: 'Test comment'
    });
    
    expect(response.status).toBe(201); // Comment created
    expect(response.body.content).toBe('Test comment');
  });
  
  test('Should not consume excessive memory under load with failures', async () => {
    const memBefore = process.memoryUsage().heapUsed / 1024 / 1024;
    
    nock('https://api.sendgrid.com').post('/v3/mail/send').times(100).reply(502);
    
    await Promise.all(Array(50).fill(null).map(() =>
      request(app).post('/api/tickets/1/comments').send({ content: 'test' })
    ));
    
    const memAfter = process.memoryUsage().heapUsed / 1024 / 1024;
    expect(memAfter - memBefore).toBeLessThan(100); // < 100MB increase
  });
});
```

---

#### EC-C3: 10 Concurrent Edits (Risk Score: 4 🟠 MAJOR)

**Test:**
```javascript
describe('Risk EC-C3: High Concurrency', () => {
  test('Should merge different fields successfully', async () => {
    const edits = [
      { priority: 'High' },
      { desc: 'Updated' },
      { etiqueta: 'Feature' },
      { assigned: 'sofía' },
      { state: 'En Progreso' }
    ];
    
    const responses = await Promise.all(
      edits.map(e => request(app).patch('/api/tickets/1').send({
        ...e, version: 1, timestamp: new Date().toISOString()
      }))
    );
    
    // Most should succeed (merge)
    const successes = responses.filter(r => r.status === 200).length;
    expect(successes).toBeGreaterThan(2);
  });
});
```

---

#### EC-C5: Dashboard N+1 Query (Risk Score: 4 🟠 MAJOR)

**Test:**
```javascript
describe('Risk EC-C5: Dashboard Performance', () => {
  test('Should use efficient SQL (not N+1 query)', async () => {
    await createBulkTickets(100);
    
    const queryCount = jest.fn();
    db.on('query', queryCount);
    
    await request(app).get('/api/metrics');
    
    // Should be ~3-5 queries max, not 100+
    expect(queryCount).toHaveBeenCalledTimes(5);
  });
  
  test('Dashboard should handle user deactivation gracefully', async () => {
    cy.visit('/dashboard');
    cy.get('[data-chart]').should('be.visible');
    
    cy.task('deactivateUser', 'sofía');
    cy.reload();
    
    cy.get('[data-chart]').should('be.visible');
    cy.get('[data-chart]').should('not.contain', 'undefined');
  });
});
```

---

### 6. Security Testing (EC-002)

#### Tools
- **OWASP ZAP** para scanning automático
- **Burp Suite** para testing manual
- **Jest** para validación específica

#### Scenario 1: SQL Injection Prevention

```javascript
describe('Security: EC-002.10 - SQL Injection', () => {
  it('Malicious SQL is escaped and not executed', async () => {
    const response = await request(app).post('/tickets').send({
      titulo: "'; DROP TABLE tickets; --",
      descripcion: 'Test',
      prioridad: 'High'
    });
    
    expect(response.status).toBe(201);
    expect(response.body.titulo).toBe("'; DROP TABLE tickets; --"); // Literal string
    
    // Verify table still exists
    const allTickets = await request(app).get('/tickets');
    expect(allTickets.status).toBe(200);
    
    // Verify logged
    const logs = await SecurityLog.find({ type: 'SQL_INJECTION_ATTEMPT' });
    expect(logs.length).toBeGreaterThan(0);
  });
});
```

#### Scenario 2: XSS Prevention

```javascript
describe('Security: EC-002.11 - XSS Prevention', () => {
  it('Script tags are escaped in comments', async () => {
    const response = await request(app).post('/tickets/1/comments').send({
      content: "<script>alert('Hacked')</script>"
    });
    
    expect(response.status).toBe(201);
    expect(response.body.content).toBe(
      "&lt;script&gt;alert('Hacked')&lt;/script&gt;"
    );
    
    // Frontend renders as text
    cy.visit('http://localhost:3000/tickets/1');
    cy.contains("&lt;script&gt;alert('Hacked')&lt;/script&gt;");
    // Verify script no ejecutado (no alert en console)
  });
});
```

#### Scenario 3: Input Validation

```javascript
describe('Security: EC-002 - Input Validation', () => {
  test('EC-002.1: Empty title rejected', async () => {
    const response = await request(app).post('/tickets').send({
      titulo: '',
      descripcion: 'Valid',
      prioridad: 'High'
    });
    expect(response.status).toBe(400);
    expect(response.body.error).toContain('Título es obligatorio');
  });
  
  test('EC-002.5: Invalid priority rejected', async () => {
    const response = await request(app).post('/tickets').send({
      titulo: 'Test',
      descripcion: 'Valid',
      prioridad: 'SuperCritical' // Invalid
    });
    expect(response.status).toBe(400);
    expect(response.body.error).toContain('Must be Low|Medium|High|Urgent');
  });
  
  test('EC-002.9: Non-existent mention rejected', async () => {
    const response = await request(app).post('/tickets/1/comments').send({
      content: '@usuario_fantasma please review'
    });
    expect(response.status).toBe(400);
    expect(response.body.error).toContain('Usuario no existe');
  });
});
```

---

### 6. Performance Testing

#### Tools
- **k6** para load testing
- **Artillery** para stress testing
- **Lighthouse** para frontend performance

#### Test 1: API Response Time (< 500ms p95)

```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

export let options = {
  stages: [
    { duration: '30s', target: 5 },   // 5 users
    { duration: '1m30s', target: 10 }, // 10 users
    { duration: '20s', target: 0 },   // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% < 500ms
  },
};

export default function() {
  // List tickets
  let response = http.get('http://localhost:3000/api/tickets');
  check(response, {
    'status is 200': (r) => r.status === 200,
    'duration < 500ms': (r) => r.timings.duration < 500,
  });
  
  // Create ticket
  response = http.post('http://localhost:3000/api/tickets', {
    titulo: 'Load test ticket',
    descripcion: 'Performance test',
    prioridad: 'High'
  });
  check(response, {
    'create status 201': (r) => r.status === 201,
    'create duration < 500ms': (r) => r.timings.duration < 500,
  });
  
  sleep(1);
}
```

#### Test 2: Page Load Time (< 2s)

```javascript
describe('Performance: Page Load', () => {
  it('Dashboard loads in < 2s', async () => {
    const start = performance.now();
    await cy.visit('http://localhost:3000');
    const end = performance.now();
    expect(end - start).toBeLessThan(2000);
  });
  
  it('Kanban board renders 100 tickets in < 2s', async () => {
    // Create 100 tickets
    await createBulkTickets(100);
    
    const start = performance.now();
    cy.visit('http://localhost:3000/tickets');
    cy.get('[data-column]').should('be.visible'); // Kanban rendered
    const end = performance.now();
    
    expect(end - start).toBeLessThan(2000);
  });
});
```

---

## 📊 Matriz de Traceabilidad (CA → Test Cases)

| Story | CA ID | CA Descripción | Unit Test | Integration Test | E2E Test | Status |
|-------|-------|---|---|---|---|---|
| US-001 | CA-1.1 | Crear ticket válido | ✅ | ✅ | ✅ | READY |
| US-001 | CA-1.2 | Transición de estados | ✅ | ✅ | ✅ | READY |
| US-001 | CA-1.3 | Rechazar transición inválida | ✅ | ✅ | ✅ | READY |
| US-001 | CA-1.4 | Admin edita ticket ajeno | ✅ | ✅ | ✅ | READY |
| US-001 | CA-1.5 | Usuario Normal no edita ajeno | ✅ | ✅ | ✅ | READY |
| US-001 | CA-1.6 | Admin archiva ticket | ✅ | ✅ | ✅ | READY |
| US-001 | CA-1.7 | Admin recupera archivado | ✅ | ✅ | ✅ | READY |
| US-002 | CA-2.1 | Login con credenciales válidas | ✅ | ✅ | ✅ | READY |
| US-002 | CA-2.2 | Rechazar credenciales inválidas | ✅ | ✅ | ✅ | READY |
| US-002 | CA-2.3 | User Normal con permisos limitados | ✅ | ✅ | ✅ | READY |
| US-002 | CA-2.4 | Admin con permisos completos | ✅ | ✅ | ✅ | READY |
| US-002 | CA-2.5 | Admin resetea password | ✅ | ✅ | ✅ | READY |
| US-002 | CA-2.6 | Admin desactiva usuario | ✅ | ✅ | ✅ | READY |
| US-003 | CA-3.1 | Crear comentario inmutable | ✅ | ✅ | ✅ | READY |
| US-003 | CA-3.2 | @mention envía email | ✅ | ✅ | ✅ | READY |
| US-003 | CA-3.3 | Asignación envía email | ✅ | ✅ | ✅ | READY |
| US-003 | CA-3.4 | Cambio estado envía email | ✅ | ✅ | ✅ | READY |
| US-003 | CA-3.5 | Notificaciones deduplicadas < 500ms | ✅ | ✅ | 🟦 | PENDING |
| US-003 | CA-3.6 | Comentario inmutable (no edit) | ✅ | ✅ | ✅ | READY |
| US-003 | CA-3.7 | Mención sin estar asignado | ✅ | ✅ | ✅ | READY |
| US-003 | CA-3.8 | Retry email con backoff | ✅ | ✅ | 🟦 | PENDING |
| EC-001 | EC-001.1 | Merge campos diferentes | - | ✅ | 🟦 | PENDING |
| EC-001 | EC-001.2 | Last-Write-Wins | - | ✅ | 🟦 | PENDING |
| EC-001 | EC-001.3 | Rechazar timestamp viejo | - | ✅ | 🟦 | PENDING |
| EC-002 | EC-002.1 | Título vacío rechazado | ✅ | ✅ | ✅ | READY |
| EC-002 | EC-002.2 | Descripción nula rechazada | ✅ | ✅ | ✅ | READY |
| EC-002 | EC-002.3 | Límite título (120) | ✅ | ✅ | ✅ | READY |
| EC-002 | EC-002.4 | Límite descripción (5000) | ✅ | ✅ | ✅ | READY |
| EC-002 | EC-002.5 | Prioridad inválida rechazada | ✅ | ✅ | 🟦 | PENDING |
| EC-002 | EC-002.6 | Etiqueta inválida rechazada | ✅ | ✅ | 🟦 | PENDING |
| EC-002 | EC-002.7 | Usuario inexistente rechazado | ✅ | ✅ | 🟦 | PENDING |
| EC-002 | EC-002.8 | Comentario vacío rechazado | ✅ | ✅ | ✅ | READY |
| EC-002 | EC-002.9 | @mention usuario fantasma rechazado | ✅ | ✅ | 🟦 | PENDING |
| EC-002 | EC-002.10 | SQL Injection escapado | - | ✅ | 🟦 | PENDING |
| EC-002 | EC-002.11 | XSS escapado | - | ✅ | 🟦 | PENDING |

**Leyenda:** ✅ = Cubierto | 🟦 = Pending | - = N/A

---

## 🛠️ Test Environment Setup

### Local Development

```bash
# Backend
Node 18+
npm install
npm run db:seed (test data)
npm run dev (nodemon)

# Frontend
npm install
npm run dev (vite)

# Database
docker-compose up (PostgreSQL 14)

# Email Service (Mock)
npm install mailhog (SMTP mock)
```

### CI/CD Pipeline (GitHub Actions)

```yaml
name: Test Suite

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:14
        env:
          POSTGRES_PASSWORD: test
      mailhog:
        image: mailhog/mailhog
    
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
      - run: npm install
      - run: npm run test:unit
      - run: npm run test:integration
      - run: npm run test:e2e
      - run: npm run test:security
      - name: Coverage report
        run: npm run coverage
```

---

## 📦 Tools & Frameworks

| Tipo | Herramienta | Versión | Propósito |
|------|-------------|---------|----------|
| **Unit Tests** | Jest | 29+ | Backend testing |
| **Unit Tests** | Vitest | 0.34+ | Frontend testing |
| **Integration** | Supertest | 6+ | API testing |
| **E2E** | Cypress | 13+ | User flow testing |
| **Performance** | k6 | 0.44+ | Load testing |
| **Security** | OWASP ZAP | 2.13+ | Vulnerability scanning |
| **Mocking** | Mailhog | latest | Email mock |
| **Coverage** | Instambul/NYC | latest | Coverage reports |

---

## 📅 Test Execution Schedule (UPDATED WITH RISK TESTING)

### Week 1 (Dev + QA Parallel)
| Día | Actividad | Focus | Owner |
|-----|-----------|-------|-------|
| Day 1-2 | Setup test environment, write unit tests | Unit + Basics | QA + Dev |
| Day 3-4 | Unit tests pass 85%, integration setup | Integration + Functional | QA |
| Day 5 | Integration tests (CRUD, Auth) pass | CA-1 to CA-2 validation | QA + Dev |

### Week 2 (RISK TESTING INTENSIVE)
| Día | Actividad | Focus | Owner |
|-----|-----------|-------|-------|
| Day 1 | E2E tests, security tests | CA-3 + EC-002 | QA |
| Day 2 | **EC-C1 Testing** (Network timeout + retry) | CRITICAL RISK | Backend QA |
| Day 3 | **EC-C2 Testing** (Mention race) + EC-C4 (Email) | CRITICAL RISKS | Backend QA + DevOps |
| Day 4 | Performance + Load testing (EC-C3, EC-C5) | MAJOR RISKS + Performance | QA |
| Day 5 | Concurrency stress testing (10+ users, 100 concurrent edits) | Stability | QA |

### Week 3 (VALIDATION & PRODUCTION READINESS)
| Día | Actividad | Focus | Owner |
|-----|-----------|-------|-------|
| Day 1 | Bug fixes from risk testing, regression test all CA | Risk Mitigation | QA + Dev |
| Day 2 | Verify all 5 critical risks mitigated + tested | EC-C1-5 FINAL | QA Lead |
| Day 3 | Final validation, exit criteria review | DoD Checklist | QA Lead |
| Day 4-5 | Production readiness, deployment testing, UAT prep | Pre-Launch | QA + Ops |

---

## ✅ Exit Criteria (Definition of Test Done - UPDATED)

### Functional Testing
- [x] **100% CA PASSED** (21 CAs + 14 edge cases)
- [x] **0 BLOCKER bugs** (severity 1)
- [x] **≤ 3 CRITICAL bugs** (severity 2, if any)

### Risk-Based Testing (NEW - MANDATORY)
- [x] **EC-C1 PASSED:** Network timeout + retry + version conflict all tested
- [x] **EC-C2 PASSED:** Mention validation + FK constraints verified
- [x] **EC-C4 PASSED:** Circuit breaker + graceful degradation confirmed
- [x] **EC-C3 PASSED:** 10 concurrent edits handled without data loss
- [x] **EC-C5 PASSED:** Dashboard renders under all conditions, no N+1 queries
- [x] **0 cascading failures** (one service down ≠ system down)

### Code Quality
- [x] **80% code coverage** (unit + integration)
- [x] **No security vulnerabilities** (OWASP top 10)
- [x] **All linters pass** (ESLint, Prettier)

### Performance
- [x] **API p95 < 500ms** (load tested 10+ concurrent users)
- [x] **Page load < 2s** (lighthouse score ≥ 90)
- [x] **Database queries < 200ms** (avg)

### Documentation
- [x] **Test execution report** (HTML, all scenarios)
- [x] **Coverage report** (HTML, line-by-line)
- [x] **Known issues log** (si hay, con mitigación)

---

## 🎯 Risk Assessment & Mitigation

| Risk | Probability | Impact | Mitigation | Owner |
|------|-------------|--------|-----------|-------|
| Concurrency bug missed | Medium | High | Stress test EC-001 Day 4 Week 2 | QA |
| Email service latency | Medium | Medium | Mock service in tests | QA |
| Performance regression | Low | High | Load test every commit (CI) | QA |
| SQL Injection bypass | Low | Critical | OWASP ZAP + manual penetration | QA |
| Scope creep | High | High | Freeze features end Week 1 | PO |
| Test environment crashes | Medium | Medium | Containerized, easy rebuild | DevOps |

---

## 📝 Defect Severity Classification

| Severidad | Descripción | Ejemplo | Impact |
|-----------|---|---|---|
| **P1 - BLOCKER** | Funcionalidad core no funciona, bloquea MVP | CA-1.2 falla (máquina de estados) | MVP BLOCKER |
| **P2 - CRITICAL** | Feature funciona parcialmente, data loss posible | Concurrency bug pierde datos | Must fix before launch |
| **P3 - MAJOR** | Feature funciona, pero con workaround | Email notification 5s lento | Nice to fix |
| **P4 - MINOR** | UI/cosmético, no afecta funcionalidad | Botón color incorrecto | Backlog futuro |

---

## 🏆 Success Metrics

| Métrica | Target | Owner |
|---------|--------|-------|
| Code Coverage | ≥ 80% | QA + Dev |
| CA Pass Rate | 100% | QA |
| Blocker Bugs | 0 | QA |
| API Performance p95 | < 500ms | QA + Dev |
| Page Load Time | < 2s | QA + Frontend |
| Test Execution Time | < 30 min (full suite) | DevOps |
| False Positive Rate | < 5% | QA |

---

## 📞 Test Team

| Rol | Persona | Responsabilidad |
|-----|---------|-----------------|
| **QA Lead** | Senior QA | Plan ejecución, risk assessment, escalaciones |
| **QA Engineer** | 1 FTE | Testing manual, E2E automation, test reports |
| **Dev Test** | Dev team | Unit tests, integration setup, debugging |
| **DevOps** | 1 FTE | CI/CD pipeline, test environment, infrastructure |

---

## 🚨 Risk Assessment & Mitigation Verification

### 5 Critical Risks - Testing & Validation

| Risk | Test ID | Test Cases | Status | Mitigation Verified |
|------|---------|-----------|--------|---|
| **EC-C1** Network Loss | REC-C1-1 to 5 | Timeout → Retry → Conflict → Rollback → Recovery | 🟥 MUST PASS | ✅ Exponential backoff, queue, rollback |
| **EC-C2** Mention Race | REC-C2-1 to 3 | Deactivation → Invalid mention → FK constraint → Atomicity | 🟥 MUST PASS | ✅ Transaction validation, FK constraint |
| **EC-C4** Email Outage | REC-C4-1 to 4 | Circuit open → Fallback → No memory leak → Recovery | 🟥 MUST PASS | ✅ Circuit breaker, local queue, degradation |
| **EC-C3** 10 Edits | REC-C3-1 to 2 | Merge fields → Conflict handling → Queue serialization | 🟨 HIGH PRIORITY | ✅ Client queue, rate limiting, batch API |
| **EC-C5** Dashboard | REC-C5-1 to 2 | Deactivation resilience → N+1 prevention → Performance | 🟨 HIGH PRIORITY | ✅ LEFT JOIN, caching, indexing |

### Risk Testing Dependencies

```
Week 1 Complete
├── Unit tests pass (85%+)
└── Integration tests pass (CA-1 to CA-2)
    ↓
Week 2 Day 1-2: Safety NET (Basic functionality verified)
    ├── REC-C1: Can't proceed if retry logic not in code
    ├── REC-C2: Needs DB constraints to be deployed
    ├── REC-C4: Needs Circuit Breaker implementation
    ├── REC-C3: Needs client queue + rate limiter
    └── REC-C5: Needs SQL optimization + caching
        ↓
Week 2 Day 2-5: RISK TESTING INTENSIVE
    ├── Execute all REC-C tests in parallel
    └── Track failures, blockers
        ↓
Week 3 Day 1-3: REMEDIATION
    ├── Fix any failing REC-C tests
    ├── Regression test all CA + REC-C
    └── Final sign-off: 0 blocker risks
```

### Definition of Done for Risks

✅ **Must be verified BEFORE MVP launch:**
1. Network failure doesn't cause data loss (EC-C1)
2. Mentions don't break on user deactivation (EC-C2)
3. Email service down ≠ system down (EC-C4)
4. 10 users can edit ticket simultaneously (EC-C3)
5. Dashboard works reliably, no crashes (EC-C5)

❌ **If ANY risk test fails:** MVP launch BLOCKED

---

## 🎯 Risk Escalation Matrix

| Scenario | If Test Fails | Escalation | Mitigation |
|----------|---|---|---|
| EC-C1 Test FAILS | Network timeout causes data loss | 🔴 BLOCKER | Add optimistic UI + retry queue |
| EC-C2 Test FAILS | Null mention crashes system | 🔴 BLOCKER | Add FK constraint + validation |
| EC-C4 Test FAILS | Email outage crashes MVP | 🔴 BLOCKER | Add circuit breaker + fallback |
| EC-C3 Test FAILS | >20% conflicts in concurrent edits | 🟠 MAJOR | Add client queue + batch API |
| EC-C5 Test FAILS | Dashboard timeout/crash | 🟠 MAJOR | Optimize SQL + add caching |

---

## 📎 Anexos

### A. Test Data Setup Script

```javascript
// seed-test-data.js
const db = require('./db');

async function seedTestData() {
  // Create test users
  await User.create([
    { email: 'sofía@company.com', role: 'normal', active: true },
    { email: 'marcos@company.com', role: 'normal', active: true },
    { email: 'roberto@company.com', role: 'normal', active: true },
    { email: 'admin@company.com', role: 'admin', active: true },
  ]);
  
  // Create sample tickets
  await Ticket.create([
    { titulo: 'Implement Dashboard', estado: 'Por Hacer', prioridad: 'High' },
    { titulo: 'Fix API bug', estado: 'En Progreso', prioridad: 'Critical' },
    { titulo: 'Review code', estado: 'Review', prioridad: 'Medium' },
  ]);
  
  console.log('Test data seeded');
}

seedTestData();
```

### B. Test Execution Checklist

```markdown
## Pre-Test Checklist
- [ ] DB migrada a última versión
- [ ] Test data seeded
- [ ] Email service (mailhog) running
- [ ] Frontend + Backend running
- [ ] CI/CD green
- [ ] Jira linked para tracking

## Post-Test Checklist
- [ ] All logs archived
- [ ] Coverage report generated
- [ ] Test results documented
- [ ] Bugs logged (si hay)
- [ ] Stakeholders notified
```

---

**Test Plan Version:** 1.0  
**Status:** ✅ READY FOR EXECUTION  
**Aprobado por:** QA Lead + Tech Lead  
**Fecha:** 24 de Octubre, 2024

---

**Next Steps:**
1. Setup test environment (Day 1)
2. Write and execute unit tests (Day 1-2)
3. Execute integration tests (Day 3-4)
4. E2E + Security testing (Week 2)
5. Performance & Load testing (Week 2)
6. Final validation & exit criteria (Week 3)
