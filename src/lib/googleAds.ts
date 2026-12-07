/**
 * Google Ads en un sitio satélite CBF: paquete `google-ads` 1.0.0 (provider-adapter), descrito en
 * `CBF-Sites/capability-packs/google-ads/`. Este archivo es idéntico en todos los sitios; lo propio de cada uno
 * (la cuenta de su dueño) vive en `src/lib/tracking.ts`.
 *
 * - Carga la etiqueta de Google (gtag.js) con la cuenta de Google Ads del dueño en todas las páginas.
 * - Envía la conversión cuando alguien contacta: cada formulario enviado con éxito (lo avisa el sitio) y el primer clic de
 *   la visita en WhatsApp, teléfono o correo (los enlaces los detecta este módulo en toda la página; los botones que los
 *   abren con código lo avisan).
 * - Sin un ID «AW-…» válido no carga nada: el sitio funciona igual sin cuenta conectada.
 */

export const GOOGLE_ADS_PACK_VERSION = "1.0.0";

export interface GoogleAdsConfig {
  /** ID de conversión de la cuenta: «AW-» y dígitos. */
  id: string;
  /** Etiqueta de la acción de conversión. Sin ella se carga la etiqueta de Google, pero no se envían conversiones. */
  conversionLabel: string | null;
}

type Gtag = (...args: unknown[]) => void;

/** Lo que este módulo lee y escribe en `window`. */
export type GoogleAdsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: Gtag;
  /** Cuentas que este módulo ya configuró en la página, para no duplicar la etiqueta. */
  cbfGoogleAdsIds?: string[];
};

const ID_PATTERN = /^AW-\d{6,20}$/;
const LABEL_PATTERN = /^[\w-]{4,64}$/;
const GTAG_URL = "https://www.googletagmanager.com/gtag/js?id=";

/**
 * Un enlace que contacta a alguien: WhatsApp a un número (wa.me, api.whatsapp.com, web.whatsapp.com, whatsapp://), un
 * teléfono (tel:) o un correo (mailto:). Un WhatsApp sin número sólo abre la lista de chats y no cuenta.
 */
const CONTACT_HREF =
  /^\s*(?:tel:[\s+(]*\d|mailto:[^\s@?]+@|whatsapp:\/\/send\/?\?(?:[^#]*&)?phone=\+?\d|https?:\/\/(?:wa\.me\/\+?\d|(?:api|web)\.whatsapp\.com\/send\/?\?(?:[^#]*&)?phone=\+?\d))/i;

const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

/**
 * Valida la cuenta. La etiqueta puede venir sola («H1H9…») o como el `send_to` del fragmento de evento que manda
 * Google Ads («AW-…/H1H9…»); en ese caso tiene que ser de la misma cuenta.
 */
export function resolveGoogleAdsConfig(rawId: unknown, rawLabel: unknown): GoogleAdsConfig | null {
  const id = text(rawId).toUpperCase();
  if (!ID_PATTERN.test(id)) return null;

  let label = text(rawLabel);
  const slash = label.indexOf("/");
  if (slash !== -1) {
    if (label.slice(0, slash).trim().toUpperCase() !== id) return { id, conversionLabel: null };
    label = label.slice(slash + 1).trim();
  }
  return { id, conversionLabel: LABEL_PATTERN.test(label) ? label : null };
}

export function isContactHref(href: unknown): boolean {
  return typeof href === "string" && CONTACT_HREF.test(href);
}

type ClosestTarget = { closest?: (selector: string) => { getAttribute(name: string): string | null } | null };

/** El enlace de contacto que recibió el clic, si lo hay. El clic suele caer en el ícono dentro del enlace. */
export function contactHrefOf(target: unknown): string | null {
  const element = target as ClosestTarget | null;
  const link = element && typeof element.closest === "function" ? element.closest("a[href]") : null;
  const href = link ? link.getAttribute("href") : null;
  return isContactHref(href) ? href : null;
}

/**
 * Instala la etiqueta de Google con la cuenta, una sola vez por página. Si otra etiqueta de Google ya cargó gtag.js
 * (por ejemplo Analytics), sólo agrega la cuenta con su `config`, como indica Google.
 */
export function installGoogleTag(config: GoogleAdsConfig, win: GoogleAdsWindow, doc: Document): boolean {
  const configured = win.cbfGoogleAdsIds ?? (win.cbfGoogleAdsIds = []);
  if (configured.includes(config.id)) return false;

  if (typeof win.gtag !== "function") {
    win.dataLayer = win.dataLayer || [];
    const gtag: Gtag = function () {
      // gtag.js sólo procesa el objeto `arguments` tal cual llega; un arreglo no le sirve.
      // eslint-disable-next-line prefer-rest-params
      (win.dataLayer = win.dataLayer || []).push(arguments);
    };
    win.gtag = gtag;
    gtag("js", new Date());

    const script = doc.createElement("script");
    script.async = true;
    script.src = GTAG_URL + encodeURIComponent(config.id);
    doc.head.appendChild(script);
  }

  (win.gtag as Gtag)("config", config.id);
  configured.push(config.id);
  return true;
}

/** El fragmento de evento de Google Ads. Devuelve false si falta la etiqueta de conversión o la de Google. */
export function sendConversion(config: GoogleAdsConfig, win: GoogleAdsWindow): boolean {
  if (!config.conversionLabel || typeof win.gtag !== "function") return false;
  win.gtag("event", "conversion", { send_to: `${config.id}/${config.conversionLabel}` });
  return true;
}

/**
 * Escucha los clics en enlaces de contacto de toda la página, también con el botón central (abrir en otra pestaña). En
 * captura, para que ningún componente lo corte.
 */
export function listenContactClicks(doc: Document, onContact: (href: string) => void): () => void {
  const listener = (event: Event) => {
    // `auxclick` también llega con el botón derecho, que no abre el enlace: sólo cuenta el central.
    if (event.type === "auxclick" && (event as MouseEvent).button !== 1) return;
    const href = contactHrefOf(event.target);
    if (href) onContact(href);
  };
  doc.addEventListener("click", listener, true);
  doc.addEventListener("auxclick", listener, true);
  return () => {
    doc.removeEventListener("click", listener, true);
    doc.removeEventListener("auxclick", listener, true);
  };
}

export interface GoogleAds {
  /** La cuenta validada, o null si el sitio no tiene cuenta conectada. */
  readonly config: GoogleAdsConfig | null;
  /** Instala la etiqueta y la escucha de clics de contacto. Una vez por página, antes de montar la app. */
  init(win?: GoogleAdsWindow, doc?: Document): boolean;
  /** Un formulario de contacto enviado con éxito: una conversión por envío. */
  conversion(): boolean;
  /**
   * Un WhatsApp, teléfono o correo que un botón abre con código (`window.open`, `location.href`). Como los enlaces, una
   * conversión por visita: volver a hacer clic no es otro contacto.
   */
  contactClick(): boolean;
}

export function createGoogleAds(
  rawId: unknown,
  rawLabel: unknown,
  warn: (message: string) => void = (message) => console.warn(message),
): GoogleAds {
  const config = resolveGoogleAdsConfig(rawId, rawLabel);
  if (text(rawId) && !config) {
    warn("[google-ads] El ID de Google Ads no tiene la forma «AW-» y dígitos: la etiqueta de Google no se carga.");
  }
  if (config && text(rawLabel) && !config.conversionLabel) {
    warn("[google-ads] La etiqueta de conversión no es válida o es de otra cuenta: no se envían conversiones.");
  }

  let page: GoogleAdsWindow | null = null;
  let contactClicked = false;
  const contactClick = () => {
    if (config === null || page === null || contactClicked) return false;
    contactClicked = sendConversion(config, page);
    return contactClicked;
  };
  return {
    config,
    init(win: GoogleAdsWindow = window, doc: Document = document) {
      if (!config || page) return false;
      if (!installGoogleTag(config, win, doc)) return false;
      page = win;
      if (config.conversionLabel) listenContactClicks(doc, () => contactClick());
      return true;
    },
    conversion() {
      return config !== null && page !== null && sendConversion(config, page);
    },
    contactClick,
  };
}
