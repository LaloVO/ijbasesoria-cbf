import { createGoogleAds } from "./googleAds";

/**
 * Medición del sitio con la cuenta de Google Ads de su dueño (paquete google-ads, `src/lib/googleAds.ts`).
 *
 * Manda el entorno del despliegue si define VITE_GOOGLE_ADS_ID («AW-…») y VITE_GOOGLE_ADS_CONVERSION_LABEL (la
 * etiqueta de la acción de conversión, lo que sigue a la barra en el `send_to` del fragmento de evento). Si no, vale
 * la cuenta de este sitio:
 *
 * Betsabee Arias (IJB Asesoría).
 * Sin cuenta conectada todavía: cuando comparta su etiqueta de conversiones desde Google Ads, su ID y la etiqueta de
 * su acción van aquí o en el entorno del despliegue.
 */
const SITE_GOOGLE_ADS_ID = "";
const SITE_GOOGLE_ADS_CONVERSION_LABEL = "";

const fromEnvironment = Boolean(import.meta.env.VITE_GOOGLE_ADS_ID);
const googleAds = createGoogleAds(
  fromEnvironment ? import.meta.env.VITE_GOOGLE_ADS_ID : SITE_GOOGLE_ADS_ID,
  fromEnvironment ? import.meta.env.VITE_GOOGLE_ADS_CONVERSION_LABEL : SITE_GOOGLE_ADS_CONVERSION_LABEL,
);

/** Una vez, antes de montar la app: la etiqueta de Google en todas las páginas y los clics en enlaces de contacto. */
export function initTracking(): void {
  googleAds.init();
}

/** Conversión «Contacto» de un formulario: tras enviarlo con éxito a CBF. Cada envío cuenta. */
export function trackContactConversion(): void {
  googleAds.conversion();
}

/**
 * Conversión «Contacto» de un botón que abre WhatsApp, el teléfono o el correo con código (`window.open`,
 * `location.href`). Como los enlaces, una por visita.
 */
export function trackContactClick(): void {
  googleAds.contactClick();
}
