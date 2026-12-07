// Paquete google-ads 1.0.0: pruebas del módulo común (idénticas en todos los sitios). `node --test tests/`
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  GOOGLE_ADS_PACK_VERSION,
  contactHrefOf,
  createGoogleAds,
  installGoogleTag,
  isContactHref,
  listenContactClicks,
  resolveGoogleAdsConfig,
  sendConversion,
} from "../src/lib/googleAds.ts";
import type { GoogleAdsConfig, GoogleAdsWindow } from "../src/lib/googleAds.ts";

const ID = "AW-123456789";
const LABEL = "AbC-12_xyZ";
const CONFIG: GoogleAdsConfig = { id: ID, conversionLabel: LABEL };

type Click = { type: string; target: unknown; button: number };
type Registered = { type: string; listener: (event: Click) => void; capture: unknown };

/** Una página falsa con lo único que usa el módulo: `head.appendChild`, `createElement` y los listeners. */
function fakePage(preset: Record<string, unknown> = {}) {
  const scripts: { async: boolean; src: string }[] = [];
  const listeners: Registered[] = [];
  const doc = {
    createElement(tag: string) {
      assert.equal(tag, "script");
      return { async: false, src: "" };
    },
    head: {
      appendChild(node: { async: boolean; src: string }) {
        scripts.push(node);
        return node;
      },
    },
    addEventListener(type: string, listener: (event: Click) => void, capture: unknown) {
      listeners.push({ type, listener, capture });
    },
    removeEventListener(type: string, listener: (event: Click) => void, capture: unknown) {
      const index = listeners.findIndex((l) => l.type === type && l.listener === listener && l.capture === capture);
      if (index !== -1) listeners.splice(index, 1);
    },
  };
  const win = { ...preset } as unknown as GoogleAdsWindow;
  const click = (target: unknown, type = "click", button = 0) => {
    for (const registered of listeners.filter((l) => l.type === type)) registered.listener({ type, target, button });
  };
  return { win, doc: doc as unknown as Document, scripts, listeners, click };
}

/** Un elemento dentro de un enlace (o fuera de cualquiera, con `null`). */
const insideLink = (href: string | null) => ({
  closest: (selector: string) =>
    selector === "a[href]" && href !== null ? { getAttribute: (name: string) => (name === "href" ? href : null) } : null,
});

/** Los comandos de `dataLayer` como arreglos. gtag.js sólo procesa objetos `arguments`: se exige aquí. */
function commands(win: GoogleAdsWindow): unknown[][] {
  return (win.dataLayer ?? []).map((entry) => {
    assert.equal(Object.prototype.toString.call(entry), "[object Arguments]");
    return Array.from(entry as ArrayLike<unknown>);
  });
}

const conversions = (win: GoogleAdsWindow) => commands(win).filter(([command]) => command === "event");

describe("resolveGoogleAdsConfig", () => {
  it("acepta el ID y la etiqueta de la cuenta", () => {
    assert.deepEqual(resolveGoogleAdsConfig(ID, LABEL), CONFIG);
  });

  it("limpia espacios y acepta el prefijo en minúsculas", () => {
    assert.deepEqual(resolveGoogleAdsConfig("  aw-123456789 ", ` ${LABEL} `), CONFIG);
  });

  it("acepta el send_to completo del fragmento de evento si es de la misma cuenta", () => {
    assert.deepEqual(resolveGoogleAdsConfig(ID, `${ID}/${LABEL}`), CONFIG);
    assert.deepEqual(resolveGoogleAdsConfig(ID, `aw-123456789 / ${LABEL}`), CONFIG);
  });

  it("descarta la etiqueta de otra cuenta, pero conserva la etiqueta de Google", () => {
    assert.deepEqual(resolveGoogleAdsConfig(ID, `AW-987654321/${LABEL}`), { id: ID, conversionLabel: null });
  });

  it("sin ID válido no hay cuenta", () => {
    for (const id of [undefined, null, 123456789, "", "   ", "AW-", "AW-12345", "AW-12ab5678", "G-ABC123", "GT-123456789", "123456789", "AW-123456789/AbC"]) {
      assert.equal(resolveGoogleAdsConfig(id, LABEL), null, String(id));
    }
  });

  it("una etiqueta vacía o con caracteres ajenos no envía conversiones", () => {
    for (const label of [undefined, null, "", "abc", "con espacio", "<script>", "a".repeat(65), "x'); alert(1); ('"]) {
      assert.deepEqual(resolveGoogleAdsConfig(ID, label), { id: ID, conversionLabel: null }, String(label));
    }
  });
});

describe("isContactHref y contactHrefOf", () => {
  it("reconoce WhatsApp a un número, teléfono y correo", () => {
    for (const href of [
      "https://wa.me/528442770050",
      "https://wa.me/528442770050?text=Hola%20quiero%20informes",
      "http://wa.me/+528442770050",
      "https://api.whatsapp.com/send?phone=528442770050",
      "https://api.whatsapp.com/send/?text=Hola&phone=528442770050",
      "https://web.whatsapp.com/send?phone=528442770050",
      "whatsapp://send?phone=528442770050",
      "tel:+528442770050",
      " TEL:844 277 0050",
      "tel:(844) 277 0050",
      "mailto:contacto@example.com",
      "mailto:contacto@example.com?subject=Informes",
    ]) {
      assert.equal(isContactHref(href), true, href);
    }
  });

  it("no confunde otros enlaces ni un WhatsApp, teléfono o correo vacío", () => {
    for (const href of [
      "https://wa.me",
      "https://wa.me/",
      "https://wa.me/?text=Hola",
      "https://api.whatsapp.com/send?phone=",
      "https://api.whatsapp.com/send?text=Hola",
      "whatsapp://send?text=Hola",
      "tel:",
      "mailto:",
      "mailto:?subject=Informes",
      "/solicita-inmueble",
      "#contacto",
      "https://wa.me.example.com/528442770050",
      "https://example.com/?next=https://wa.me/528442770050",
      "https://www.facebook.com/dreams",
      "https://www.instagram.com/dreams",
      "javascript:alert(1)",
      "",
      null,
      undefined,
    ]) {
      assert.equal(isContactHref(href), false, String(href));
    }
  });

  it("toma el enlace que contiene al elemento del clic", () => {
    assert.equal(contactHrefOf(insideLink("tel:+528442770050")), "tel:+528442770050");
    assert.equal(contactHrefOf(insideLink("/mapa")), null);
    assert.equal(contactHrefOf(insideLink(null)), null);
    assert.equal(contactHrefOf({}), null);
    assert.equal(contactHrefOf(null), null);
  });
});

describe("installGoogleTag", () => {
  it("instala la etiqueta de Google como el fragmento que manda Google Ads", () => {
    const page = fakePage();
    assert.equal(installGoogleTag(CONFIG, page.win, page.doc), true);

    assert.equal(page.scripts.length, 1);
    assert.equal(page.scripts[0].async, true);
    assert.equal(page.scripts[0].src, `https://www.googletagmanager.com/gtag/js?id=${ID}`);
    const [js, config] = commands(page.win);
    assert.equal(js[0], "js");
    assert.ok(js[1] instanceof Date);
    assert.deepEqual(config, ["config", ID]);
  });

  it("no la duplica si se llama otra vez", () => {
    const page = fakePage();
    installGoogleTag(CONFIG, page.win, page.doc);
    assert.equal(installGoogleTag(CONFIG, page.win, page.doc), false);
    assert.equal(page.scripts.length, 1);
    assert.equal(commands(page.win).filter(([command]) => command === "config").length, 1);
  });

  it("si otra etiqueta de Google ya cargó gtag.js, sólo agrega la cuenta", () => {
    const calls: unknown[][] = [];
    const page = fakePage({ gtag: (...args: unknown[]) => calls.push(args) });
    assert.equal(installGoogleTag(CONFIG, page.win, page.doc), true);
    assert.equal(page.scripts.length, 0);
    assert.deepEqual(calls, [["config", ID]]);
  });
});

describe("sendConversion", () => {
  it("envía el fragmento de evento con el send_to de la cuenta", () => {
    const page = fakePage();
    installGoogleTag(CONFIG, page.win, page.doc);
    assert.equal(sendConversion(CONFIG, page.win), true);
    assert.deepEqual(conversions(page.win), [["event", "conversion", { send_to: `${ID}/${LABEL}` }]]);
  });

  it("sin etiqueta de conversión o sin gtag no envía nada", () => {
    const page = fakePage();
    assert.equal(sendConversion(CONFIG, page.win), false);
    installGoogleTag(CONFIG, page.win, page.doc);
    assert.equal(sendConversion({ id: ID, conversionLabel: null }, page.win), false);
    assert.deepEqual(conversions(page.win), []);
  });
});

describe("listenContactClicks", () => {
  it("avisa sólo los clics en enlaces de contacto, también con el botón central, en captura, y se puede quitar", () => {
    const page = fakePage();
    const seen: string[] = [];
    const stop = listenContactClicks(page.doc, (href) => seen.push(href));
    assert.deepEqual(
      page.listeners.map((l) => [l.type, l.capture]),
      [
        ["click", true],
        ["auxclick", true],
      ],
    );

    page.click(insideLink("https://wa.me/528442770050"));
    page.click(insideLink("/propiedades"));
    page.click(insideLink(null));
    page.click(insideLink("mailto:contacto@example.com"));
    page.click(insideLink("tel:+528442770050"), "auxclick", 1);
    page.click(insideLink("tel:+528442770051"), "auxclick", 2);
    assert.deepEqual(seen, ["https://wa.me/528442770050", "mailto:contacto@example.com", "tel:+528442770050"]);

    stop();
    assert.equal(page.listeners.length, 0);
  });
});

describe("createGoogleAds", () => {
  it("sin cuenta conectada no toca la página", () => {
    const page = fakePage();
    const ads = createGoogleAds("", "", () => assert.fail("no debe advertir"));
    assert.equal(ads.config, null);
    assert.equal(ads.init(page.win, page.doc), false);
    assert.equal(ads.conversion(), false);
    assert.equal(page.scripts.length, 0);
    assert.equal(page.listeners.length, 0);
    assert.equal(page.win.dataLayer, undefined);
    assert.equal(page.win.gtag, undefined);
  });

  it("con cuenta: etiqueta en la página, una conversión por formulario y una por visita por los clics de contacto", () => {
    const page = fakePage();
    const ads = createGoogleAds(ID, LABEL, () => assert.fail("no debe advertir"));
    const global = globalThis as { gtag?: unknown };
    global.gtag = () => assert.fail("otra etiqueta de Google en la página no recibe la conversión");
    try {
      assert.equal(ads.conversion(), false, "antes de instalar la etiqueta no se envía nada");
    } finally {
      delete global.gtag;
    }
    assert.equal(ads.init(page.win, page.doc), true);
    assert.equal(ads.init(page.win, page.doc), false, "una sola vez por página");
    assert.equal(page.scripts.length, 1);
    assert.equal(page.listeners.length, 2);

    assert.equal(ads.conversion(), true, "un formulario");
    page.click(insideLink("tel:+528442770050"));
    page.click(insideLink("/mapa"));
    page.click(insideLink("https://wa.me/528442770050"));
    assert.equal(ads.contactClick(), false, "la visita ya contó su clic de contacto");
    assert.equal(ads.conversion(), true, "otro formulario es otro contacto");
    const sendTo = { send_to: `${ID}/${LABEL}` };
    assert.deepEqual(conversions(page.win), [
      ["event", "conversion", sendTo],
      ["event", "conversion", sendTo],
      ["event", "conversion", sendTo],
    ]);
  });

  it("un botón que abre WhatsApp con código cuenta como el clic de contacto de la visita", () => {
    const page = fakePage();
    const ads = createGoogleAds(ID, LABEL, () => assert.fail("no debe advertir"));
    assert.equal(ads.contactClick(), false, "antes de instalar la etiqueta no se envía nada");
    ads.init(page.win, page.doc);
    assert.equal(ads.contactClick(), true);
    assert.equal(ads.contactClick(), false);
    page.click(insideLink("https://wa.me/528442770050"));
    assert.deepEqual(conversions(page.win), [["event", "conversion", { send_to: `${ID}/${LABEL}` }]]);
  });

  it("con ID sin etiqueta carga la etiqueta de Google pero no envía conversiones", () => {
    const page = fakePage();
    const ads = createGoogleAds(ID, "", () => assert.fail("no debe advertir"));
    assert.equal(ads.init(page.win, page.doc), true);
    assert.equal(page.listeners.length, 0);
    assert.equal(ads.conversion(), false);
    assert.equal(ads.contactClick(), false);
    assert.deepEqual(conversions(page.win), []);
  });

  it("advierte en la consola una cuenta mal escrita", () => {
    const warnings: string[] = [];
    assert.equal(createGoogleAds("AW-12ab", LABEL, (m) => warnings.push(m)).config, null);
    assert.equal(createGoogleAds(ID, "no válida!", (m) => warnings.push(m)).config?.conversionLabel, null);
    assert.equal(warnings.length, 2);
    assert.match(warnings[0], /ID de Google Ads/);
    assert.match(warnings[1], /etiqueta de conversión/);
  });

  it("declara su versión", () => {
    assert.equal(GOOGLE_ADS_PACK_VERSION, "1.0.0");
  });
});
