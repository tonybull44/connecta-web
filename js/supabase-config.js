// ============================================================
// CONNECTA — configuración de Supabase
// ============================================================
// 1. Crea un proyecto gratis en https://supabase.com
// 2. Ve a Project Settings → API
// 3. Reemplaza los dos valores de abajo con los tuyos:
//    - "Project URL"          -> SUPABASE_URL
//    - "anon public" API key  -> SUPABASE_ANON_KEY
// 4. Corre el contenido de sql/schema.sql en el SQL Editor de tu proyecto
//    (Supabase → SQL Editor → New query → pegar → Run)
//
// La "anon public" key es segura para usarla en el navegador:
// está diseñada para eso y el acceso a los datos queda protegido
// por las reglas (Row Level Security) que crea sql/schema.sql.
// ============================================================

const SUPABASE_URL = 'TU_PROJECT_URL_AQUI';
const SUPABASE_ANON_KEY = 'TU_ANON_KEY_AQUI';
