/**
 * seed.ts — Inserta un usuario admin y tickets de prueba en SQLite.
 * Uso: npx tsx scripts/seed.ts
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from '../src/db/schema';

const client = createClient({
  url: `file:${process.env.DATABASE_URL ?? './db/minijira.db'}`,
});
const db = drizzle(client, { schema });

async function seed() {
  console.log('🌱 Seeding database...');

  // ── Usuario admin ────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('Admin@123', 10);

  const [admin] = await db
    .insert(schema.users)
    .values({
      name:         'Admin Demo',
      email:        'admin@minijira.dev',
      passwordHash,
      role:         'admin',
    })
    .onConflictDoNothing()
    .returning();

  if (!admin) {
    console.log('ℹ️  Usuario admin ya existía, saltando tickets...');
    process.exit(0);
  }

  console.log(`✅ Usuario admin creado: ${admin.email} (id: ${admin.id})`);

  // ── Tickets de prueba ────────────────────────────────────────────────────
  const ticketData = [
    { title: 'Diseñar pantalla de login',      state: 'Por Hacer'   as const, priority: 'High'   as const, label: 'Feature'       as const },
    { title: 'Implementar autenticación JWT',   state: 'En Progreso' as const, priority: 'Urgent' as const, label: 'Feature'       as const },
    { title: 'Setup base de datos SQLite',      state: 'Review'      as const, priority: 'High'   as const, label: 'Improvement'   as const },
    { title: 'Crear componente Kanban Board',   state: 'Listo'       as const, priority: 'Medium' as const, label: 'Feature'       as const },
    { title: 'Documentar API con Swagger',      state: 'Bloqueado'   as const, priority: 'Low'    as const, label: 'Documentation' as const },
    { title: 'Optimizar consultas N+1',         state: 'Por Hacer'   as const, priority: 'High'   as const, label: 'Bug'           as const },
    { title: 'Dashboard de métricas',           state: 'En Progreso' as const, priority: 'Medium' as const, label: 'Feature'       as const },
  ];

  const inserted = await db
    .insert(schema.tickets)
    .values(ticketData.map(t => ({ ...t, creatorId: admin.id, version: 1, updatedAt: Date.now() })))
    .returning();

  console.log(`✅ ${inserted.length} tickets creados.`);
  console.log('\n📋 Credenciales de prueba:');
  console.log('   Email:    admin@minijira.dev');
  console.log('   Password: Admin@123');
  console.log('\n🚀 Listo. Ejecuta "npm run dev" para iniciar el backend.');
}

seed().catch((e) => { console.error(e); process.exit(1); });
