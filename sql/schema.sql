-- ============================================================
-- CONNECTA — esquema de base de datos para el dashboard
-- Pega todo este archivo en Supabase → SQL Editor → New query → Run
-- ============================================================

-- Perfil de cada usuario (nombre + qué ruta le corresponde)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text,
  persona text check (persona in ('empresario', 'emprendedor', 'emprender')),
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id);

-- Progreso del programa (4 pasos + 8 sesiones), una fila por ítem marcado
create table if not exists public.progreso (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  clave text not null,
  completado boolean default false,
  actualizado_en timestamptz default now(),
  unique (user_id, clave)
);

alter table public.progreso enable row level security;

drop policy if exists "progreso_select_own" on public.progreso;
create policy "progreso_select_own"
  on public.progreso for select
  using (auth.uid() = user_id);

drop policy if exists "progreso_insert_own" on public.progreso;
create policy "progreso_insert_own"
  on public.progreso for insert
  with check (auth.uid() = user_id);

drop policy if exists "progreso_update_own" on public.progreso;
create policy "progreso_update_own"
  on public.progreso for update
  using (auth.uid() = user_id);

-- ============================================================
-- Nota sobre confirmación de email:
-- Por defecto Supabase exige confirmar el correo antes de poder
-- iniciar sesión. Para pruebas rápidas puedes desactivarlo en:
-- Authentication → Providers → Email → "Confirm email" (apágalo).
-- Para producción es mejor dejarlo activado.
-- ============================================================

-- ============================================================
-- Diagnóstico público (diagnostico.html)
-- Cualquier visitante puede ENVIAR su diagnóstico (solo si aceptó el
-- consentimiento), pero nadie puede leerlos desde el sitio: se revisan
-- en Supabase → Table Editor → diagnosticos (o con la service key).
-- ============================================================
create table if not exists public.diagnosticos (
  id uuid primary key default gen_random_uuid(),
  creado_en timestamptz default now(),
  nombre text,
  email text,
  whatsapp text,
  pais text,
  etapa text,
  consentimiento boolean not null default false,
  respuestas jsonb,
  resultado jsonb
);

alter table public.diagnosticos enable row level security;

drop policy if exists "diagnosticos_insert_publico" on public.diagnosticos;
create policy "diagnosticos_insert_publico"
  on public.diagnosticos for insert
  to anon, authenticated
  with check (consentimiento = true);
