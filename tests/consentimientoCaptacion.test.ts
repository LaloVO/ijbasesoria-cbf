// Paquete consentimiento-captacion 1.0.0 (HPY-195): pruebas del módulo común (las mismas en todos los sitios). `node --test tests/`
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  AVISO_URL,
  AVISO_VERSION,
  AvisoNoAceptado,
  CONSENTIMIENTO_CAPTACION_VERSION,
  TERMINOS_URL,
  TEXTO_DEL_CONSENTIMIENTO,
  consentimientoDeLaCaptacion,
  nombreDelSitio,
  textoDeAutorizacion,
} from "../src/lib/consentimientoCaptacion.ts";

/*
 * Por qué importa (owner, entrada 111; HPY-195, DISENO D7): el formulario de venta recoge documentos patrimoniales del propietario. Sin el aviso
 * aceptado no se manda nada; lo que no autorizó no viaja como autorizado. CBF sólo admite el aviso `homepty-privacy-2026-09-06` (su lista fija,
 * `lib/seller-inquiry.ts`) y los canales email y whatsapp: si el sitio mandara otra cosa, CBF rechazaría la captación. El texto es el que
 * Homepty.com usa en producción, palabra por palabra (cambiarlo es una decisión legal del owner).
 */
describe("paquete consentimiento-captacion (HPY-195)", () => {
  it("es la versión 1.0.0 del módulo común", () => {
    assert.equal(CONSENTIMIENTO_CAPTACION_VERSION, "1.0.0");
  });

  it("sin el aviso aceptado no hay consentimiento, y el formulario no envía", () => {
    for (const aceptaAviso of [false, undefined, null, "true", 1]) {
      assert.throws(() => consentimientoDeLaCaptacion({ aceptaAviso, correo: true, whatsapp: true } as never), AvisoNoAceptado, String(aceptaAviso));
    }
    assert.equal(new AvisoNoAceptado().message, "Para enviar tu solicitud, acepta el aviso de privacidad.");
  });

  it("con el aviso aceptado viajan su versión y sólo los canales que marcó, en orden fijo", () => {
    assert.deepEqual(consentimientoDeLaCaptacion({ aceptaAviso: true, correo: false, whatsapp: false }), {
      aviso_version: "homepty-privacy-2026-09-06",
      acepta_aviso: true,
      canales: [],
    });
    assert.deepEqual(consentimientoDeLaCaptacion({ aceptaAviso: true, correo: true, whatsapp: true }).canales, ["email", "whatsapp"]);
    assert.deepEqual(consentimientoDeLaCaptacion({ aceptaAviso: true, correo: false, whatsapp: true }).canales, ["whatsapp"]);
    assert.deepEqual(consentimientoDeLaCaptacion({ aceptaAviso: true, correo: "sí", whatsapp: 1 } as never).canales, [], "sólo un sí explícito autoriza");
  });

  it("el aviso es el de Homepty.com: la versión de sus recibos y sus ligas absolutas (el sitio no publica el aviso)", () => {
    assert.equal(AVISO_VERSION, "homepty-privacy-2026-09-06");
    assert.equal(AVISO_URL, "https://homepty.com/privacidad");
    assert.equal(TERMINOS_URL, "https://homepty.com/terminos");
  });

  it("el consentimiento expreso es el de Homepty.com, palabra por palabra", () => {
    const t = TEXTO_DEL_CONSENTIMIENTO;
    assert.equal(
      t.antes + t.terminos + t.entre + t.aviso + t.despues,
      "He leído y acepto los Términos y Condiciones y el Aviso de Privacidad, y otorgo mi consentimiento expreso para el tratamiento de mis datos" +
        " de identificación (INE, RFC) y de los datos y documentos patrimoniales de mi propiedad conforme a dicho aviso. Entiendo que mis datos de" +
        " identificación forman parte del expediente que la ley exige conservar durante 10 años para operaciones inmobiliarias.",
    );
  });

  it("la autorización nombra a quien atenderá: el sitio que da CBF o su asesor, nunca un nombre fijo", () => {
    assert.equal(nombreDelSitio({ site_name: "  Dreams Inmobiliaria " }, { nombre_usuario: "Ruth" }), "Dreams Inmobiliaria");
    assert.equal(nombreDelSitio({ site_name: "  " }, { nombre_usuario: " Ruth Flores " }), "Ruth Flores");
    assert.equal(nombreDelSitio(undefined, undefined), null);
    assert.equal(textoDeAutorizacion("email", "Ruth Flores"), "Autorizo que Ruth Flores me escriba por correo sobre esta solicitud.");
    assert.equal(textoDeAutorizacion("whatsapp", null), "Autorizo que el asesor de este sitio me escriba por WhatsApp sobre esta solicitud.");
  });
});
