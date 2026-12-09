// HPY-195: el formulario de venta de este sitio usa el paquete consentimiento-captacion. `node --test tests/`
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

/*
 * HPY-195 (DISENO D7): la regla vive en el módulo común (`consentimientoCaptacion.ts`); aquí, que el formulario de venta de este sitio la use. Si
 * una de estas falla, el sitio vuelve a mandar la captación sin aviso ni consentimiento, sube archivos de quien no aceptó el aviso, o deja enviar
 * sin aceptarlo.
 */
const FORMULARIO = readFileSync(new URL("../src/components/home/FormularioVenderPropiedad.tsx", import.meta.url), "utf8");
const ENVIO = readFileSync(new URL("../src/lib/sellerInquiry.ts", import.meta.url), "utf8");

/** El cuerpo de `handleFormSubmit`: de su declaración al cierre de su función (el primer `  };` con la sangría del componente). */
function cuerpoDelEnvio(): string {
  const inicio = FORMULARIO.indexOf("const handleFormSubmit = async");
  const fin = FORMULARIO.indexOf("\n  };\n", inicio);
  assert.ok(inicio > 0 && fin > inicio, "el formulario tiene su manejador de envío");
  return FORMULARIO.slice(inicio, fin);
}

describe("formulario de venta con aviso y consentimiento (HPY-195)", () => {
  it("arma el consentimiento antes de subir un solo archivo y lo manda en el mismo POST", () => {
    const envio = cuerpoDelEnvio();
    const pide = envio.indexOf("consentimientoDeLaCaptacion({ aceptaAviso, correo: autorizaCorreo, whatsapp: autorizaWhatsapp })");
    assert.ok(pide > 0, "el envío arma el consentimiento con las tres casillas");
    const subidas = ["uploadFile(", "uploadSellerFile("].map((llamada) => envio.indexOf(llamada)).filter((i) => i >= 0);
    assert.ok(subidas.length > 0 && pide < Math.min(...subidas), "sin el aviso aceptado no se sube nada");
    assert.match(envio, /submitSellerInquiry\(\{[\s\S]*?\n\s+consentimiento,\n\s+\}\);/, "la captación lleva su consentimiento");
  });

  it("muestra el aviso con sus casillas y no deja enviar sin aceptarlo", () => {
    assert.match(FORMULARIO, /<ConsentimientoCaptacion\n\s+nombre=\{nombreDelSitio\(site, user\)\}/);
    assert.match(FORMULARIO, /disabled=\{isSubmitting \|\| !aceptaAviso\}/);
    for (const casilla of ["aceptaAviso, setAceptaAviso", "autorizaCorreo, setAutorizaCorreo", "autorizaWhatsapp, setAutorizaWhatsapp"]) {
      assert.ok(FORMULARIO.includes(`const [${casilla}] = useState(false);`), `${casilla}: ninguna casilla nace marcada`);
    }
  });

  it("no sube un documento sin el aviso aceptado, y el aviso se ve antes de los documentos (REV-195-CONSUMIDORES F1)", () => {
    const inicio = FORMULARIO.indexOf("const handleDocUpload = async");
    const fin = FORMULARIO.indexOf("\n  };\n", inicio);
    assert.ok(inicio > 0 && fin > inicio, "el formulario tiene su manejador de documentos");
    const documento = FORMULARIO.slice(inicio, fin);
    const exige = documento.indexOf("if (!aceptaAviso) {");
    const subidas = ["uploadFile(", "uploadSellerFile("].map((llamada) => documento.indexOf(llamada)).filter((i) => i >= 0);
    assert.ok(exige > 0 && subidas.length > 0 && exige < Math.min(...subidas), "sin el aviso aceptado no se sube un documento");
    const aviso = FORMULARIO.indexOf("<ConsentimientoCaptacion");
    const documentos = FORMULARIO.indexOf("onChange={(e) => handleDocUpload(e, doc.id)}");
    assert.ok(aviso > 0 && documentos > aviso, "el aviso y su casilla están antes de los documentos del paso 5");
  });

  it("el tipo de la captación exige el consentimiento", () => {
    assert.match(ENVIO, /\n\s+consentimiento: ConsentimientoDeCaptacion;\n/);
  });
});
