// HPY-195 (SITIOS-195 D-SITIOS195-1): el formulario de venta ofrece la operación con el id y el nombre del catálogo de CBF. `node --test tests/`
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

/*
 * Por qué importa (owner, entrada 17: «la operación que quiere hacer el propietario, con los ids y nombres del catálogo»): CBF guarda
 * `id_tipo_accion` tal cual y la Suite lo lee contra `accionespropiedades`, donde el 7 es «Inversión». Una lista fija en el sitio con el 7 como
 * «Permuta» hace que el propietario que elige «Permuta» quede registrado como «Inversión» en la bandeja del asesor (SITIOS-195 lo vio en el
 * navegador: el sitio ofrecía «Venta … Permuta» y CBF de producción responde «Compra-venta … Inversión»). El catálogo es la única fuente.
 */
const FORM = readFileSync(new URL("../src/components/home/FormularioVenderPropiedad.tsx", import.meta.url), "utf8");
const LIB = readFileSync(new URL("../src/lib/sellerInquiry.ts", import.meta.url), "utf8");

describe("la operación del formulario de venta sale del catálogo de CBF (HPY-195, SITIOS-195)", () => {
  it("la lectura del catálogo `operaciones` existe y no inventa opciones si CBF falla", () => {
    assert.match(LIB, /export function fetchOperaciones\(\): Promise<[^\n]*> \{\s*return fetchCatalog<[^\n]*>\("operaciones"\)\.catch\(\(\) => \[\]\);/);
  });
  it("el formulario carga el catálogo y pinta su id y su nombre", () => {
    assert.match(FORM, /fetchOperaciones\(\)\.then\(setTiposAccion\)/);
    assert.match(FORM, /tiposAccion\.map\(\((\w+)\) => \(\s*<SelectItem key=\{\1\.id_accion_propiedad\} value=\{String\(\1\.id_accion_propiedad\)\}>\s*\{\1\.nombre_accion_propiedad\}/);
  });
  it("no queda una lista fija de operaciones (ni «Permuta»)", () => {
    assert.doesNotMatch(FORM, /const (TIPOS_ACCION|TIPOS_OPERACION)\s*=/);
    assert.doesNotMatch(FORM, /label: "(Permuta|Venta|Pre-Venta)"/);
  });
});
