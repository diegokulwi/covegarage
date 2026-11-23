import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Catálogo de coches de segunda mano",
  description:
    "Explora nuestro catálogo de coches de segunda mano en Barcelona: SUVs, cabrios, automáticos y más. Todos revisados, con garantía de 12 meses y trato directo.",
  alternates: {
    canonical: "/coches",
  },
};

export default function CochesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
