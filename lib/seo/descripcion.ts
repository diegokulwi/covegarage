import type { Car } from "@/types/car";
import { formatCarTitle, formatKm, formatPrice } from "@/lib/utils/formatters";

/** Máximo de caracteres para que Google enseñe la descripción entera y no la corte a media frase. */
export const DESCRIPCION_MAX = 155;

const sinEspaciosDuros = (s: string) => s.replace(/ /g, " ");

/**
 * Meta descripción de la ficha de un coche: el texto gris que Google enseña bajo el título.
 *
 * Es la «opción B» que eligió el dueño el 2/12/2026. Usa solo datos reales del coche y las promesas que la web ya
 * hace (garantía de 12 meses y visita con cita previa); no dice «revisión de 80 puntos». Siempre cabe entera (≤155).
 * Antes era `${título} en venta… ${descripcion.substring(0, 120)}...` y salía de 194 a 208 caracteres, cortada.
 */
export function descripcionFicha(car: Car): string {
  const titulo = formatCarTitle(car.marca, car.modelo, car.año);
  const km = formatKm(car.kilometraje);

  if (car.estado === "vendido") {
    return recortar(
      `Este ${titulo} (${km}, ${car.combustible}) ya está vendido. Descubre los coches de segunda mano que tenemos ahora en Barcelona.`
    );
  }
  // El dueño no eligió texto para «reservado» (solo para en venta y vendido): mismo estilo que el de vendido.
  if (car.estado === "reservado") {
    return recortar(
      `Este ${titulo} (${km}, ${car.combustible}) está reservado. Descubre los coches de segunda mano que tenemos ahora en Barcelona.`
    );
  }

  const datos = `${titulo} de segunda mano, ${km}, ${car.combustible}, ${car.transmision}.`;
  const garantia =
    car.precio > 0
      ? `${sinEspaciosDuros(formatPrice(car.precio))} con garantía de 12 meses.`
      : "Con garantía de 12 meses.";
  const completa = `${datos} ${garantia} Ven a verlo con cita previa en Barcelona.`;
  // Nombre de coche muy largo: se quita la invitación final antes de cortar nada.
  return completa.length <= DESCRIPCION_MAX ? completa : recortar(`${datos} ${garantia}`);
}

/** Último recurso: corta en un espacio (sin partir palabras) y lo marca con «…». */
function recortar(texto: string): string {
  const t = sinEspaciosDuros(texto);
  if (t.length <= DESCRIPCION_MAX) return t;
  const corte = t.lastIndexOf(" ", DESCRIPCION_MAX - 1);
  return t.slice(0, corte > 0 ? corte : DESCRIPCION_MAX - 1).replace(/[\s,.:;]+$/, "") + "…";
}
