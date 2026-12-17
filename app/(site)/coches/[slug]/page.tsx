import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import CarDetail from "@/components/cars/CarDetail";
import CarGrid from "@/components/cars/CarGrid";
import CarRequestSection from "@/components/sections/CarRequestSection";
import { getCarBySlug, getSimilarCars, getCars, getSlugRedirect } from "@/lib/services/cars";
// getCars is used only for generateStaticParams
import { formatCarTitle, formatKm, formatPrice } from "@/lib/utils/formatters";
import { jsonLd } from "@/lib/utils/jsonld";
import { BUSINESS_ID } from "@/lib/seo/business";
import { descripcionFicha } from "@/lib/seo/descripcion";
import { SITE_URL } from "@/lib/site";
import { Car } from "@/types/car";

const AVAILABILITY: Record<Car["estado"], string> = {
  disponible: "https://schema.org/InStock",
  reservado: "https://schema.org/Reserved",
  vendido: "https://schema.org/OutOfStock",
};

// Las fotos de los coches pueden ser archivos de la web ("/coches/…") o enlaces completos (fotos subidas desde el panel).
const absoluteUrl = (src: string) =>
  /^https?:\/\//i.test(src) ? src : `${SITE_URL}${encodeURI(src)}`;

// Ficha de vehículo (Schema.org Car + Offer) — precio, km y disponibilidad
// legibles directamente por Google y por las IA, sin tener que leer la página.
function buildCarJsonLd(car: Car) {
  return {
    "@context": "https://schema.org",
    "@type": "Car",
    name: formatCarTitle(car.marca, car.modelo, car.año),
    brand: { "@type": "Brand", name: car.marca },
    model: car.modelo,
    vehicleModelDate: car.año.toString(),
    mileageFromOdometer: {
      "@type": "QuantitativeValue",
      value: car.kilometraje,
      unitCode: "KMT",
    },
    fuelType: car.combustible.charAt(0).toUpperCase() + car.combustible.slice(1),
    vehicleTransmission: car.transmision.charAt(0).toUpperCase() + car.transmision.slice(1),
    ...(car.color ? { color: car.color } : {}),
    ...(car.puertas ? { numberOfDoors: car.puertas } : {}),
    image: car.imagenes[0] ? absoluteUrl(car.imagenes[0]) : undefined,
    url: `https://www.covegarage.es/coches/${car.slug}`,
    itemCondition: "https://schema.org/UsedCondition",
    offers: {
      "@type": "Offer",
      url: `https://www.covegarage.es/coches/${car.slug}`,
      availability: AVAILABILITY[car.estado],
      itemCondition: "https://schema.org/UsedCondition",
      // El vendedor es el negocio descrito en SiteChrome (mismo @id): Google une las dos fichas.
      seller: { "@id": BUSINESS_ID },
      ...(car.estado !== "vendido" ? { price: car.precio, priceCurrency: "EUR" } : {}),
    },
  };
}

interface Props {
  params: { slug: string };
}

export async function generateStaticParams() {
  const cars = await getCars();
  return cars.map((car) => ({ slug: car.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const car = await getCarBySlug(params.slug);
  if (!car) return {};

  const title = formatCarTitle(car.marca, car.modelo, car.año);
  // Las fichas vendidas llevan los km para que dos coches iguales (mismo modelo y año) no compartan título.
  const etiqueta =
    car.estado === "vendido" ? `Vendido, ${formatKm(car.kilometraje)}` : formatPrice(car.precio);
  return {
    title: `${title} en Barcelona — ${etiqueta}`,
    description: descripcionFicha(car),
    alternates: {
      canonical: `/coches/${car.slug}`,
    },
    openGraph: {
      title,
      description: car.descripcion.substring(0, 160),
      images: car.imagenes[0] ? [car.imagenes[0]] : [],
    },
  };
}

export default async function CarDetailPage({ params }: Props) {
  const car = await getCarBySlug(params.slug);

  if (!car) {
    // Si la dirección se cambió desde el panel, la antigua lleva a la nueva (redirección permanente).
    const nueva = await getSlugRedirect(params.slug);
    if (nueva) permanentRedirect(`/coches/${nueva}`);
    notFound();
  }

  const similar = await getSimilarCars(car.id);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(buildCarJsonLd(car)) }}
      />
      <CarDetail car={car} />

      {similar.length > 0 && (
        <section className="bg-slate-50 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-black text-dark-900 mb-8">
              Coches similares
            </h2>
            <CarGrid cars={similar} />
          </div>
        </section>
      )}

      <CarRequestSection />
    </>
  );
}
