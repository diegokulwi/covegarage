import Link from "next/link";
import { ShieldCheck, Truck, RefreshCw } from "lucide-react";

// Texto extra de la página de la ciudad donde está la sede (Barcelona), debajo de los coches.
// Solo repite lo que la web ya dice en otras partes (preguntas frecuentes, «Cómo funciona» de la portada y la
// página de contacto): si allí cambia el horario, la garantía o los envíos, cámbialo aquí también.
const pasos = [
  { titulo: "Elige tu coche", texto: "Mira los coches disponibles en esta página o visítanos en Barcelona." },
  {
    titulo: "Pide información",
    texto: "Escríbenos por WhatsApp, llámanos o usa el formulario: te respondemos en menos de 2 horas en horario de atención.",
  },
  { titulo: "Prueba y decide", texto: "Visítanos con cita previa, prueba el coche y tómate tu tiempo, sin presiones." },
  {
    titulo: "Cierra el trato",
    texto:
      "Nos ocupamos de la documentación y de la transferencia; tú solo firmas. El cambio de nombre no está incluido en el precio y se suma aparte.",
  },
];

const enlace = "font-semibold text-brand-600 hover:text-brand-700 underline underline-offset-2 transition-colors";

export default function CiudadSedeInfo() {
  return (
    <section className="py-16 bg-white border-t border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-black text-dark-900 mb-8">Cómo comprar tu coche en Cove Garage BCN</h2>
        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-14">
          {pasos.map((paso, i) => (
            <li key={paso.titulo} className="rounded-xl border border-slate-200 p-6">
              <span
                className="flex w-10 h-10 items-center justify-center rounded-lg font-heading text-xl font-bold text-dark-900 mb-4"
                style={{ backgroundColor: "#7DC832" }}
                aria-hidden="true"
              >
                {i + 1}
              </span>
              <h3 className="text-lg font-black text-dark-900 mb-2">{paso.titulo}</h3>
              <p className="text-slate-500 text-sm leading-relaxed">{paso.texto}</p>
            </li>
          ))}
        </ol>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <ShieldCheck className="w-5 h-5 shrink-0" style={{ color: "#7DC832" }} />
              <h2 className="text-xl font-black text-dark-900">Qué incluye cada coche</h2>
            </div>
            <p className="text-slate-500 leading-relaxed">
              Todos los coches pasan una revisión de 80 puntos antes de la venta y llevan garantía mecánica de 12 meses.
              Antes de publicarlos comprobamos su historial completo: accidentes, número de propietarios y kilometraje
              real. Si quieres una garantía más completa (premium), tiene un coste adicional: consúltanos.
            </p>
          </div>

          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <Truck className="w-5 h-5 shrink-0" style={{ color: "#7DC832" }} />
              <h2 className="text-xl font-black text-dark-900">Entrega fuera de Barcelona</h2>
            </div>
            <p className="text-slate-500 leading-relaxed">
              ¿No vives en Barcelona? Puedes recoger el coche aquí o pedir el envío a domicilio a cualquier punto de
              España; el coste varía según el destino. Mira cómo funciona la entrega{" "}
              <Link href="/coches-segunda-mano/madrid" className={enlace}>
                en Madrid
              </Link>{" "}
              y{" "}
              <Link href="/coches-segunda-mano/valencia" className={enlace}>
                en Valencia
              </Link>
              .
            </p>
          </div>

          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <RefreshCw className="w-5 h-5 shrink-0" style={{ color: "#7DC832" }} />
              <h2 className="text-xl font-black text-dark-900">¿Tienes un coche para entregar?</h2>
            </div>
            <p className="text-slate-500 leading-relaxed">
              Tasamos tu coche y descontamos su valor del precio del coche que compres. También podemos comprarlo
              aunque no compres otro: así funciona{" "}
              <Link href="/vender-coche" className={enlace}>
                vender tu coche con nosotros
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
