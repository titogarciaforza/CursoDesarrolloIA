# Mini Jira MVP — Hitos del Proyecto

> Resumen extraído de `ESTADO_FINAL.md` (2 de Mayo de 2026).

---

## ✅ Fase 1: Análisis & Diseño — COMPLETADA

| Entregable | Archivo | Estado |
|---|---|---|
| PRD / Requisitos funcionales | `specs.md` | ✅ |
| Historias de usuario (3 US + 2 EC) | `BACKLOG.md` | ✅ |
| Decisión arquitectónica (PostgreSQL vs MongoDB) | `ADR-001-database-selection.md` | ✅ |
| Modelo C4 (L1–L4) | `C4_MODEL_CONTAINERS.md` | ✅ |
| 18 diagramas Mermaid + flujos de secuencia | `mermaid_design.md` | ✅ |
| Schema BD (9 tablas + 5 triggers) | `init_db.sql` | ✅ |
| Mock data realista (25+ inserts) | `seed_mockdata.sql` | ✅ |
| Guía de setup PostgreSQL | `DATABASE_SETUP.md` | ✅ |
| Matriz de riesgos | Documentada en 4 archivos | ✅ |

---

## 🚀 Fase 2: Implementación — Pendiente

### Week 1
- [ ] Autenticación JWT + bcrypt (**US-002**)
- [ ] CRUD Tickets + Máquina de Estados (**US-001**)
- [ ] Setup backend completado
- [ ] Setup frontend completado

**Hito:** Auth en funcionamiento + CRUD básico de tickets.

---

### Week 2
- [ ] Comentarios + Email + Menciones (**US-003**)
- [ ] Tests de concurrencia / optimistic locking (**EC-001**)
- [ ] Tests de validación de entradas / seguridad (**EC-002**)
- [ ] Validación de performance (< 500 ms p95)

**Hito:** Flujo end-to-end funcional · 60 % cobertura de tests.

---

### Week 3
- [ ] Dashboard + Filtros guardados
- [ ] QA + corrección de bugs
- [ ] Documentación API (Swagger)
- [ ] Runbook de deployment

**Hito:** MVP listo · Deployment preparado.

---

### Launch
**Fecha objetivo:** Inicio de Junio 2026 (post testing de MVP)

---

## 📊 Métricas de Éxito

| Métrica | Target |
|---|---|
| API Response Time (p95) | < 500 ms |
| Page Load Time | < 2 s |
| Concurrencia soportada | 10 usuarios simultáneos |
| Cobertura de tests | ≥ 80 % |
| Adopción del equipo (semana 4) | 100 % |
| Consistencia de datos | 100 % (ACID) |

---

## 🗺️ Orden de Implementación Recomendado

```
1. US-002  → Autenticación & Roles (base de todo lo demás)
2. US-001  → CRUD Tickets + Máquina de Estados
3. US-003  → Comentarios + Menciones + Email
4. EC-001  → Edición concurrente (optimistic locking)
5. EC-002  → Validación de entradas (seguridad)
```

---

> **Aprobado por:** Marcos (Tech Lead) · Laura (PO) · Roberto (PM)
