# USER STORIES MVP - Mini Jira
# Formato: BDD Gherkin Declarativo
# Responsable PO: Laura
# Criticidad: BLOCKER para MVP

---

Feature: US-001 - Gestión de Tickets (CRUD + Máquina de Estados)
  
  Como usuario normal o admin
  Quiero crear, leer, actualizar y cambiar el estado de tickets
  Para poder organizar y hacer seguimiento del trabajo en equipo

  Background:
    Given existen usuarios activos en el sistema
    And existen etiquetas predefinidas: "Bug", "Feature", "Improvement", "Documentation"
    And los 5 estados disponibles son: "Por Hacer", "En Progreso", "Review", "Bloqueado", "Listo"

  Scenario: Usuario crea un ticket válido
    Given soy usuario normal autenticado
    And estoy en la vista de crear ticket
    When ingreso los campos obligatorios:
      | Campo       | Valor                          |
      | Título      | Implementar login SSO          |
      | Descripción | Integrar con OAuth corporativo |
      | Prioridad   | High                           |
      | Etiqueta    | Feature                        |
      | Asignado a  | Roberto                        |
    And presiono "Crear Ticket"
    Then el ticket se crea exitosamente
    And veo un ID único asignado automáticamente
    And el creador (yo) se asigna como "Creador" de forma no editable
    And la fecha de creación se registra automáticamente
    And el estado inicial es "Por Hacer"
    And aparece en el Kanban en la columna "Por Hacer"

  Scenario: Usuario transiciona un ticket por la máquina de estados válida
    Given existe un ticket en estado "Por Hacer"
    And asignado a mí
    When cambio el estado a "En Progreso"
    Then el ticket transiciona exitosamente
    And se registra la fecha de actualización
    And el ticket se mueve en el Kanban a la columna "En Progreso"

  Scenario: Usuario intenta transicionar a un estado inválido (fallo)
    Given existe un ticket en estado "Bloqueado"
    And estoy intentando cambiar el estado a "Listo" directamente
    When intento cambiar el estado
    Then recibo error HTTP 409: "Transición inválida"
    And el error indica: "Desde Bloqueado solo puedes ir a En Progreso"
    And el ticket permanece en estado "Bloqueado"

  Scenario: Admin edita ticket de otro usuario
    Given soy admin autenticado
    And existe un ticket creado por Sofía en estado "Por Hacer"
    When edito la descripción y cambio prioridad a "Urgent"
    Then los cambios se aplican exitosamente (última escritura gana)
    And se registra la nueva fecha de actualización
    And Sofía NO recibe una notificación de cambio (solo cambios de estado notifican)

  Scenario: Usuario intenta editar ticket de otro usuario (fallo)
    Given soy usuario normal (no admin)
    And existe un ticket creado por Roberto
    When intento cambiar el estado del ticket de Roberto
    Then recibo error HTTP 403: "No tienes permiso"
    And el ticket no se modifica

  Scenario: Admin archiva un ticket (borrado lógico)
    Given soy admin autenticado
    And existe un ticket "Ticket Viejo" en estado "Listo"
    When presiono "Archivar Ticket"
    Then el ticket se marca como archived=true
    And el ticket desaparece del Kanban para usuarios normales
    And el dashboard NO incluye este ticket en las métricas
    And el ticket permanece en la BD para recuperación futura

  Scenario: Admin recupera un ticket archivado
    Given soy admin autenticado
    And existe un ticket archivado "Ticket Viejo"
    When accedo a filtros avanzados y selecciono "Mostrar Archivados"
    And presiono "Recuperar"
    Then el ticket transiciona a estado "Por Hacer"
    And vuelve a aparecer en el Kanban para todos los usuarios
    And archived=false se actualiza en la BD


Feature: US-002 - Autenticación, Autorización y Gestión de Roles

  Como usuario del equipo Mini Jira
  Quiero autenticarme de forma segura y que mi rol determine qué acciones puedo realizar
  Para garantizar que solo usuarios autorizados accedan y modifiquen datos sensibles

  Background:
    Given la aplicación soporta dos roles: "Usuario Normal" y "Admin"
    And la autenticación usa JWT (tokens stateless)
    And el hashing de passwords usa bcrypt

  Scenario: Usuario se autentica con credenciales correctas
    Given soy un usuario registrado en el sistema
    And mi email es "sofía@company.com" y contraseña es "SecurePass123"
    When accedo al login y ingreso mis credenciales
    Then recibo un JWT válido con expiración de 24 horas
    And se registra la fecha de último login
    And puedo acceder a la aplicación con el token

  Scenario: Usuario intenta autenticarse con credenciales inválidas (fallo)
    Given intento autenticarme con "sofía@company.com" y contraseña "WrongPass"
    When presiono "Ingresar"
    Then recibo error HTTP 401: "Credenciales inválidas"
    And no recibo token
    And no puedo acceder a la aplicación

  Scenario: Usuario normal accede solo a tickets visibles por sus permisos
    Given soy usuario normal
    And el token JWT contiene role="normal"
    When accedo a la lista de tickets
    Then veo todos los tickets (sin restricción de visibilidad en MVP)
    And el botón "Editar" está habilitado solo en mis propios tickets
    And el botón "Cambiar Estado" está habilitado solo en mis propios tickets
    And el botón "Archivar" está deshabilitado (gris)
    And el botón "Acceder a Logs" no aparece en la UI

  Scenario: Admin accede con permisos completos
    Given soy admin (role="admin" en JWT)
    When accedo a la lista de tickets
    Then veo todos los tickets
    And el botón "Editar" está habilitado para TODOS los tickets
    And el botón "Cambiar Estado" está habilitado para TODOS los tickets
    And el botón "Archivar" está habilitado
    And puedo acceder a la sección "Logs de Auditoría"

  Scenario: Admin resetea la contraseña de un usuario
    Given soy admin autenticado
    And accedo a "Gestión de Usuarios"
    When selecciono usuario "Roberto" y presiono "Reset Password"
    Then se genera una contraseña temporal
    And la contraseña se envía a Roberto por email
    And Roberto debe cambiar su contraseña en el próximo login
    And se registra en logs: "Admin reset password for Roberto"

  Scenario: Admin desactiva un usuario
    Given soy admin autenticado
    And accedo a "Gestión de Usuarios"
    When selecciono usuario "Sofía" y presiono "Desactivar"
    Then el usuario Sofía no puede loguearse
    And su JWT ya no es válido
    And sus comentarios anteriores permanecen en tickets (mostrar "Usuario desactivado")
    And los tickets asignados a Sofía siguen visibles para otros


Feature: US-003 - Comentarios con @Mentions y Notificaciones por Email

  Como usuario colaborador en Mini Jira
  Quiero comentar en tickets, mencionar a colegas y recibir notificaciones por email
  Para mantenerme informado y colaborar efectivamente en tiempo real

  Background:
    Given existen usuarios activos: Marcos, Sofía, Roberto, Tito
    And el email service (Sendgrid/AWS SES) está configurado
    And las menciones usan formato @usuario
    And el template de email es genérico sin branding corporativo

  Scenario: Usuario agrega un comentario exitosamente
    Given estoy viendo un ticket "Implementar Dashboard"
    When escribo en el área de comentarios: "Listo para review"
    And presiono "Comentar"
    Then el comentario aparece inmediatamente en el ticket
    And se registra mi nombre de usuario y timestamp
    And el comentario se guarda en BD y nunca puede borrarse
    And el comentario es visible para todos los usuarios

  Scenario: Usuario menciona a un colega en comentario
    Given estoy en ticket "Implementar Dashboard"
    When escribo comentario: "@Marcos por favor revisar esta lógica"
    And presiono "Comentar"
    Then el comentario se crea correctamente
    And "@Marcos" se resalta como mención válida
    And Marcos recibe email inmediato con:
      | Campo                | Valor                                      |
      | Asunto               | [Mini Jira] Te mencionaron en "Implementar Dashboard" |
      | Cuerpo (snippet)     | "@Marcos por favor revisar esta lógica" (primeros 100 chars) |
      | Link directo         | URL al ticket                              |

  Scenario: Usuario es asignado a un ticket y recibe notificación
    Given existe ticket "Revisar código backend"
    And Roberto es admin
    When Roberto me asigna el ticket (cambio en campo "Asignado a")
    Then recibo email inmediato con:
      | Asunto   | [Mini Jira] Se te asignó ticket "Revisar código backend" |
      | Contiene | Link directo al ticket |
    And la notificación se envía 1 vez (sin duplicados)

  Scenario: Usuario recibe notificación de cambio de estado de su propio ticket
    Given tengo un ticket en estado "En Progreso"
    And Marcos cambió el estado a "Review"
    When Marcos presiona guardar el cambio de estado
    Then recibo email inmediato:
      | Asunto | [Mini Jira] Tu ticket "..." cambió a Review |
      | Contiene | Quién hizo el cambio (Marcos) y por qué (si hay comentario) |

  Scenario: Deduplicación de notificaciones en ventana de tiempo (race condition)
    Given estoy en un ticket
    And dos usuarios hacen en < 500ms:
      - Sofía me menciona en comentario
      - Roberto me asigna el ticket
      - Marcos cambia el estado a "En Progreso"
    When se procesa la cola de notificaciones
    Then recibo UNA SOLA notificación consolidada con:
      | Asunto | [Mini Jira] Cambios en tu ticket "..." |
      | Cuerpo | - Sofía te mencionó en comentario |
      |        | - Se te asignó el ticket |
      |        | - Cambió a estado En Progreso |
    And no recibo 3 emails separados

  Scenario: Historial de comentarios no puede editarse/borrarse
    Given escribí un comentario hace 10 minutos
    When intento editar o borrar mi comentario
    Then los botones "Editar" y "Borrar" no aparecen
    And el comentario es inmutable
    And solo puedo agregar un nuevo comentario para "corregir"

  Scenario: Email de mención se envía incluso si usuario no está en el ticket
    Given estoy en un ticket donde NO soy asignado
    When un colega escribe @Sofía en un comentario
    Then recibo email de mención (no requiero estar asignado)
    And el email contiene contexto del ticket para que pueda entender la mención

  Scenario: Retry logic si falla envío de email (futura telemetría)
    Given se intenta enviar una notificación
    And el email service falla (5xx temporal)
    When la aplicación ejecuta retry con exponential backoff
    Then reintenta hasta 3 veces (con delays de 2s, 4s, 8s)
    And si después falla, se registra en logs para alertas manual
    And el usuario NO recibe error en UI (manejo asincrónico silencioso)

---

# CRITERIOS DE ACEPTACIÓN COMPARTIDOS (Todas las US)

## Performance
- API response time: < 500ms (p95)
- Carga de página: < 2s

## Testing
- Mínimo 80% cobertura de tests unitarios + integration
- Scenarios BDD ejecutables con Cypress/Playwright

## UI/UX (Inspiración Apple)
- Responsivo: Desktop + Tablet (≥ 1024px ancho)
- Colores neutros: blanco, grises suaves
- Tipografía moderna y limpia
- Dark mode: OUT-OF-SCOPE MVP

## Documentation
- OpenAPI/Swagger para endpoints API
- README con pasos de setup local (Docker Compose)
- Runbook de deployment y rollback

---

Feature: EDGE-CASE-001 - Edición Concurrente (Last-Write-Wins con Merge por Campo)

  Como usuario en ambiente colaborativo
  Quiero que mis cambios no sobrescriban los cambios simultáneos de otros usuarios
  Para evitar pérdida de datos cuando dos personas editan el mismo ticket en paralelo

  Background:
    Given existe ticket "Implementar API REST" con:
      | Campo       | Valor           |
      | Descripción | "Crear 5 endpoints GET/POST" |
      | Prioridad   | Medium          |
      | Estado      | En Progreso     |
    And el ticket tiene version=1 y last_modified=2024-10-24T14:00:00Z

  Scenario: Dos usuarios editan CAMPOS DIFERENTES en paralelo (merge exitoso)
    Given Sofía abre el ticket y comienza a editar la descripción
    And Roberto abre el MISMO ticket y comienza a editar la prioridad
    And ambos editan en < 100ms (sin recargar)
    When Sofía cambia descripción a "Crear 5 endpoints + validaciones" (14:00:05Z)
    And Roberto cambia prioridad a "High" (14:00:08Z)
    And ambos presionan "Guardar"
    Then el sistema aplica AMBOS cambios:
      | Campo       | Valor                              |
      | Descripción | "Crear 5 endpoints + validaciones" |
      | Prioridad   | High                               |
    And la versión incrementa a version=3
    And el timestamp es el más reciente (14:00:08Z)
    And Sofía ve su cambio + el de Roberto al recargar
    And Roberto ve su cambio + el de Sofía al recargar
    And NO hay conflict/error HTTP 409

  Scenario: Dos usuarios editan el MISMO CAMPO en paralelo (Last-Write-Wins)
    Given Sofía abre el ticket y comienza a editar la prioridad
    And Roberto abre el MISMO ticket y comienza a editar la MISMA prioridad
    When Sofía cambia prioridad a "High" (timestamp: 14:00:05Z) y presiona "Guardar"
    And Roberto cambia prioridad a "Urgent" (timestamp: 14:00:08Z) y presiona "Guardar"
    Then el último en escribir (Roberto) gana
    And la prioridad final es "Urgent"
    And Sofía recibe respuesta 200 OK (no error)
    And Roberto recibe respuesta 200 OK
    And ambos ven el valor final "Urgent" al recargar
    And cada cambio tiene su propio timestamp registrado en BD (auditoría)

  Scenario: Usuario intenta guardar con datos obsoletos (timestamp anticuado)
    Given Sofía cargó el ticket en 14:00:00Z (version=1)
    And Roberto cambió la descripción en 14:00:30Z (version=2, last_modified=14:00:30Z)
    When Sofía intenta guardar su cambio anterior (usa timestamp 14:00:00Z)
    And el servidor compara: incoming_timestamp (14:00:00Z) < db_timestamp (14:00:30Z)
    Then el servidor RECHAZA el cambio
    And Sofía recibe HTTP 409: "Conflicto de versión"
    And el error dice: "El ticket fue modificado desde tu última carga. Recarga la página."
    And el ticket mantiene el cambio de Roberto (14:00:30Z)
    And Sofía debe recargar y repetir su edición

---

Feature: EDGE-CASE-002 - Validación de Entradas Nulas y Límites de Caracteres

  Como desarrollador responsable de calidad de datos
  Quiero que la aplicación valide todas las entradas antes de guardar
  Para evitar datos corruptos, inyecciones XSS/SQL y estados inválidos

  Background:
    Given estoy en el formulario de crear/editar ticket
    And existen validaciones en frontend y backend
    And los límites son: título (máx 120), descripción (máx 5000)

  Scenario: Usuario intenta crear ticket con TÍTULO VACÍO
    Given he ingresado los campos así:
      | Campo       | Valor                    |
      | Título      | ""                       |
      | Descripción | "Implementar feature X"  |
      | Prioridad   | High                     |
      | Etiqueta    | Feature                  |
    When presiono "Crear Ticket"
    Then el frontend valida y muestra error: "El título es obligatorio"
    And el botón "Crear Ticket" permanece deshabilitado (gris)
    And NO se envía ninguna request al backend
    And el ticket NO se crea en BD

  Scenario: Usuario intenta crear ticket con DESCRIPCIÓN NULA
    Given ingreso:
      | Campo       | Valor          |
      | Título      | "Nueva tarea"  |
      | Descripción | null / vacío   |
      | Prioridad   | Medium         |
      | Etiqueta    | Bug            |
    When presiono "Crear Ticket"
    Then el frontend detecta descripción vacía
    And muestra error: "La descripción es obligatoria"
    And el botón permanece deshabilitado
    And NO se hace request al backend

  Scenario: Usuario intenta EXCEDER límite de caracteres en TÍTULO (>120)
    Given estoy editando un ticket
    When intento ingresar título con 125 caracteres:
      - "Este es un título muy largo que excede los 120 caracteres límite permitidos en el sistema Mini Jira"
    Then el frontend impide la entrada después de 120 chars
    And el campo muestra contador: "120/120" en rojo
    And los caracteres excedentes NO se pueden escribir
    And el usuario ve aviso: "Límite de 120 caracteres alcanzado"

  Scenario: Usuario intenta EXCEDER límite de caracteres en DESCRIPCIÓN (>5000)
    Given estoy escribiendo una descripción muy larga
    When intento ingresar 5500 caracteres
    Then el frontend impide la entrada después de 5000
    And el campo muestra contador: "5000/5000" en rojo
    And muestra aviso: "Límite de 5000 caracteres alcanzado"
    And los caracteres adicionales NO se escriben

  Scenario: Usuario intenta crear ticket con PRIORIDAD INVÁLIDA (inyección)
    Given el formulario de crear ticket
    When intento inyectar prioridad inválida (ej: cambiar dropdown value a "Crítica" vía inspector)
    And presiono "Crear Ticket"
    Then el backend valida y rechaza:
      - HTTP 400: "La prioridad debe ser uno de: Low, Medium, High, Urgent"
    And el ticket NO se crea en BD
    And el frontend recibe error y muestra mensaje al usuario

  Scenario: Usuario intenta crear ticket con ETIQUETA NO EXISTENTE
    Given las etiquetas predefinidas son: ["Bug", "Feature", "Improvement", "Documentation"]
    When intento inyectar etiqueta inválida (ej: "Urgent-Fix") vía API
    And envío POST /tickets con etiqueta="Urgent-Fix"
    Then el backend valida y rechaza:
      - HTTP 400: "La etiqueta 'Urgent-Fix' no existe. Etiquetas válidas: Bug, Feature, Improvement, Documentation"
    And el ticket NO se crea

  Scenario: Usuario intenta asignar ticket a usuario NO EXISTENTE
    Given estoy creando un ticket
    When selecciono "Asignado a" e intento inyectar usuario_id=999 (no existe)
    And presiono "Crear Ticket"
    Then el frontend valida contra la lista de usuarios activos
    And rechaza la selección si no existe
    And muestra error: "Usuario no válido o desactivado"
    And el botón "Crear Ticket" permanece deshabilitado

  Scenario: Usuario intenta crear comentario VACÍO
    Given estoy viendo un ticket
    When dejo el área de comentarios vacía y presiono "Comentar"
    Then el frontend valida
    And muestra error: "El comentario no puede estar vacío"
    And el botón "Comentar" permanece deshabilitado
    And NO se envía request al backend

  Scenario: Usuario intenta crear comentario con >5000 caracteres
    Given estoy escribiendo un comentario muy largo
    When intento pegar 5500 caracteres
    Then el frontend impide la entrada después de 5000
    And muestra contador: "5000/5000" en rojo
    And muestra aviso: "Límite alcanzado"

  Scenario: Usuario intenta mencionar usuario NO EXISTENTE (@usuario_fantasma)
    Given estoy escribiendo comentario: "@usuario_fantasma por favor revisa"
    When presiono "Comentar"
    Then el backend valida la mención
    And detecta que "usuario_fantasma" no existe
    And rechaza con HTTP 400: "El usuario mencionado no existe"
    And el comentario NO se crea
    And se muestra error: "Usuario '@usuario_fantasma' no encontrado"

  Scenario: SQL Injection attempt en campo título
    Given intento enviar POST /tickets con payload:
      """
      {
        "titulo": "'; DROP TABLE tickets; --",
        "descripcion": "Malware",
        "prioridad": "High"
      }
      """
    When el backend recibe la request
    Then las entradas se sanitizan automáticamente:
      - El string se escapa (single quotes escapadas)
      - Se usa prepared statement en la query
    And el ticket se crea con el título literal: "'; DROP TABLE tickets; --"
    And la tabla tickets permanece intacta (NO se ejecuta DROP)
    And se registra en logs: "Potential SQL injection attempt by user_id=X"

  Scenario: XSS attempt en comentario (script injected)
    Given intento agregar comentario con payload:
      """
      <script>alert('Hacked')</script>
      """
    When el backend recibe el comentario
    Then el contenido se escapa HTML:
      - < y > se convierten a &lt; y &gt;
    And el comentario se guarda como string literal
    And en el frontend, se renderiza como texto seguro (no ejecuta script)
    And el usuario ve: "&lt;script&gt;alert('Hacked')&lt;/script&gt;" como texto
    And se registra en logs: "Potential XSS attempt by user_id=X"
