// Paquete consentimiento-solicitud 1.0.0 (HPY-195, IMPL-CBF-2): pruebas del módulo común (las mismas en todos los sitios). `node --test tests/`
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AVISO_VERSION as AVISO_DE_LA_CAPTACION, textoDeAutorizacion } from "../src/lib/consentimientoCaptacion.ts";
import {
  AVISO_URL,
  AVISO_VERSION,
  CONSENTIMIENTO_SOLICITUD_VERSION,
  ConsentimientoNoOtorgado,
  TERMINOS_URL,
  TEXTO_DEL_AVISO_DE_LA_SOLICITUD,
  TEXTO_DEL_CONSENTIMIENTO_DE_LA_SOLICITUD,
  consentimientoDeLaSolicitud,
  puedeCapturarDatosFinancieros,
} from "../src/lib/consentimientoSolicitud.ts";

/*
 * Por qué importa (owner, entrada 111; HPY-195, IMPL-CBF-2): el embudo de compra recoge datos financieros y patrimoniales (presupuesto,
 * precalificación, identificación, comprobantes de ingresos, estados de cuenta). Sin el aviso aceptado y el consentimiento expreso no se captura
 * ni se manda nada; lo que la persona no autorizó no viaja como autorizado. CBF sólo admite el aviso `homepty-privacy-2026-09-06` (su lista fija,
 * `lib/seller-inquiry.ts`) y los canales email y whatsapp: si el sitio mandara otra cosa, CBF rechazaría el lead. El texto es el que Homepty.com
 * usa en su propio embudo de compra, palabra por palabra (cambiarlo es una decisión legal del owner).
 */
describe("paquete consentimiento-solicitud (HPY-195, IMPL-CBF-2)", () => {
  it("es la versión 1.0.0 del módulo común y usa el mismo aviso que la captación", () => {
    assert.equal(CONSENTIMIENTO_SOLICITUD_VERSION, "1.0.0");
    assert.equal(AVISO_VERSION, "homepty-privacy-2026-09-06");
    assert.equal(AVISO_VERSION, AVISO_DE_LA_CAPTACION, "una sola fuente: el aviso de los dos formularios es el mismo");
    assert.equal(AVISO_URL, "https://homepty.com/privacidad");
    assert.equal(TERMINOS_URL, "https://homepty.com/terminos");
  });

  it("sin las dos casillas obligatorias no hay consentimiento ni se capturan datos financieros", () => {
    for (const [aceptaAviso, aceptaDatos] of [[false, false], [true, false], [false, true], [true, "true"], ["true", true], [1, 1], [undefined, true]]) {
      const seleccion = { aceptaAviso, aceptaDatos, correo: true, whatsapp: true } as never;
      assert.throws(() => consentimientoDeLaSolicitud(seleccion), ConsentimientoNoOtorgado, `${aceptaAviso}/${aceptaDatos}`);
      assert.equal(puedeCapturarDatosFinancieros(seleccion), false, `${aceptaAviso}/${aceptaDatos}`);
    }
    assert.equal(puedeCapturarDatosFinancieros({ aceptaAviso: true, aceptaDatos: true }), true);
    assert.equal(new ConsentimientoNoOtorgado().message,
      "Para continuar, acepta el aviso de privacidad y otorga tu consentimiento para el tratamiento de tus datos financieros y patrimoniales.");
  });

  it("con las dos aceptadas viajan la versión del aviso y sólo los canales que marcó, en orden fijo (la forma que valida CBF)", () => {
    assert.deepEqual(consentimientoDeLaSolicitud({ aceptaAviso: true, aceptaDatos: true, correo: false, whatsapp: false }), {
      aviso_version: "homepty-privacy-2026-09-06",
      acepta_aviso: true,
      canales: [],
    });
    assert.deepEqual(consentimientoDeLaSolicitud({ aceptaAviso: true, aceptaDatos: true, correo: true, whatsapp: true }).canales, ["email", "whatsapp"]);
    assert.deepEqual(consentimientoDeLaSolicitud({ aceptaAviso: true, aceptaDatos: true, correo: false, whatsapp: true }).canales, ["whatsapp"]);
    assert.deepEqual(consentimientoDeLaSolicitud({ aceptaAviso: true, aceptaDatos: true, correo: "sí", whatsapp: 1 } as never).canales, [],
      "sólo un sí explícito autoriza");
  });

  it("el aviso y el consentimiento son los del embudo de compra de Homepty.com, palabra por palabra", () => {
    const t = TEXTO_DEL_AVISO_DE_LA_SOLICITUD;
    assert.equal(t.titulo, "Antes de ingresar presupuesto, financiamiento o documentos");
    assert.equal(t.antes + t.terminos + t.entre + t.aviso + t.despues, "He leído y acepto los Términos y Condiciones y el Aviso de Privacidad de Homepty.");
    assert.equal(TEXTO_DEL_CONSENTIMIENTO_DE_LA_SOLICITUD,
      "Otorgo mi consentimiento expreso para el tratamiento de mis datos financieros y patrimoniales (presupuesto, precalificación crediticia y" +
        " documentos de mi expediente) conforme al Aviso de Privacidad, incluyendo su remisión al asesor inmobiliario que atenderá mi solicitud.");
  });

  it("la autorización por canal es la de la captación y nombra a quien atenderá, nunca un nombre fijo", () => {
    assert.equal(textoDeAutorizacion("email", "Ruth Flores"), "Autorizo que Ruth Flores me escriba por correo sobre esta solicitud.");
    assert.equal(textoDeAutorizacion("whatsapp", null), "Autorizo que el asesor de este sitio me escriba por WhatsApp sobre esta solicitud.");
  });
});
