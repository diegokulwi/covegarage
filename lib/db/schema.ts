/**
 * Tablas de la base de datos y carga inicial.
 *
 * `ensureReady()` crea las tablas que falten y, la primera vez, copia los datos que hoy viven en
 * lib/data/* (coches, reseñas y preguntas frecuentes) a la base de datos, para que la web siga
 * mostrando exactamente lo mismo. Después la fuente de verdad es la base de datos: lo que se cambia
 * en el panel manda y lib/data/* queda solo como copia inicial / plan B si la base de datos no está configurada.
 */
import { isDbConfigured, query, queryOne, withTransaction } from "@/lib/db";
import { mockCars } from "@/lib/data/mockCars";
import { faqs } from "@/lib/data/faqs";
import { siteContent } from "@/lib/data/mockSettings";

const SCHEMA_VERSION = 5;

/**
 * Portadas nuevas (fondo blanco de estudio con el logo, diciembre de 2026). Los coches que ya estaban en la base de datos
 * siguen apuntando a la portada oscura de antes: una sola vez (bandera "covers_estudio_2026_12") se cambia la PRIMERA foto
 * de cada coche, y solo si sigue siendo exactamente la de antes (si el dueño ya la cambió desde el panel, no se toca).
 * Pares [antes, después]. Los archivos viejos se dejan en public/coches por si hiciera falta volver atrás.
 * No depende de SCHEMA_VERSION: tiene su propia bandera y se aplica en ensureReady() (ver applyCoverSwaps).
 */
const COVER_SWAPS_FLAG = "covers_estudio_2026_12";
const COVER_SWAPS: Array<[string, string]> = [
  ["/coches/renault megane/megane1-v2.jpg", "/coches/renault megane/megane1-estudio.jpg"],
  ["/coches/bmw serie 1 cabrio/cabrio1-v2.jpg", "/coches/bmw serie 1 cabrio/cabrio1-estudio.jpg"],
  ["/coches/seat ateca/ateca1-v2.jpg", "/coches/seat ateca/ateca1-estudio.jpg"],
  ["/coches/seat ibiza rojo/ibiza1-v2.jpg", "/coches/seat ibiza rojo/ibiza1-estudio.jpg"],
  ["/coches/hyundai i20/hyundai1-v2.jpg", "/coches/hyundai i20/hyundai1-estudio.jpg"],
  ["/coches/audi a1/audi1-v2.jpg", "/coches/audi a1/audi1-estudio.jpg"],
  ["/coches/bmw x5/bmw1.jpg", "/coches/bmw x5/bmw1-estudio.jpg"],
  ["/coches/seat ibiza gris/ibiza1-v2.jpg", "/coches/seat ibiza gris/ibiza1-estudio.jpg"],
  ["/coches/mini cooper clubman/clubman1-v2.jpg", "/coches/mini cooper clubman/clubman1-estudio.jpg"],
  ["/coches/seat leon gris/leon1-v2.jpg", "/coches/seat leon gris/leon1-estudio.jpg"],
  ["/coches/bmw serie 5 - 550D/BMW1-removebg-preview-v2.png", "/coches/bmw serie 5 - 550D/BMW1-estudio.jpg"],
  ["/coches/vw polo blanco/polo1-v2.jpg", "/coches/vw polo blanco/polo1-estudio.jpg"],
  ["/coches/toyota yaris/yaris1-v2.jpg", "/coches/toyota yaris/yaris1-estudio.jpg"],
  ["/coches/vw polo naranja/polo1-v2.jpg", "/coches/vw polo naranja/polo1-estudio.jpg"],
  ["/coches/citroen c4 gran picasso/picasso1-v2.jpg", "/coches/citroen c4 gran picasso/picasso1-estudio.jpg"],
  ["/coches/vw polo blanco2/polo1.jpg", "/coches/vw polo blanco2/polo1-estudio.jpg"],
  ["/coches/seat ibiza negro/ibiza1.jpg", "/coches/seat ibiza negro/ibiza1-estudio.jpg"],
  ["/coches/Ford focus/focus1.jpg", "/coches/Ford focus/focus1-estudio.jpg"],
  ["/coches/vw touran/touran-portada.jpg", "/coches/vw touran/touran-portada-estudio.jpg"],
  ["/coches/vw tiguan azul/tiguan-portada.jpg", "/coches/vw tiguan azul/tiguan-portada-estudio.jpg"],
  ["/coches/vw polo blanco3/polo-portada.jpg", "/coches/vw polo blanco3/polo-portada-estudio.jpg"],
];

/**
 * Segunda tanda de portadas (18/12/2026): las mismas 21, rehechas con una sombra más realista bajo el coche (la sombra media
 * que eligió el dueño; las anteriores parecían flotar). Mismo esquema y bandera propia ("covers_estudio2_2026_12"): se cambia la
 * PRIMERA foto de cada coche solo si sigue siendo exactamente la de la tanda anterior (-estudio.jpg → -estudio2.jpg); si el dueño
 * ya la cambió desde el panel, no se toca. Se aplica DESPUÉS de la primera (ver ensureReady). Los archivos -estudio.jpg se dejan
 * en public/coches por si hiciera falta volver atrás.
 */
const COVER_SWAPS_2_FLAG = "covers_estudio2_2026_12";
const COVER_SWAPS_2: Array<[string, string]> = COVER_SWAPS.map(([, estudio]): [string, string] => [
  estudio,
  estudio.replace(/-estudio\.jpg$/, "-estudio2.jpg"),
]);

/**
 * Sin «revisión de 80 puntos» (pedido del dueño, 18/12/2026). La respuesta nº 1 de las preguntas frecuentes vive en la base de datos
 * (se copió de lib/data/faqs.ts al empezar), así que cambiar el archivo no basta: una sola vez (bandera "faq_sin_80_puntos_2026_12")
 * se reescribe, y solo si sigue siendo exactamente el texto de antes (si el dueño ya la cambió desde el panel, no se toca).
 */
const FAQ_SIN_80_FLAG = "faq_sin_80_puntos_2026_12";
const FAQ_SIN_80_ANTES =
  "Sí. Todos los vehículos incluyen garantía mecánica de 12 meses y pasan una revisión de 80 puntos antes de la venta.";
const FAQ_SIN_80_DESPUES = "Sí. Todos los vehículos incluyen garantía mecánica de 12 meses y están revisados antes de la venta.";

/**
 * Coches nuevos que se publican desde el código y no desde el panel: el MINI Clubman 2008 y el Mercedes Clase A 2018 (18/12/2026).
 * Como la base de datos manda, añadirlos a lib/data/mockCars.ts no basta: una sola vez (bandera "new_cars_mini_mercedes_2026_12")
 * se insertan con la misma lógica que el alta del panel (lib/admin/cars.ts): id correlativo y al final de la lista. Si su dirección
 * ya existe (p. ej. el dueño los dio de alta a mano antes) no se duplica ni se pisa nada.
 */
const NEW_CARS_FLAG = "new_cars_mini_mercedes_2026_12";
const NEW_CARS_SLUGS = ["mini-clubman-cooper-16-120cv-2008", "mercedes-clase-a-200-amg-line-163cv-2018"];

/** Tercer alta desde el código (21/12/2026): el Audi A1 1.2 TFSI de 2013. Mismo esquema, con su propia bandera ("new_cars_audi_a1_2013_2026_12"). */
const NEW_CARS_2_FLAG = "new_cars_audi_a1_2013_2026_12";
const NEW_CARS_2_SLUGS = ["audi-a1-12-tfsi-86cv-2013"];

/**
 * Orden de las fotos y fotos nuevas (21/12/2026): el dueño pasó al final la foto de la llanta en el Citroën Grand C4 Picasso y en el VW Polo
 * blanco, y el VW Tiguan estrena fotos y portada. La lista de fotos de cada coche vive en la base de datos, así que cambiar
 * lib/data/mockCars.ts no basta: una sola vez (bandera "image_lists_2026_12_21") se sustituye la lista entera de cada coche por la de
 * mockCars.ts, y solo si la base de datos sigue con exactamente la lista de antes (si el dueño ya la cambió desde el panel, no se toca).
 * Pares [id del coche, lista de antes]. Los archivos que dejan de usarse se quedan en public/coches.
 */
const IMAGE_LISTS_FLAG = "image_lists_2026_12_21";
const fotosDe = (carpeta: string, nombres: string[]) => nombres.map((n) => `/coches/${carpeta}/${n}`);
const IMAGE_LISTS_ANTES: Array<[string, string[]]> = [
  [
    "16",
    fotosDe("citroen c4 gran picasso", [
      "picasso1-estudio2.jpg",
      "picasso2-v2.jpeg",
      "picasso3-v2.jpeg",
      "picasso4-v2.jpeg",
      "picasso5-v2.jpeg",
      "picasso6-v2.jpeg",
      "picasso7.jpeg",
      "picasso8.jpeg",
      "picasso9.jpeg",
      "picasso10.jpeg",
      "picasso11.jpeg",
      "picasso12.jpeg",
    ]),
  ],
  [
    "21",
    fotosDe("vw tiguan azul", [
      "tiguan-portada-estudio2.jpg",
      "tiguan2.jpeg",
      "tiguan3.jpeg",
      "tiguan4.jpeg",
      "tiguan5.jpeg",
      "tiguan6.jpeg",
      "tiguan7.jpeg",
      "tiguan8.jpeg",
      "tiguan9.jpeg",
      "tiguan10.jpeg",
      "tiguan11.jpeg",
      "tiguan12.jpeg",
      "tiguan13.jpeg",
    ]),
  ],
  [
    "22",
    fotosDe("vw polo blanco3", [
      "polo-portada-estudio2.jpg",
      "polo2.jpeg",
      "polo3.jpeg",
      "polo4.jpeg",
      "polo5.jpeg",
      "polo6.jpeg",
      "polo7.jpeg",
      "polo8.jpeg",
      "polo9.jpeg",
      "polo10.jpeg",
    ]),
  ],
];

const TABLES = [
  "app_meta",
  "cars",
  "slug_redirects",
  "clients",
  "inquiries",
  "testimonials",
  "faqs",
  "admin_users",
  "rate_events",
  "audit_log",
  "car_videos",
  "acc_entries",
  "acc_vehicles",
  "acc_links",
];

// Supabase publica por su API todas las tablas del esquema "public". Se activa la seguridad por filas SIN ninguna
// regla (por esa API no entra nadie) y se quitan los permisos a sus roles públicos. La web y el panel entran con la
// conexión directa a Postgres (rol dueño de las tablas), que no se ve afectada. En otros Postgres no cambia nada.
const SECURITY = `
${TABLES.map((t) => `alter table ${t} enable row level security;`).join("\n")}
do $$
declare t text;
begin
  foreach t in array array[${TABLES.map((t) => `'${t}'`).join(",")}] loop
    if exists (select 1 from pg_roles where rolname = 'anon') then
      execute format('revoke all on table public.%I from anon', t);
    end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then
      execute format('revoke all on table public.%I from authenticated', t);
    end if;
  end loop;
end $$;
`;

const DDL = `
create table if not exists app_meta (
  key text primary key,
  value jsonb not null default 'null'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists cars (
  id text primary key,
  position integer not null default 0,
  slug text not null unique,
  estado text not null default 'disponible',
  data json not null,
  sold_at date,
  sold_price integer,
  sold_client_id integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists cars_estado_idx on cars (estado);

create table if not exists slug_redirects (
  old_slug text primary key,
  car_id text not null,
  created_at timestamptz not null default now()
);

create table if not exists clients (
  id serial primary key,
  name text not null default '',
  phone text not null default '',
  phone_norm text not null default '',
  email text not null default '',
  email_norm text not null default '',
  status text not null default 'nuevo',
  source text not null default 'manual',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists clients_phone_idx on clients (phone_norm);
create index if not exists clients_email_idx on clients (email_norm);

create table if not exists inquiries (
  id serial primary key,
  client_id integer not null references clients (id) on delete cascade,
  kind text not null,
  car_id text,
  car_label text not null default '',
  message text not null default '',
  payload jsonb not null default '{}'::jsonb,
  source text not null default 'web',
  is_new boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists inquiries_client_idx on inquiries (client_id, created_at desc);
create index if not exists inquiries_created_idx on inquiries (created_at desc);

create table if not exists testimonials (
  id serial primary key,
  position integer not null default 0,
  name text not null,
  text text not null,
  rating integer not null default 5,
  date_label text not null default '',
  published boolean not null default true
);

create table if not exists faqs (
  id serial primary key,
  position integer not null default 0,
  question text not null,
  answer text not null,
  published boolean not null default true
);

create table if not exists admin_users (
  id serial primary key,
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

create table if not exists rate_events (
  id bigserial primary key,
  bucket text not null,
  key text not null,
  at timestamptz not null default now()
);
create index if not exists rate_events_idx on rate_events (bucket, key, at desc);

create table if not exists audit_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  user_email text not null default '',
  action text not null,
  entity text not null default '',
  entity_id text not null default '',
  summary text not null default ''
);
create index if not exists audit_at_idx on audit_log (at desc);

create table if not exists car_videos (
  id serial primary key,
  car_id text not null references cars (id) on delete cascade,
  title text not null default '',
  url text not null,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists car_videos_car_idx on car_videos (car_id, position, id);

-- Contabilidad: el libro diario del Excel (se sustituye entero cada vez que se sube el archivo) y los nombres de los coches.
create table if not exists acc_entries (
  id serial primary key,
  position integer not null default 0,
  num integer,
  fecha date not null,
  concepto text not null default '',
  coche text not null default '',
  categoria text not null default '',
  tipo text not null default '',
  quien text not null default '',
  importe numeric(12, 2) not null default 0,
  observaciones text not null default ''
);
create index if not exists acc_entries_fecha_idx on acc_entries (fecha, position);
create index if not exists acc_entries_coche_idx on acc_entries (coche);
create table if not exists acc_vehicles (
  plate text primary key,
  nombre text not null default '',
  fecha_compra date
);

-- Contabilidad, datos que NO vienen del Excel (no se borran al subirlo): qué coche de la web es cada matrícula (para
-- el precio de venta) y los coches en gestión de venta con el precio acordado con su dueño. Privado, no llega a la web.
create table if not exists acc_links (
  plate text primary key,
  car_id text references cars (id) on delete set null,
  kind text not null default '',
  agreed_price numeric(12, 2),
  updated_at timestamptz not null default now()
);
`;

declare global {
  // eslint-disable-next-line no-var
  var __cgReady: Promise<void> | undefined;
}

async function currentVersion(): Promise<number> {
  try {
    const row = await queryOne<{ value: number }>("select value from app_meta where key = 'schema_version'");
    return Number(row?.value ?? 0);
  } catch (e: any) {
    if (e?.code === "42P01") return 0; // la tabla aún no existe
    throw e;
  }
}

async function migrateAndSeed(): Promise<void> {
  await withTransaction(async (q) => {
    await q("select pg_advisory_xact_lock(727001)");
    await q(
      `create table if not exists app_meta (
         key text primary key,
         value jsonb not null default 'null'::jsonb,
         updated_at timestamptz not null default now()
       )`
    );
    // Otra instancia puede haber terminado mientras esperábamos el bloqueo.
    const done = await q<{ value: number }>("select value from app_meta where key = 'schema_version'");
    if (Number(done[0]?.value ?? 0) >= SCHEMA_VERSION) return;

    await q(DDL);
    await q(SECURITY);

    const flag = async (key: string) =>
      (await q("select 1 from app_meta where key = $1", [key])).length > 0;
    const setFlag = (key: string) =>
      q(
        "insert into app_meta (key, value) values ($1, 'true'::jsonb) on conflict (key) do nothing",
        [key]
      );

    if (!(await flag("seeded_cars"))) {
      for (let i = 0; i < mockCars.length; i++) {
        const c = mockCars[i];
        await q(
          `insert into cars (id, position, slug, estado, data)
           values ($1, $2, $3, $4, $5::json) on conflict (id) do nothing`,
          [c.id, i, c.slug, c.estado, JSON.stringify(c)]
        );
      }
      await setFlag("seeded_cars");
    }

    if (!(await flag("seeded_faqs"))) {
      for (let i = 0; i < faqs.length; i++) {
        await q("insert into faqs (position, question, answer) values ($1, $2, $3)", [
          i,
          faqs[i].pregunta,
          faqs[i].respuesta,
        ]);
      }
      await setFlag("seeded_faqs");
    }

    if (!(await flag("seeded_testimonials"))) {
      const t = siteContent.testimonios;
      for (let i = 0; i < t.length; i++) {
        await q(
          "insert into testimonials (position, name, text, rating, date_label) values ($1, $2, $3, $4, $5)",
          [i, t[i].nombre, t[i].texto, t[i].puntuacion, t[i].fecha]
        );
      }
      await setFlag("seeded_testimonials");
    }

    await q(
      `insert into app_meta (key, value) values ('schema_version', $1::jsonb)
       on conflict (key) do update set value = excluded.value, updated_at = now()`,
      [JSON.stringify(SCHEMA_VERSION)]
    );
  });
}

/**
 * Cambia, una sola vez por bandera, la primera foto (portada) de los coches que siguen con la de antes (ver COVER_SWAPS y COVER_SWAPS_2).
 * Seguro en paralelo: el bloqueo y la bandera dentro de la transacción hacen que solo una instancia la aplique.
 */
async function applyCoverSwaps(bandera: string, pares: Array<[string, string]>): Promise<void> {
  if (await queryOne("select 1 as ok from app_meta where key = $1", [bandera])) return;
  await withTransaction(async (q) => {
    await q("select pg_advisory_xact_lock(727001)");
    if ((await q("select 1 from app_meta where key = $1", [bandera])).length > 0) return;
    const swaps = new Map(pares);
    // Solo las filas que aún llevan la portada de antes, y bloqueadas hasta terminar: si el panel guarda un coche a la vez,
    // espera a que acabemos en vez de que le pisemos el cambio.
    const rows = await q<{ id: string; data: { imagenes?: unknown[] } }>(
      "select id, data from cars where data->'imagenes'->>0 = any($1::text[]) for update",
      [pares.map(([antes]) => antes)]
    );
    for (const row of rows) {
      const first = row.data?.imagenes?.[0];
      const to = typeof first === "string" ? swaps.get(first) : undefined;
      if (!to || !row.data.imagenes) continue; // ya cambiada desde el panel (o sin foto): no se toca
      row.data.imagenes[0] = to;
      await q("update cars set data = $2::json, updated_at = now() where id = $1", [row.id, JSON.stringify(row.data)]);
    }
    await q("insert into app_meta (key, value) values ($1, 'true'::jsonb) on conflict (key) do nothing", [
      bandera,
    ]);
  });
}

/**
 * Quita «80 puntos» de la respuesta nº 1 de las preguntas frecuentes, una sola vez (ver FAQ_SIN_80_*).
 * Mismo esquema que applyCoverSwaps: bloqueo + bandera dentro de la transacción; el `where answer = antes` evita pisar una edición del panel.
 */
async function applyFaqSin80Puntos(): Promise<void> {
  if (await queryOne("select 1 as ok from app_meta where key = $1", [FAQ_SIN_80_FLAG])) return;
  await withTransaction(async (q) => {
    await q("select pg_advisory_xact_lock(727001)");
    if ((await q("select 1 from app_meta where key = $1", [FAQ_SIN_80_FLAG])).length > 0) return;
    await q("update faqs set answer = $2 where answer = $1", [FAQ_SIN_80_ANTES, FAQ_SIN_80_DESPUES]);
    await q("insert into app_meta (key, value) values ($1, 'true'::jsonb) on conflict (key) do nothing", [
      FAQ_SIN_80_FLAG,
    ]);
  });
}

/**
 * Sustituye, una sola vez, la lista de fotos de los coches de IMAGE_LISTS_ANTES por la de lib/data/mockCars.ts (ver IMAGE_LISTS_FLAG).
 * Mismo esquema que applyCoverSwaps: bloqueo + bandera dentro de la transacción, y la fila bloqueada hasta terminar. Solo se cambia si
 * su lista sigue siendo exactamente la de antes, así que no se pisa nada que el panel haya guardado.
 */
async function applyImageLists(bandera: string, cambios: Array<[string, string[]]>): Promise<void> {
  if (await queryOne("select 1 as ok from app_meta where key = $1", [bandera])) return;
  await withTransaction(async (q) => {
    await q("select pg_advisory_xact_lock(727001)");
    if ((await q("select 1 from app_meta where key = $1", [bandera])).length > 0) return;
    for (const [id, antes] of cambios) {
      const despues = mockCars.find((c) => c.id === id)?.imagenes;
      if (!despues) continue;
      const rows = await q<{ data: { imagenes?: unknown } }>("select data from cars where id = $1 for update", [id]);
      const row = rows[0];
      if (!row || JSON.stringify(row.data?.imagenes) !== JSON.stringify(antes)) continue; // ya cambiada desde el panel (o sin ese coche): no se toca
      await q("update cars set data = $2::json, updated_at = now() where id = $1", [
        id,
        JSON.stringify({ ...row.data, imagenes: despues }),
      ]);
    }
    await q("insert into app_meta (key, value) values ($1, 'true'::jsonb) on conflict (key) do nothing", [bandera]);
  });
}

/**
 * Da de alta, una sola vez por bandera, los coches de la lista de direcciones tomándolos de lib/data/mockCars.ts (ver NEW_CARS_FLAG y NEW_CARS_2_FLAG).
 * Mismo esquema que las otras migraciones: bloqueo + bandera dentro de la transacción. La lógica de id y posición es la del alta del panel.
 */
async function applyNewCars(bandera: string, slugs: string[]): Promise<void> {
  if (await queryOne("select 1 as ok from app_meta where key = $1", [bandera])) return;
  await withTransaction(async (q) => {
    await q("select pg_advisory_xact_lock(727001)");
    if ((await q("select 1 from app_meta where key = $1", [bandera])).length > 0) return;
    for (const slug of slugs) {
      const car = mockCars.find((c) => c.slug === slug);
      if (!car) continue;
      // Ya existe (o esa dirección está en uso): no se duplica ni se pisa nada del panel.
      if ((await q("select 1 from cars where slug = $1", [slug])).length > 0) continue;
      const next = await q<{ n: number; pos: number }>(
        `select coalesce(max(case when id ~ '^[0-9]+$' then id::int end), 0) + 1 as n,
                coalesce(max(position), -1) + 1 as pos from cars`
      );
      const id = String(next[0].n);
      await q("insert into cars (id, position, slug, estado, data) values ($1, $2, $3, $4, $5::json)", [
        id,
        next[0].pos,
        slug,
        car.estado,
        JSON.stringify({ ...car, id }),
      ]);
      await q("delete from slug_redirects where old_slug = $1", [slug]);
    }
    await q("insert into app_meta (key, value) values ($1, 'true'::jsonb) on conflict (key) do nothing", [
      bandera,
    ]);
  });
}

/** Deja la base de datos lista (tablas + datos iniciales). Seguro de llamar muchas veces y en paralelo. */
export function ensureReady(): Promise<void> {
  if (!isDbConfigured()) return Promise.reject(new Error("DATABASE_URL no está configurada"));
  if (!globalThis.__cgReady) {
    globalThis.__cgReady = (async () => {
      if ((await currentVersion()) < SCHEMA_VERSION) await migrateAndSeed();
      await applyCoverSwaps(COVER_SWAPS_FLAG, COVER_SWAPS);
      await applyCoverSwaps(COVER_SWAPS_2_FLAG, COVER_SWAPS_2); // siempre después de la primera tanda
      await applyImageLists(IMAGE_LISTS_FLAG, IMAGE_LISTS_ANTES); // después de las portadas: las listas de antes ya llevan la portada -estudio2
      await applyFaqSin80Puntos();
      await applyNewCars(NEW_CARS_FLAG, NEW_CARS_SLUGS);
      await applyNewCars(NEW_CARS_2_FLAG, NEW_CARS_2_SLUGS); // siempre después de la primera tanda (ids correlativos)
    })().catch((e) => {
      globalThis.__cgReady = undefined; // reintentar en la siguiente petición
      throw e;
    });
  }
  return globalThis.__cgReady;
}

/** Atajo: asegura la base y ejecuta una consulta. */
export async function dbQuery<T extends Record<string, any> = Record<string, any>>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  await ensureReady();
  return query<T>(text, params);
}
