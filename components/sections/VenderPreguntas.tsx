import type { ReactNode } from "react";
import Link from "next/link";

// Preguntas de quien quiere vender su coche, debajo del formulario de /vender-coche.
// Cada respuesta repite datos que la web ya publica en otras partes (esta misma página, la portada, /contacto y las
// preguntas frecuentes): si allí cambia la documentación, los plazos, el cobro o la gestión de venta, cámbialo aquí también.
// Es texto plano a propósito: el bloque de preguntas frecuentes del pie ya lleva los datos estructurados FAQPage y una
// página no debe llevar dos.
const enlace = "font-semibold text-brand-600 hover:text-brand-700 underline underline-offset-2 transition-colors";

const preguntas: { pregunta: string; respuesta: ReactNode }[] = [
  {
    pregunta: "¿Cuánto cuesta la tasación?",
    respuesta:
      "Nada. La tasación es gratuita y sin compromiso, y no hay gastos ni comisiones ocultas. Solo te hacemos una oferta real de compra directa.",
  },
  {
    pregunta: "¿Cuánto tarda?",
    respuesta:
      "Rellenar el formulario solo lleva 2 minutos. Si prefieres llamar, en 5 minutos te damos una estimación por teléfono. Respondemos en menos de 2 horas en horario de atención.",
  },
  {
    pregunta: "¿Qué papeles necesito para vender mi coche?",
    respuesta:
      "Lo básico: tu DNI, el permiso de circulación y la ficha técnica. El coche debe tener la ITV en vigor, pero no hace falta que traigas el papel: nosotros lo comprobamos. Del resto del papeleo nos encargamos nosotros.",
  },
  {
    pregunta: "¿Cuándo cobro?",
    respuesta:
      "Al firmar. Si la oferta te convence, firmamos y cobras al momento, con pago seguro y sin esperar meses a que aparezca un comprador.",
  },
  {
    pregunta: "¿Tengo que comprar otro coche para vender el mío?",
    respuesta: (
      <>
        No. Lo tasamos y podemos comprarlo igual. Y si quieres cambiar de coche, también puedes dejarlo como parte del
        pago: descontamos su valor del precio del coche que compres. Mira los{" "}
        <Link href="/coches-segunda-mano/barcelona" className={enlace}>
          coches de segunda mano disponibles en Barcelona
        </Link>
        .
      </>
    ),
  },
  {
    pregunta: "¿Y si no llegamos a un acuerdo de precio?",
    respuesta:
      "No pasa nada. Si la oferta no te convence o no tienes prisa por vender, te ofrecemos gestionar la venta de tu coche sin coste. Nos encargamos de todo.",
  },
];

export default function VenderPreguntas() {
  return (
    <section className="py-16 bg-white border-t border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-black text-dark-900 mb-8">Preguntas sobre vender tu coche en Barcelona</h2>
        <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {preguntas.map((p) => (
            <li key={p.pregunta} className="rounded-xl border border-slate-200 p-6">
              <h3 className="text-lg font-black text-dark-900 mb-2">{p.pregunta}</h3>
              <p className="text-slate-500 text-sm leading-relaxed">{p.respuesta}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
