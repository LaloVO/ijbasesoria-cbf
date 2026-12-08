// HPY-195 (IMPL-CBF-2): el embudo de compra de este sitio usa el paquete consentimiento-solicitud. `node --test tests/`
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

/*
 * HPY-195 (IMPL-CBF-2; owner, entrada 111): la regla vive en el módulo común (`consentimientoSolicitud.ts`); aquí, que el embudo de compra de este
 * sitio la use. Si una de estas falla, el sitio vuelve a capturar presupuesto o documentos de quien no aceptó el aviso, a mandar el lead sin aviso
 * ni consentimiento, o a decirle a la persona que sus datos no se comparten con nadie.
 */
const FORMULARIO = readFileSync(new URL("../src/components/home/FormularioMultiStep.tsx", import.meta.url), "utf8");
const CBF = readFileSync(new URL("../src/lib/cbf.ts", import.meta.url), "utf8");

/** El cuerpo de una función del componente: de su declaración al cierre de su función (el primer `  };` con la sangría del componente). */
function cuerpo(declaracion: string): string {
  const inicio = FORMULARIO.indexOf(declaracion);
  const fin = FORMULARIO.indexOf("\n  };\n", inicio);
  assert.ok(inicio > 0 && fin > inicio, `el embudo tiene ${declaracion}`);
  return FORMULARIO.slice(inicio, fin);
}

describe("embudo de compra con aviso y consentimiento (HPY-195, IMPL-CBF-2)", () => {
  it("no pasa del paso 3 (al presupuesto) sin las dos casillas obligatorias", () => {
    const siguiente = cuerpo("const handleNext = async () => {");
    const exige = siguiente.indexOf("if (currentStep === 3 && !consentimientoCompleto) {");
    assert.ok(exige > 0, "el paso 3 exige el aviso y el consentimiento");
    assert.ok(exige < siguiente.indexOf("setCurrentStep(currentStep + 1)"), "antes de avanzar");
    assert.match(FORMULARIO, /const consentimientoCompleto = puedeCapturarDatosFinancieros\(\{ aceptaAviso, aceptaDatos \}\);/);
  });

  it("no sube un documento sin el consentimiento", () => {
    const archivo = cuerpo("const handleFileChange = async");
    const exige = archivo.indexOf("if (!consentimientoCompleto) {");
    assert.ok(exige > 0 && exige < archivo.indexOf("uploadFile("), "sin el aviso aceptado no se sube nada");
  });

  it("arma el consentimiento antes de enviar y lo manda en el mismo POST", () => {
    const envio = cuerpo("const handleFormSubmit = async () => {");
    const pide = envio.indexOf("consentimientoDeLaSolicitud({ aceptaAviso, aceptaDatos, correo: autorizaCorreo, whatsapp: autorizaWhatsapp })");
    assert.ok(pide > 0, "el envío arma el consentimiento con las cuatro casillas");
    assert.ok(pide < envio.indexOf("setIsSubmitting(true)") && pide < envio.indexOf("submitLead("), "sin él no se envía nada");
    assert.match(envio, /const payload(: LeadSubmission)? = \{\n\s+consentimiento,\n/, "el lead lleva su consentimiento");
  });

  it("muestra el aviso en el paso 3, con sus casillas sin marcar, y el botón de enviar exige las dos obligatorias", () => {
    assert.match(FORMULARIO, /\{currentStep === 3 && \(\n\s+<div className="mt-8">\n\s+<ConsentimientoSolicitud\n\s+nombre=\{nombreDelSitio\(site, user\)\}/);
    for (const casilla of ["aceptaAviso, setAceptaAviso", "aceptaDatos, setAceptaDatos", "autorizaCorreo, setAutorizaCorreo", "autorizaWhatsapp, setAutorizaWhatsapp"]) {
      assert.ok(FORMULARIO.includes(`const [${casilla}] = useState(false);`), `${casilla}: ninguna casilla nace marcada`);
    }
    assert.match(FORMULARIO, /onClick=\{handleFormSubmit\}\n\s+disabled=\{isSubmitting \|\| !consentimientoCompleto\}/);
    assert.match(FORMULARIO, /if \(!valor\) setAceptaDatos\(false\);/, "quitar el aviso quita el consentimiento");
  });

  it("ya no le dice a la persona que sus datos no se comparten con nadie: remite al aviso", () => {
    assert.ok(!FORMULARIO.includes("No se divulga con ninguna plataforma externa"));
    assert.ok(FORMULARIO.includes("conforme al Aviso de Privacidad de Homepty."));
  });

  it("el tipo del lead exige el consentimiento", () => {
    assert.match(CBF, /\n\s+consentimiento: ConsentimientoDeLaSolicitud;\n\}/);
  });
});
