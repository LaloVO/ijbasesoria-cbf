// HPY-195 (SITIOS-195 D-SITIOS195-2): cada pie que pinta una página del sitio lleva al aviso de privacidad y a los términos de Homepty.com. `node --test tests/`
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/*
 * Por qué importa (owner, entradas 111 y 118; REV-195-CONSUMIDORES F2; DISENO D7): las etiquetas de medición del sitio corren para todo visitante y el
 * aviso que las explica sólo se alcanza desde el pie. `piePrivacidad.test.ts` mira el pie común (`Footer.tsx`), pero hay páginas que pintan el suyo
 * (la portada, el formulario de venta, desarrollos, la ficha): SITIOS-195 los vio en el navegador sin el aviso ni los términos, o con ligas a "#".
 * Esta prueba recorre TODOS los `<footer>` de `src/` (salvo el pie de una cita, dentro de `<blockquote>`): si uno nuevo nace sin las dos ligas, falla.
 */
const SRC = fileURLToPath(new URL("../src/", import.meta.url));
const archivos = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => { const r = join(dir, n); return statSync(r).isDirectory() ? archivos(r) : /\.tsx$/.test(n) ? [r] : []; });

type Pie = { archivo: string; bloque: string; codigo: string };
const pies: Pie[] = [];
for (const archivo of archivos(SRC)) {
  const codigo = readFileSync(archivo, "utf8");
  for (let i = codigo.indexOf("<footer"); i >= 0; i = codigo.indexOf("<footer", i + 7)) {
    const antes = codigo.slice(0, i);
    if (antes.lastIndexOf("<blockquote") > antes.lastIndexOf("</blockquote>")) continue; // el pie de una cita, no de la página
    const fin = codigo.indexOf("</footer>", i);
    assert.ok(fin > i, `${archivo}: <footer> sin cerrar`);
    pies.push({ archivo: archivo.slice(SRC.length), bloque: codigo.slice(i, fin), codigo });
  }
}

/** Las ligas del bloque a un destino: `<a … href={CONST} …>` o `href="url"`, o la lista que el bloque pinta con `.map(` y que trae ese destino. */
function ligaA(p: Pie, constante: string, url: string, etiqueta: string): boolean {
  const directa = new RegExp(`<a\\s[^>]*href=(\\{${constante}\\}|"${url}")[^>]*>\\s*${etiqueta}\\s*</a>`);
  const externa = (t: string) => t.includes('target="_blank"') && t.includes('rel="noopener noreferrer"');
  const m = directa.exec(p.bloque);
  if (m) return externa(m[0]);
  // En una lista (`{ name: "Aviso de Privacidad", href: AVISO_URL }`) que el bloque pinta con `<a … href={x.href} target=…>`.
  const enLista = new RegExp(`\\{[^{}]*${etiqueta}[^{}]*href:\\s*(${constante}|["']${url}["'])[^{}]*\\}|\\{[^{}]*href:\\s*(${constante}|["']${url}["'])[^{}]*${etiqueta}[^{}]*\\}`).exec(p.codigo);
  if (!enLista) return false;
  // La lista que la trae (`legal: [ … ]` o `const legal = [ … ]`) y la primera liga de su `.map(` dentro del pie.
  const abre = p.codigo.lastIndexOf("[", enLista.index);
  const nombre = /(\w+)\s*[:=]\s*$/.exec(p.codigo.slice(0, abre))?.[1];
  const mapa = nombre ? p.bloque.indexOf(`${nombre}.map(`) : -1;
  if (mapa < 0) return false;
  const a = /<(a|Link)\s[^>]*>/.exec(p.bloque.slice(mapa));
  return !!a && a[1] === "a" && externa(a[0]);
}

describe("cada pie de página del sitio lleva al aviso y a los términos de Homepty.com (HPY-195, SITIOS-195)", () => {
  it("el sitio tiene al menos un pie", () => assert.ok(pies.length > 0));
  for (const p of pies) {
    it(`${p.archivo}: «Aviso de Privacidad» y «Términos y Condiciones», cada una con <a> a Homepty.com que se abre aparte`, () => {
      assert.ok(ligaA(p, "AVISO_URL", "https://homepty.com/privacidad", "Aviso de Privacidad"), `${p.archivo}: el pie no liga el aviso de privacidad`);
      assert.ok(ligaA(p, "TERMINOS_URL", "https://homepty.com/terminos", "Términos y Condiciones"), `${p.archivo}: el pie no liga los términos`);
    });
    it(`${p.archivo}: ninguna liga legal a "#" ni relativa`, () => {
      assert.doesNotMatch(p.bloque, /<a\s[^>]*href=["']#["'][^>]*>\s*(\{t\(['"]footer\.(privacy|terms)['"]\)\}|Aviso|Política|Términos)/);
      assert.doesNotMatch(p.bloque, /["'`]\/(privacidad|terminos|aviso-legal)["'`]/);
    });
  }
});
