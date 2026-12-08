/**
 * Paquete consentimiento-solicitud 1.0.0 (HPY-195, IMPL-CBF-2; owner, entrada 111). Módulo común: idéntico en la plantilla y en cada sitio, junto
 * al de la captación (`consentimientoCaptacion.ts`, del que toma el aviso, sus ligas y la autorización por canal: una sola fuente).
 *
 * El embudo de compra (la búsqueda de 6 pasos) recoge datos financieros y patrimoniales: presupuesto, precalificación crediticia, identificación,
 * comprobantes de ingresos y estados de cuenta. Desde aquí, antes de capturarlos, pide el aviso de privacidad y el consentimiento expreso con el
 * texto que Homepty.com usa en su propio embudo de compra (Welcome `app/solicita-inmueble/components/FormularioMultiStep.tsx`, palabra por
 * palabra), y las dos autorizaciones opcionales de la captación: que el asesor del sitio le escriba por correo o por WhatsApp sobre esta
 * solicitud. Viaja en el mismo POST del lead (`POST /api/cbf/leads`, campo `consentimiento`, la misma forma que la captación); CBF guarda qué
 * aviso se aceptó, cuándo (su hora) y qué canales autorizó, y la Suite sólo contacta por un canal autorizado. Sin las dos casillas obligatorias
 * no se sigue al presupuesto, no se sube un documento ni se envía nada.
 */
import { AVISO_URL, AVISO_VERSION, TERMINOS_URL, type CanalDeContacto, type ConsentimientoDeCaptacion } from "./consentimientoCaptacion.ts";

export const CONSENTIMIENTO_SOLICITUD_VERSION = "1.0.0";
export { AVISO_URL, AVISO_VERSION, TERMINOS_URL };

/** La misma forma que el de la captación: CBF los valida con la misma regla. */
export type ConsentimientoDeLaSolicitud = ConsentimientoDeCaptacion;

export interface SeleccionDeLaSolicitud {
  aceptaAviso: boolean;
  aceptaDatos: boolean;
  correo: boolean;
  whatsapp: boolean;
}

export class ConsentimientoNoOtorgado extends Error {
  constructor() {
    super("Para continuar, acepta el aviso de privacidad y otorga tu consentimiento para el tratamiento de tus datos financieros y patrimoniales.");
    this.name = "ConsentimientoNoOtorgado";
  }
}

/** ¿Ya se pueden capturar presupuesto, financiamiento o documentos? Sólo con las dos casillas obligatorias marcadas (un sí explícito). */
export function puedeCapturarDatosFinancieros(seleccion: Pick<SeleccionDeLaSolicitud, "aceptaAviso" | "aceptaDatos">): boolean {
  return seleccion.aceptaAviso === true && seleccion.aceptaDatos === true;
}

/** Lo que viaja con el lead: sólo con las dos casillas obligatorias; de los canales, sólo los que la persona marcó, en orden fijo. */
export function consentimientoDeLaSolicitud(seleccion: SeleccionDeLaSolicitud): ConsentimientoDeLaSolicitud {
  if (!puedeCapturarDatosFinancieros(seleccion)) throw new ConsentimientoNoOtorgado();
  const canales: CanalDeContacto[] = [];
  if (seleccion.correo === true) canales.push("email");
  if (seleccion.whatsapp === true) canales.push("whatsapp");
  return { aviso_version: AVISO_VERSION, acepta_aviso: true, canales };
}

/**
 * Los textos de Homepty.com en su embudo de compra, palabra por palabra (Welcome `main`, `FormularioMultiStep.tsx`), con sus ligas absolutas
 * (los sitios no publican el aviso: lo enlazan). Cambiarlos es una decisión legal del owner: se cambian allá y aquí a la vez.
 */
export const TEXTO_DEL_AVISO_DE_LA_SOLICITUD = {
  titulo: "Antes de ingresar presupuesto, financiamiento o documentos",
  antes: "He leído y acepto los ",
  terminos: "Términos y Condiciones",
  entre: " y el ",
  aviso: "Aviso de Privacidad",
  despues: " de Homepty.",
} as const;

export const TEXTO_DEL_CONSENTIMIENTO_DE_LA_SOLICITUD =
  "Otorgo mi consentimiento expreso para el tratamiento de mis datos financieros y patrimoniales (presupuesto, precalificación crediticia y" +
  " documentos de mi expediente) conforme al Aviso de Privacidad, incluyendo su remisión al asesor inmobiliario que atenderá mi solicitud.";
