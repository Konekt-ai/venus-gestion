"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type SVGProps } from "react";
import {
  IconoAjustes,
  IconoCaja,
  IconoCerrar,
  IconoConteo,
  IconoEntrada,
  IconoPersona,
  IconoHistorial,
  IconoInicio,
  IconoMenu,
  IconoPrenda,
  IconoRegresar,
  IconoSalida,
  IconoTianguis,
} from "@/components/iconos";
import { Logo } from "@/components/Logo";
import { creditoCorto, DESARROLLADOR } from "@/lib/marca";

/**
 * Navegacion principal.
 * En computadora es una barra lateral oscura, como la pared del local.
 * En celular es un menu arriba a la izquierda con todas las secciones (son
 * diez y en una barra de abajo no caben con su nombre). Dentro del
 * tianguis, ademas, sus pestanas van abajo, al alcance del pulgar.
 */

type Enlace = {
  href: string;
  texto: string;
  Icono: (p: SVGProps<SVGSVGElement> & { tamano?: number }) => React.ReactElement;
  exacto?: boolean;
};

const ENLACES: Enlace[] = [
  { href: "/", texto: "Inicio", Icono: IconoInicio, exacto: true },
  { href: "/modelos", texto: "Modelos", Icono: IconoPrenda },
  { href: "/tianguis", texto: "Tianguis", Icono: IconoTianguis },
  { href: "/salidas", texto: "Salidas", Icono: IconoSalida },
  { href: "/entradas", texto: "Entradas", Icono: IconoEntrada },
  { href: "/conteo", texto: "Conteo", Icono: IconoConteo },
  { href: "/ventas", texto: "Ventas", Icono: IconoCaja },
  { href: "/movimientos", texto: "Historial", Icono: IconoHistorial },
  // No hay icono de persona en la familia; la etiqueta hace de gafete,
  // que es lo mas cercano a "quien trabaja aqui".
  { href: "/personal", texto: "Personal", Icono: IconoPersona },
  { href: "/configuracion", texto: "Ajustes", Icono: IconoAjustes },
];

/**
 * Las pestanas del tianguis, en el orden en que se usan: vender es casi
 * todo el dia; el inventario se consulta antes y entre ventas; las ventas
 * se revisan de vez en cuando; el cierre es una vez, al final.
 */
const PESTANAS_TIANGUIS: Enlace[] = [
  { href: "/tianguis", texto: "Vender", Icono: IconoCaja, exacto: true },
  { href: "/tianguis/inventario", texto: "Inventario", Icono: IconoPrenda },
  { href: "/tianguis/ventas", texto: "Ventas", Icono: IconoHistorial },
  { href: "/tianguis/cierre", texto: "Cierre", Icono: IconoRegresar },
];

// Dentro del tianguis van sus pestanas abajo: quien vende pasa ahi el dia
// entero. "Inicio" se queda al final como salida; lo demas, en el menu.
const ENLACES_MOVIL_TIANGUIS: Enlace[] = [
  ...PESTANAS_TIANGUIS,
  { href: "/", texto: "Inicio", Icono: IconoInicio, exacto: true },
];

function estaActivo(pathname: string, href: string, exacto?: boolean) {
  return exacto ? pathname === href : pathname === href || pathname.startsWith(href + "/");
}

/** La lista de todas las secciones: la barra lateral y el menu del celular. */
function ListaDeSecciones({ grande = false }: { grande?: boolean }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-1 flex-col gap-0.5 px-3 py-4">
      {ENLACES.map(({ href, texto, Icono, exacto }) => {
        const activo = estaActivo(pathname, href, exacto);
        return (
          <Link
            key={href}
            href={href}
            aria-current={activo ? "page" : undefined}
            className={`relative flex items-center gap-3 rounded-sm px-3 transition-colors ${
              grande ? "py-3 text-base" : "py-2.5 text-sm"
            } ${
              activo
                ? "bg-[var(--color-papel)] font-semibold text-[var(--color-vino)]"
                : "font-medium text-[var(--color-humo)] hover:bg-[var(--color-papel)]/60 hover:text-[var(--color-tinta)]"
            }`}
          >
            {activo && <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-[var(--color-vino)]" />}
            <Icono tamano={grande ? 21 : 19} />
            {texto}
          </Link>
        );
      })}
    </nav>
  );
}

function PieDeLaBarra() {
  return (
    <footer className="border-t border-[var(--color-linea-fuerte)] px-5 py-4">
      <p className="text-[0.65rem] leading-relaxed text-[var(--color-humo)]">Todo se guarda en esta computadora.</p>
      <p className="mt-2 text-[0.65rem] leading-relaxed text-[var(--color-humo)]/75">
        Software por <span className="font-semibold text-[var(--color-tinta)]">{DESARROLLADOR}</span>
        <br />
        {creditoCorto()} · Todos los derechos reservados
      </p>
    </footer>
  );
}

export function BarraLateral({ logo }: { logo: string | null }) {
  return (
    <aside className="no-imprimir hidden shrink-0 flex-col border-r border-[var(--color-linea)] bg-[var(--color-beige)] md:flex md:w-56 lg:w-60">
      <Link href="/" className="capitone block border-b border-[var(--color-linea-fuerte)] px-5 py-5">
        <Logo archivo={logo} />
      </Link>
      <ListaDeSecciones />
      <PieDeLaBarra />
    </aside>
  );
}

/**
 * La barra de abajo del celular. Solo existe dentro del tianguis, con sus
 * pestanas; en lo demas todo va en el menu de arriba.
 */
export function BarraMovil() {
  const pathname = usePathname();
  if (!estaActivo(pathname, "/tianguis")) return null;
  const enlaces = ENLACES_MOVIL_TIANGUIS;

  return (
    <nav className="barra-movil no-imprimir margen-abajo-seguro fixed inset-x-0 bottom-0 z-40 flex border-t border-[var(--color-linea-fuerte)] bg-[var(--color-beige)] md:hidden">
      {enlaces.map(({ href, texto, Icono, exacto }) => {
        const activo = estaActivo(pathname, href, exacto);
        return (
          <Link
            key={href}
            href={href}
            aria-current={activo ? "page" : undefined}
            className={`relative flex flex-1 flex-col items-center justify-center gap-1 py-2.5 text-[0.7rem] font-medium ${
              activo ? "text-[var(--color-vino)]" : "text-[var(--color-humo)]"
            }`}
          >
            {activo && (
              <span className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-[var(--color-vino)]" />
            )}
            <Icono tamano={22} />
            {texto}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Encabezado que solo aparece en celular: el boton del menu a la izquierda
 * y el logo. El menu sale de la izquierda con todas las secciones, igual
 * que la barra lateral de la computadora.
 */
export function EncabezadoMovil({ logo }: { logo: string | null }) {
  const pathname = usePathname();
  const [abierto, setAbierto] = useState(false);

  // Al cambiar de pantalla el menu se cierra solo.
  useEffect(() => setAbierto(false), [pathname]);

  // Con el menu abierto la pagina de atras no se desplaza, y Esc lo cierra.
  useEffect(() => {
    if (!abierto) return;
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierto(false);
    };
    window.addEventListener("keydown", alTeclear);
    return () => {
      document.body.style.overflow = antes;
      window.removeEventListener("keydown", alTeclear);
    };
  }, [abierto]);

  const seccion = ENLACES.find((e) => estaActivo(pathname, e.href, e.exacto));

  return (
    <>
      <header className="no-imprimir capitone encabezado-seguro sticky top-0 z-30 flex items-center gap-2 border-b border-[var(--color-linea-fuerte)] pb-3 md:hidden">
        <button
          type="button"
          onClick={() => setAbierto(true)}
          aria-label="Abrir el menu"
          aria-expanded={abierto}
          className="toque -ml-2 flex items-center justify-center text-[var(--color-tinta)]"
        >
          <IconoMenu tamano={24} />
        </button>
        <Link href="/" className="min-w-0">
          <Logo archivo={logo} compacto />
        </Link>
        {seccion && seccion.href !== "/" ? (
          <span className="ml-auto truncate text-sm font-semibold text-[var(--color-vino)]">{seccion.texto}</span>
        ) : null}
      </header>

      {abierto ? (
        <div className="no-imprimir fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Secciones">
          <button
            type="button"
            aria-label="Cerrar el menu"
            onClick={() => setAbierto(false)}
            className="absolute inset-0 bg-[var(--color-tinta)]/40"
          />
          <aside className="encabezado-seguro absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col overflow-y-auto bg-[var(--color-beige)] !px-0 shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--color-linea-fuerte)] px-4 pb-3">
              <Link href="/" onClick={() => setAbierto(false)}>
                <Logo archivo={logo} compacto />
              </Link>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                aria-label="Cerrar el menu"
                className="toque -mr-2 flex items-center justify-center text-[var(--color-humo)]"
              >
                <IconoCerrar tamano={22} />
              </button>
            </div>
            <ListaDeSecciones grande />
            <div className="margen-abajo-seguro">
              <PieDeLaBarra />
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}

/**
 * Las pestanas del tianguis en computadora, arriba del contenido.
 * En el celular no se dibujan: ahi viven en la barra de abajo.
 */
export function PestanasTianguis() {
  const pathname = usePathname();

  return (
    <nav className="no-imprimir hidden gap-1 border-b border-[var(--color-linea)] md:flex">
      {PESTANAS_TIANGUIS.map(({ href, texto, Icono, exacto }) => {
        const activo = estaActivo(pathname, href, exacto);
        return (
          <Link
            key={href}
            href={href}
            aria-current={activo ? "page" : undefined}
            className={`relative -mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
              activo
                ? "border-[var(--color-vino)] text-[var(--color-vino)]"
                : "border-transparent text-[var(--color-humo)] hover:text-[var(--color-tinta)]"
            }`}
          >
            <Icono tamano={18} />
            {texto}
          </Link>
        );
      })}
    </nav>
  );
}
