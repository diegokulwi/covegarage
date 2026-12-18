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
  /** Portada (un solo h1, 23/11; «Garantía incluida» sin los 80 puntos, 18/12). */
  inicio: "2026-12-18",
  /** /coches (título nuevo, 23/11). */
  coches: "2026-11-23",
  /** /vender-coche (título nuevo, 23/11; «Barcelona» en el título grande, preguntas nuevas, descripción y vista previa al compartir, 18/12). */
  venderCoche: "2026-12-18",
  /** /sobre-nosotros (sin los 80 puntos, 18/12). */
  sobreNosotros: "2026-12-18",
  /** /contacto. */
  contacto: "2026-11-20",
  /** /coches-segunda-mano/* (títulos nuevos, 23/11; descripciones de Madrid y Valencia y texto nuevo de Barcelona, 17/12; sin los 80 puntos, 18/12). */
  ciudades: "2026-12-18",
  /** /coches-por-tipo/* (títulos nuevos, 23/11; sin los 80 puntos, 18/12). */
  categorias: "2026-12-18",
  /**
   * Plantilla de TODAS las fichas de coche (/coches/[slug]): datos estructurados el 1/12, descripción para Google el
   * 2/12, título de las vendidas con sus km el 17/12. Esos cambios no tocan `updated_at` en la base de datos, así que
   * cada ficha publica la más reciente entre su `updated_at` y esta fecha. Súbela cuando cambies la plantilla de la
   * ficha (app/(site)/coches/[slug], CarDetail…).
   */
  fichas: "2026-12-17",
} as const;
