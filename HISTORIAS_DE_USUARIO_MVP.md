# Historias de Usuario MVP - Mini Jira

**Responsable PO:** Laura  
**Timeline:** 3 semanas  
**Equipo:** 4 personas (Marcos, Sofía, Roberto + Tech Support)

---

## 📋 US-001: Gestión de Tickets (CRUD + Máquina de Estados)

### Descripción de Historia
**Como** usuario normal o admin  
**Quiero** crear, leer, actualizar y cambiar el estado de tickets  
**Para que** pueda organizar y hacer seguimiento del trabajo en equipo

### Contexto
- Usuarios activos en el sistema con roles diferenciados
- Etiquetas predefinidas disponibles: Bug, Feature, Improvement, Documentation
- 5 estados definidos: Por Hacer, En Progreso, Review, Bloqueado, Listo
- Máquina de estados con transiciones válidas específicas

### Criterios de Aceptación

#### ✅ CA-1.1: Crear Ticket Válido
**Given** soy usuario normal autenticado  
**When** ingreso los campos obligatorios en el formulario de crear ticket:
- Título (máx 120 caracteres)
- Descripción (markdown, máx 5000 caracteres)
- Prioridad (Low, Medium, High, Urgent)
- Etiqueta (multi-select)
- Asignado a (usuario activo)

**Then**
- El ticket se crea exitosamente
- Se asigna un ID único automáticamente
- El creador (yo) se establece como no editable
- La fecha de creación se registra automáticamente
- El estado inicial es "Por Hacer"
- Aparece en el Kanban en la columna "Por Hacer"

---

#### ✅ CA-1.2: Transición de Estados Válida
**Given** existe un ticket en estado "Por Hacer" asignado a mí  
**When** cambio el estado a "En Progreso"  
**Then**
- El ticket transiciona exitosamente
- Se registra la fecha de actualización
- El ticket se mueve en el Kanban a la columna "En Progreso"
- Se respeta la máquina de estados

---

#### ✅ CA-1.3: Rechazar Transición Inválida
**Given** existe un ticket en estado "Bloqueado"  
**When** intento cambiar el estado a "Listo" directamente  
**Then**
- Recibo error HTTP 409: "Transición inválida"
- El error indica: "Desde Bloqueado solo puedes ir a En Progreso"
- El ticket permanece en estado "Bloqueado"

---

#### ✅ CA-1.4: Admin Edita Ticket de Otro Usuario
**Given** soy admin autenticado  
**And** existe un ticket creado por Sofía  
**When** edito la descripción y cambio prioridad  
**Then**
- Los cambios se aplican exitosamente (Last-Write-Wins)
- Se registra la nueva fecha de actualización
- El sistema maneja merge por campo (no por registro completo)

---

#### ✅ CA-1.5: Usuario Normal No Puede Editar Ticket Ajeno
**Given** soy usuario normal (no admin)  
**And** existe un ticket creado por Roberto  
**When** intento cambiar el estado del ticket  
**Then**
- Recibo error HTTP 403: "No tienes permiso"
- El ticket no se modifica

---

#### ✅ CA-1.6: Admin Archiva Ticket (Borrado Lógico)
**Given** soy admin autenticado  
**And** existe un ticket en estado "Listo"  
**When** presiono "Archivar Ticket"  
**Then**
- El ticket se marca como `archived=true`
- Desaparece del Kanban para usuarios normales
- El dashboard NO incluye este ticket en métricas
- El ticket permanece en BD para recuperación

---

#### ✅ CA-1.7: Admin Recupera Ticket Archivado
**Given** soy admin autenticado  
**And** existe un ticket archivado  
**When** accedo a filtros avanzados y presiono "Recuperar"  
**Then**
- El ticket transiciona a estado "Por Hacer"
- Vuelve a aparecer en el Kanban
- Se actualiza `archived=false`

---

## 🔐 US-002: Autenticación, Autorización y Gestión de Roles

### Descripción de Historia
**Como** usuario del equipo Mini Jira  
**Quiero** autenticarme de forma segura con credenciales cifradas  
**Para que** solo usuarios autorizados accedan y modifiquen datos sensibles

### Contexto
- Dos roles definidos: Usuario Normal y Admin
- Autenticación stateless con JWT (tokens de 24 horas)
- Hashing de passwords con bcrypt
- Gestión de permisos a nivel de acción (read, create, update, delete)

### Criterios de Aceptación

#### ✅ CA-2.1: Autenticación Exitosa
**Given** soy usuario registrado con email "sofía@company.com"  
**When** ingreso credenciales correctas en el login  
**Then**
- Recibo JWT válido con expiración de 24 horas
- Se registra la fecha de último login
- Puedo acceder a la aplicación con el token

---

#### ✅ CA-2.2: Rechazo de Credenciales Inválidas
**Given** intento autenticarme con email correcto pero contraseña incorrecta  
**When** presiono "Ingresar"  
**Then**
- Recibo error HTTP 401: "Credenciales inválidas"
- No recibo token
- No puedo acceder a la aplicación

---

#### ✅ CA-2.3: Usuario Normal con Permisos Limitados
**Given** soy usuario normal autenticado  
**And** mi JWT contiene `role="normal"`  
**When** accedo a la lista de tickets  
**Then**
- Veo todos los tickets (sin restricción de visibilidad)
- El botón "Editar" está habilitado solo en mis propios tickets
- El botón "Cambiar Estado" está habilitado solo en mis propios tickets
- El botón "Archivar" está deshabilitado (gris)
- El botón "Acceder a Logs" no aparece

---

#### ✅ CA-2.4: Admin con Permisos Completos
**Given** soy admin autenticado  
**And** mi JWT contiene `role="admin"`  
**When** accedo a la lista de tickets  
**Then**
- Veo todos los tickets
- El botón "Editar" está habilitado para TODOS
- El botón "Cambiar Estado" está habilitado para TODOS
- El botón "Archivar" está habilitado
- Puedo acceder a la sección "Logs de Auditoría"

---

#### ✅ CA-2.5: Admin Resetea Contraseña de Usuario
**Given** soy admin en la sección "Gestión de Usuarios"  
**When** selecciono usuario "Roberto" y presiono "Reset Password"  
**Then**
- Se genera una contraseña temporal
- La contraseña se envía al usuario por email
- El usuario debe cambiar su contraseña en el próximo login
- Se registra en logs: "Admin reset password for Roberto"

---

#### ✅ CA-2.6: Admin Desactiva Usuario
**Given** soy admin en "Gestión de Usuarios"  
**When** selecciono usuario "Sofía" y presiono "Desactivar"  
**Then**
- El usuario no puede loguearse
- Su JWT ya no es válido
- Sus comentarios anteriores permanecen (mostrar "Usuario desactivado")
- Sus tickets asignados siguen visibles para otros

---

## 💬 US-003: Comentarios con @Mentions y Notificaciones por Email

### Descripción de Historia
**Como** usuario colaborador en Mini Jira  
**Quiero** comentar en tickets, mencionar a colegas y recibir notificaciones  
**Para que** me mantenga informado y colabore efectivamente en tiempo real

### Contexto
- Usuarios activos: Marcos, Sofía, Roberto, Tito
- Email service configurado (Sendgrid/AWS SES)
- Formato de mención: `@usuario`
- Email template genérico sin branding corporativo

### Criterios de Aceptación

#### ✅ CA-3.1: Agregar Comentario Exitosamente
**Given** estoy viendo un ticket "Implementar Dashboard"  
**When** escribo "Listo para review" en el área de comentarios y presiono "Comentar"  
**Then**
- El comentario aparece inmediatamente en el ticket
- Se registra mi nombre de usuario y timestamp
- El comentario se guarda en BD y **nunca puede borrarse**
- Es visible para todos los usuarios
- No hay opciones de editar/eliminar

---

#### ✅ CA-3.2: Mencionar a Colega en Comentario
**Given** estoy en un ticket  
**When** escribo comentario: "@Marcos por favor revisar esta lógica" y presiono "Comentar"  
**Then**
- El comentario se crea correctamente
- "@Marcos" se resalta como mención válida
- Marcos recibe email inmediato con:
  - **Asunto:** `[Mini Jira] Te mencionaron en "Implementar Dashboard"`
  - **Cuerpo:** Snippet del comentario con link directo al ticket

---

#### ✅ CA-3.3: Notificación de Asignación
**Given** existe ticket "Revisar código backend"  
**And** Roberto es admin  
**When** Roberto me asigna el ticket (cambio en campo "Asignado a")  
**Then**
- Recibo email inmediato con:
  - **Asunto:** `[Mini Jira] Se te asignó ticket "Revisar código backend"`
  - **Contiene:** Link directo al ticket
- La notificación se envía **1 sola vez** (sin duplicados)

---

#### ✅ CA-3.4: Notificación de Cambio de Estado
**Given** tengo un ticket en estado "En Progreso"  
**When** Marcos cambia el estado a "Review" y presiona guardar  
**Then**
- Recibo email inmediato con:
  - **Asunto:** `[Mini Jira] Tu ticket "..." cambió a Review`
  - **Contiene:** Quién hizo el cambio (Marcos) y contexto

---

#### ✅ CA-3.5: Deduplicación de Notificaciones (Race Condition)
**Given** estoy en un ticket  
**And** dos usuarios hacen en < 500ms:
- Sofía me menciona en comentario
- Roberto me asigna el ticket
- Marcos cambia el estado a "En Progreso"

**When** se procesa la cola de notificaciones  
**Then**
- Recibo **UNA SOLA notificación consolidada** con:
  - **Asunto:** `[Mini Jira] Cambios en tu ticket "..."`
  - **Cuerpo:**
    - Sofía te mencionó en comentario
    - Se te asignó el ticket
    - Cambió a estado En Progreso
- **No recibo 3 emails separados**

---

#### ✅ CA-3.6: Historial de Comentarios Inmutable
**Given** escribí un comentario hace 10 minutos  
**When** intento editar o borrar mi comentario  
**Then**
- Los botones "Editar" y "Borrar" **no aparecen**
- El comentario es inmutable
- Puedo solo agregar un nuevo comentario para "corregir"

---

#### ✅ CA-3.7: Mención se Envía Aunque No Esté Asignado
**Given** estoy en un ticket donde **NO soy asignado**  
**When** un colega escribe @Sofía en un comentario  
**Then**
- Recibo email de mención (no requiero estar asignado)
- El email contiene contexto del ticket

---

#### ✅ CA-3.8: Retry Logic en Fallo de Email
**Given** se intenta enviar una notificación  
**And** el email service falla (5xx temporal)  
**When** la aplicación ejecuta retry  
**Then**
- Reintenta hasta 3 veces (delays: 2s, 4s, 8s)
- Si falla después, se registra en logs para alertas manual
- El usuario **NO recibe error** en UI (manejo asincrónico silencioso)

---

## 🎯 Criterios de Aceptación Transversales

### Performance
- **API response time:** < 500ms (p95)
- **Carga de página:** < 2s

### Testing
- **Cobertura mínima:** 80% (unit + integration tests)
- **BDD Ejecutable:** Todos los scenarios con Cypress/Playwright

### UI/UX (Inspiración Apple)
- **Responsive:** Desktop + Tablet (≥ 1024px ancho)
- **Colores:** Neutros (blanco, grises suaves)
- **Tipografía:** Moderna y limpia
- **Dark Mode:** OUT-OF-SCOPE en MVP

### Documentación
- **API:** OpenAPI/Swagger completo
- **Setup Local:** README con Docker Compose
- **Deployment:** Runbook + rollback plan

---

## 🔄 Máquina de Estados - Transiciones Válidas

```
Por Hacer
    ↕
En Progreso ← ← ← ← ← Bloqueado
    ↓
  Review
    ↓↘
  Listo  Bloqueado
```

**Transiciones permitidas:**
- Por Hacer ↔ En Progreso
- En Progreso → Review
- Review → Bloqueado
- Review → Listo
- Bloqueado → En Progreso

**Transiciones rechazadas:**
- Bloqueado → Listo (DEBE pasar por En Progreso)
- Listo → Cualquier otro estado (terminal)
- Saltos directos no permitidos

---

## 📊 Matriz de Permisos

| Acción | Usuario Normal | Admin |
|--------|---|---|
| Ver ticket | ✅ (todos) | ✅ |
| Crear ticket | ✅ | ✅ |
| Editar propio ticket | ✅ | ✅ |
| Editar ticket ajeno | ❌ | ✅ |
| Cambiar estado (propio) | ✅ | ✅ |
| Cambiar estado (ajeno) | ❌ | ✅ |
| Archivar ticket | ❌ | ✅ |
| Recuperar ticket archivado | ❌ | ✅ |
| Desactivar usuario | ❌ | ✅ |
| Reset password | ❌ | ✅ |
| Ver logs | ❌ | ✅ |

---

---

## 🚨 EDGE CASES CRÍTICOS

### EC-001: Edición Concurrente (Last-Write-Wins con Merge por Campo)

**Descripción:** Dos usuarios editan el mismo ticket simultáneamente. Según el PRD, si editan campos diferentes, AMBOS cambios se aplican (merge por campo). Si editan el mismo campo, el último gana (timestamp).

#### Scenario: EC-001.1 - Merge de Campos Diferentes
**Given** existe ticket "Implementar API REST" con:
- Descripción: "Crear 5 endpoints GET/POST"
- Prioridad: Medium
- Estado: En Progreso
- Version: 1, last_modified: 2024-10-24T14:00:00Z

**When**
- Sofía abre ticket y edita descripción → "Crear 5 endpoints + validaciones" (14:00:05Z)
- Roberto abre MISMO ticket y edita prioridad → "High" (14:00:08Z)
- Ambos presionan "Guardar" en < 100ms

**Then**
- Sistema aplica AMBOS cambios (merge):
  - Descripción: "Crear 5 endpoints + validaciones"
  - Prioridad: High
- Version incrementa a 3
- Timestamp final: 14:00:08Z (el más reciente)
- Ambos reciben 200 OK (sin conflict)
- Ambos ven cambios consolidados al recargar

---

#### Scenario: EC-001.2 - Last-Write-Wins en Mismo Campo
**Given** Sofía y Roberto editan el MISMO campo (prioridad)

**When**
- Sofía cambia prioridad a "High" (14:00:05Z) y presiona "Guardar"
- Roberto cambia prioridad a "Urgent" (14:00:08Z) y presiona "Guardar"

**Then**
- Último en escribir (Roberto) gana
- Prioridad final: "Urgent"
- Ambos reciben 200 OK (optimistic concurrency)
- Cada timestamp se registra en auditoría
- Ambos ven "Urgent" al recargar

---

#### Scenario: EC-001.3 - Rechazo de Timestamp Anticuado (Version Conflict)
**Given**
- Sofía cargó ticket en 14:00:00Z (version=1)
- Roberto cambió descripción en 14:00:30Z (version=2)

**When** Sofía intenta guardar su cambio con timestamp anticuado (14:00:00Z)

**Then**
- Servidor detecta: incoming_timestamp (14:00:00Z) < db_timestamp (14:00:30Z)
- Rechaza con **HTTP 409: "Conflicto de versión"**
- Error dice: "El ticket fue modificado desde tu última carga. Recarga la página."
- Ticket mantiene cambio de Roberto
- Sofía debe recargar para ver cambios actuales

---

### EC-002: Validación de Entradas Nulas, Límites y Ataques

**Descripción:** La aplicación debe validar todas las entradas (frontend + backend) para evitar datos corruptos, inyecciones SQL/XSS y estados inválidos.

#### Scenario: EC-002.1 - Título Vacío (Campo Obligatorio)
**When** usuario intenta crear ticket con título = ""

**Then**
- Frontend valida y muestra: "El título es obligatorio"
- Botón "Crear Ticket" deshabilitado
- NO se envía request al backend
- Ticket NO se crea

---

#### Scenario: EC-002.2 - Descripción Nula
**When** usuario ingresa descripción = null/vacío

**Then**
- Frontend muestra: "La descripción es obligatoria"
- Botón deshabilitado
- NO se envía request

---

#### Scenario: EC-002.3 - Exceder Límite de Caracteres (Título > 120)
**When** usuario intenta ingresar 125 caracteres en título

**Then**
- Frontend impide entrada después de 120 chars
- Campo muestra contador: "120/120" en rojo
- Caracteres excedentes NO se escriben
- Aviso: "Límite de 120 caracteres alcanzado"

---

#### Scenario: EC-002.4 - Exceder Límite en Descripción (> 5000)
**When** usuario intenta ingresar 5500 caracteres

**Then**
- Frontend impide entrada después de 5000
- Contador: "5000/5000" en rojo
- Caracteres no se escriben

---

#### Scenario: EC-002.5 - Prioridad Inválida (Inyección vía Inspector)
**When** usuario intenta inyectar prioridad="Crítica" (valor no válido) vía DevTools

**Then**
- Backend valida: `prioridad ∈ ["Low", "Medium", "High", "Urgent"]`
- Rechaza con **HTTP 400: "La prioridad debe ser uno de: Low, Medium, High, Urgent"**
- Ticket NO se crea
- Se registra intento en logs

---

#### Scenario: EC-002.6 - Etiqueta No Existente
**When** usuario envía POST /tickets con etiqueta="Urgent-Fix" (no existe)

**Then**
- Backend valida contra etiquetas predefinidas
- Rechaza: **HTTP 400: "La etiqueta 'Urgent-Fix' no existe. Válidas: Bug, Feature, Improvement, Documentation"**
- Ticket NO se crea

---

#### Scenario: EC-002.7 - Asignación a Usuario No Existente
**When** usuario selecciona usuario_id=999 (no existe)

**Then**
- Frontend valida contra lista de usuarios activos
- Rechaza selección
- Error: "Usuario no válido o desactivado"
- Botón deshabilitado

---

#### Scenario: EC-002.8 - Comentario Vacío
**When** usuario presiona "Comentar" sin texto

**Then**
- Frontend valida
- Error: "El comentario no puede estar vacío"
- Botón deshabilitado
- NO se envía request

---

#### Scenario: EC-002.9 - Mención a Usuario Inexistente (@usuario_fantasma)
**When** usuario comenta: "@usuario_fantasma por favor revisa"

**Then**
- Backend valida mención
- Detecta usuario no existe
- Rechaza: **HTTP 400: "El usuario mencionado no existe"**
- Comentario NO se crea
- Error: "Usuario '@usuario_fantasma' no encontrado"

---

#### Scenario: EC-002.10 - SQL Injection en Título
**When** usuario envía:
```json
{
  "titulo": "'; DROP TABLE tickets; --",
  "descripcion": "Malware",
  "prioridad": "High"
}
```

**Then**
- Backend sanitiza automáticamente:
  - String se escapa (quotes escapadas)
  - Se usan prepared statements
- Ticket se crea con título literal: `'; DROP TABLE tickets; --`
- Tabla `tickets` permanece intacta (DROP no se ejecuta)
- Se registra en logs: "Potential SQL injection attempt by user_id=X"

---

#### Scenario: EC-002.11 - XSS Injection en Comentario
**When** usuario comenta: `<script>alert('Hacked')</script>`

**Then**
- Backend escapa HTML:
  - `<` → `&lt;`
  - `>` → `&gt;`
- Comentario se guarda como string literal
- Frontend renderiza como texto seguro (no ejecuta script)
- Usuario ve: `&lt;script&gt;alert('Hacked')&lt;/script&gt;` (texto literal)
- Se registra en logs: "Potential XSS attempt by user_id=X"

---

## 🚀 Próximos Pasos

1. **Estimación:** Planning poker con el equipo
2. **Descomposición técnica:** Marcos define sprints por área (backend/frontend)
3. **Prototipo clickable:** End of Week 1 con diseño Figma
4. **Testing:** Automatizar scenarios BDD antes de dev
5. **Feedback loop:** Sesión de feedback con usuarios week 1 y 2

---

**Aprobado por:** Laura (PO)  
**Fecha creación:** 24 de Octubre  
**Versión:** 1.0 MVP
