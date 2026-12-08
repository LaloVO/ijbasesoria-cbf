/**
 * Paquete consentimiento-captacion 1.0.0 (HPY-195, DISENO D7; owner, entrada 111). Módulo común: idéntico en la plantilla y en cada sitio.
 *
 * El formulario de venta recoge datos y documentos patrimoniales del propietario (escritura, predial, gravamen, identificación). Desde aquí pide,
 * en el mismo envío de la captación, el aviso de privacidad y el consentimiento expreso (el texto que Homepty.com ya usa en producción), y dos
 * autorizaciones opcionales: que el asesor del sitio le escriba por correo o por WhatsApp sobre esta solicitud. CBF guarda qué aviso se aceptó,
 * cuándo (su hora) y qué canales autorizó (`POST /api/cbf/seller-inquiries`, campo `consentimiento`); la Suite sólo contacta por un canal
 * autorizado. Sin el aviso aceptado no se envía nada (ni se sube un archivo).
 */
export const CONSENTIMIENTO_CAPTACION_VERSION = "1.0.0";

/** La versión del aviso que se acepta: la de los recibos de Homepty.com (Welcome, `CONSENT_POLICY_VERSION`); CBF sólo admite las que conoce. */
export const AVISO_VERSION = "homepty-privacy-2026-09-06";
/** El aviso y los términos viven en Homepty.com: los sitios no los publican, los enlazan. */
export const AVISO_URL = "https://homepty.com/privacidad";
export const TERMINOS_URL = "https://homepty.com/terminos";

export type CanalDeContacto = "email" | "whatsapp";
export interface ConsentimientoDeCaptacion {
  aviso_version: typeof AVISO_VERSION;
  acepta_aviso: true;
  canales: CanalDeContacto[];
}

export class AvisoNoAceptado extends Error {
  constructor() {
    super("Para enviar tu solicitud, acepta el aviso de privacidad.");
    this.name = "AvisoNoAceptado";
  }
}

/** Lo que viaja con la captación: sólo con el aviso aceptado; de los canales, sólo los que el propietario marcó, en orden fijo. */
export function consentimientoDeLaCaptacion(seleccion: { aceptaAviso: boolean; correo: boolean; whatsapp: boolean }): ConsentimientoDeCaptacion {
  if (seleccion.aceptaAviso !== true) throw new AvisoNoAceptado();
  const canales: CanalDeContacto[] = [];
  if (seleccion.correo === true) canales.push("email");
  if (seleccion.whatsapp === true) canales.push("whatsapp");
  return { aviso_version: AVISO_VERSION, acepta_aviso: true, canales };
}

/** Quién atenderá la solicitud: el nombre del sitio que da CBF (`/user`) o el de su asesor; nunca uno fijo en el código. */
export function nombreDelSitio(
  site?: { site_name?: string | null } | null,
  user?: { nombre_usuario?: string | null } | null,
): string | null {
  return site?.site_name?.trim() || user?.nombre_usuario?.trim() || null;
}

/** El texto de cada casilla de autorización por canal (opcionales). */
export function textoDeAutorizacion(canal: CanalDeContacto, nombre: string | null): string {
  const quien = nombre ?? "el asesor de este sitio";
  return `Autorizo que ${quien} me escriba por ${canal === "email" ? "correo" : "WhatsApp"} sobre esta solicitud.`;
}

/**
 * El consentimiento expreso, palabra por palabra el de Homepty.com en producción (Welcome `app/vender-propiedad/page.tsx`), en partes para poner
 * sus dos ligas. Cambiar el texto es una decisión legal del owner: se cambia allá y aquí a la vez.
 */
export const TEXTO_DEL_CONSENTIMIENTO = {
  antes: "He leído y acepto los ",
  terminos: "Términos y Condiciones",
  entre: " y el ",
  aviso: "Aviso de Privacidad",
  despues:
    ", y otorgo mi consentimiento expreso para el tratamiento de mis datos de identificación (INE, RFC) y de los datos y documentos patrimoniales" +
    " de mi propiedad conforme a dicho aviso. Entiendo que mis datos de identificación forman parte del expediente que la ley exige conservar" +
    " durante 10 años para operaciones inmobiliarias.",
} as const;
