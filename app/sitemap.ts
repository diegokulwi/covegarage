import { MetadataRoute } from "next";
import { loadAllCars, loadCarUpdatedDates } from "@/lib/services/cars";
import { ciudades } from "@/lib/data/ciudades";
import { categorias } from "@/lib/data/categorias";
import { FECHAS_PAGINAS } from "@/lib/seo/fechas";
import type { Car } from "@/types/car";

const BASE_URL = "https://www.covegarage.es";

// Se genera en cada petición (Google lo lee pocas veces al día): así siempre refleja los coches que hay en ese
// momento, sin depender de la caché de páginas. Con base de datos, lee de ahí; sin ella, de lib/data/mockCars.ts.
export const dynamic = "force-dynamic";

const fecha = (iso: string) => new Date(iso);
const masReciente = (a: Date, b: Date) => (a.getTime() >= b.getTime() ? a : b);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const cars = await loadAllCars();
  const actualizados = await loadCarUpdatedDates();

  // `lastmod` honesto: Google solo lo respeta si cambia cuando la página cambia de verdad (ver lib/seo/fechas.ts).
  // Ficha de coche: la última vez que se guardó en el panel (updated_at) y, si no hay base de datos, su fecha de publicación.
  const fechaCoche = (car: Car): Date => {
    const d = actualizados[car.slug] ?? new Date(car.fechaPublicacion);
    // La plantilla común de las fichas también cuenta como cambio (ver FECHAS_PAGINAS.fichas).
    return masReciente(Number.isNaN(d.getTime()) ? new Date(0) : d, fecha(FECHAS_PAGINAS.fichas));
  };
  // Los listados cambian cuando cambia cualquier coche (alta, precio, reservado, vendido…): fecha del último cambio.
  const ultimoCambioStock = cars.reduce((max, c) => masReciente(max, fechaCoche(c)), new Date(0));
  const listado = (propia: string) => masReciente(fecha(propia), ultimoCambioStock);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      lastModified: listado(FECHAS_PAGINAS.inicio),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${BASE_URL}/coches`,
      lastModified: listado(FECHAS_PAGINAS.coches),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/vender-coche`,
      lastModified: fecha(FECHAS_PAGINAS.venderCoche),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/sobre-nosotros`,
      lastModified: fecha(FECHAS_PAGINAS.sobreNosotros),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/contacto`,
      lastModified: fecha(FECHAS_PAGINAS.contacto),
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  const carRoutes: MetadataRoute.Sitemap = cars.map((car) => ({
    url: `${BASE_URL}/coches/${car.slug}`,
    lastModified: fechaCoche(car),
    changeFrequency: "weekly",
    priority: car.estado === "disponible" ? 0.8 : 0.4,
  }));

  const ciudadRoutes: MetadataRoute.Sitemap = ciudades.map((c) => ({
    url: `${BASE_URL}/coches-segunda-mano/${c.slug}`,
    lastModified: listado(FECHAS_PAGINAS.ciudades),
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const categoriaRoutes: MetadataRoute.Sitemap = categorias.map((c) => ({
    url: `${BASE_URL}/coches-por-tipo/${c.slug}`,
    lastModified: listado(FECHAS_PAGINAS.categorias),
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  return [...staticRoutes, ...carRoutes, ...ciudadRoutes, ...categoriaRoutes];
}
