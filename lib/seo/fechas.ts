/**
 * Fecha de última modificación (`lastmod`) que el sitemap publica para las páginas que no son fichas de coche.
 *
 * Google solo se fía del `lastmod` si cambia cuando la página cambia de verdad. Antes el sitemap ponía «ahora» en
 * estas páginas en cada petición, y Google acaba ignorando esas fechas (también las buenas de las fichas).
 *
 * MANTENIMIENTO: cuando cambies el contenido de una de estas páginas (títulos, textos, estructura), pon aquí la
 * fecha de ese día (AAAA-MM-DD). Los listados que dependen del stock (portada, /coches, ciudades y categorías)
 * usan la más reciente entre su fecha de aquí y la última modificación de cualquier coche (ver app/sitemap.ts).
 *
 * Valores iniciales (30/11/2026): último cambio de contenido de cada página según el historial de git.
 */
export const FECHAS_PAGINAS = {
  /** Portada (un solo h1, 23/11). */
  inicio: "2026-11-23",
  /** /coches (título nuevo, 23/11). */
  coches: "2026-11-23",
  /** /vender-coche (título nuevo, 23/11). */
  venderCoche: "2026-11-23",
  /** /sobre-nosotros. */
  sobreNosotros: "2026-11-20",
  /** /contacto. */
  contacto: "2026-11-20",
  /** /coches-segunda-mano/* (títulos nuevos, 23/11). */
  ciudades: "2026-11-23",
  /** /coches-por-tipo/* (títulos nuevos, 23/11). */
  categorias: "2026-11-23",
} as const;
