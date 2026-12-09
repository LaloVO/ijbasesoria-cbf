// HPY-195 (REV-195-CONSUMIDORES F2): el pie del sitio lleva al aviso de privacidad y a los términos de Homepty.com. `node --test tests/`
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { AVISO_URL, TERMINOS_URL } from "../src/lib/consentimientoCaptacion.ts";

/*
 * Por qué importa (owner, entrada 111; DISENO D7 se apoya en «la liga a https://homepty.com/privacidad que su pie ya tiene»): las etiquetas de
 * medición del sitio corren para todo visitante, no sólo para quien abre un formulario, y el aviso que las explica sólo se alcanza desde el pie.
 * El sitio no publica el aviso ni los términos (los publica Homepty.com): una liga relativa (`/privacidad`, `/terminos`, `/aviso-legal`) da la
 * página «no encontrada» y una a "#" no lleva a ninguna parte. Si una de estas falla, el visitante vuelve a quedarse sin su aviso.
 */
const RUTA = ["../src/components/Footer.tsx", "../src/components/layout/Footer.tsx"]
  .map((ruta) => new URL(ruta, import.meta.url))
  .find((url) => existsSync(url));
assert.ok(RUTA, "el sitio tiene su pie");
const PIE = readFileSync(RUTA, "utf8");

/** Las formas de escribir un destino legal en el pie: la constante del paquete o su URL entre comillas. */
function formas(constante: string, url: string): string[] {
  return [constante, `"${url}"`, `'${url}'`];
}

/**
 * Las etiquetas que pintan un destino: la etiqueta `<a …>` o `<Link …>` cuyo atributo lo trae, o, si el destino vive en una lista
 * (`{ href: AVISO_URL, … }`), la primera etiqueta del `.map(` de esa lista.
 */
function etiquetasQuePintan(destinos: string[]): string[] {
  const etiquetas: string[] = [];
  for (const destino of destinos) {
    for (let i = PIE.indexOf(destino); i >= 0; i = PIE.indexOf(destino, i + destino.length)) {
      const abre = PIE.lastIndexOf("<", i);
      const dentro = abre >= 0 ? PIE.slice(abre, i).replace(/=>/g, "=_") : ">";
      if (!dentro.includes(">") && /^<(a|Link)\s/.test(dentro)) {
        etiquetas.push(PIE.slice(abre, PIE.indexOf(">", i) + 1));
        continue;
      }
      const lista = PIE.lastIndexOf("[", i);
      const nombre = lista >= 0 ? /(\w+)\s*[:=]\s*$/.exec(PIE.slice(0, lista))?.[1] : undefined;
      if (!nombre || PIE.slice(lista, i).includes("]")) continue;
      const mapa = PIE.indexOf(`${nombre}.map(`);
      assert.ok(mapa > 0, `la lista ${nombre} se pinta`);
      const etiqueta = /<(a|Link)\s[^>]*>/.exec(PIE.slice(mapa));
      assert.ok(etiqueta, `la lista ${nombre} pinta una liga`);
      etiquetas.push(etiqueta[0]);
    }
  }
  return etiquetas;
}

function ligaExterna(etiqueta: string): boolean {
  return /^<a\s/.test(etiqueta) && etiqueta.includes('target="_blank"') && etiqueta.includes('rel="noopener noreferrer"');
}

describe("el pie lleva al aviso de privacidad de Homepty.com (HPY-195, REV-195-CONSUMIDORES F2)", () => {
  it("el aviso de privacidad: una liga <a> a Homepty.com que se abre aparte", () => {
    const etiquetas = etiquetasQuePintan(formas("AVISO_URL", AVISO_URL));
    assert.ok(etiquetas.length > 0, "el pie liga el aviso de privacidad de Homepty.com");
    for (const etiqueta of etiquetas) assert.ok(ligaExterna(etiqueta), `liga externa: ${etiqueta}`);
  });

  it("los términos y condiciones: una liga <a> a Homepty.com que se abre aparte", () => {
    const etiquetas = etiquetasQuePintan(formas("TERMINOS_URL", TERMINOS_URL));
    assert.ok(etiquetas.length > 0, "el pie liga los términos de Homepty.com");
    for (const etiqueta of etiquetas) assert.ok(ligaExterna(etiqueta), `liga externa: ${etiqueta}`);
  });

  it("las constantes vienen del paquete común, y ninguna liga legal es relativa ni a \"#\"", () => {
    for (const constante of ["AVISO_URL", "TERMINOS_URL"]) {
      if (PIE.includes(constante)) {
        assert.match(PIE, new RegExp(`import\\s*\\{[^}]*\\b${constante}\\b[^}]*\\}\\s*from\\s*['"]@/lib/consentimientoCaptacion['"]`));
      }
    }
    assert.doesNotMatch(PIE, /["'`]\/(privacidad|terminos|aviso-legal)["'`]/, "el sitio no tiene esas páginas");
    assert.doesNotMatch(PIE, /href=["']#["'][^>]*>\s*(Aviso|Política|Términos)/, "una liga legal a #");
    assert.doesNotMatch(PIE, /(Aviso|Política|Términos)[^}\n]*href:\s*["']#["']|href:\s*["']#["'][^}\n]*(Aviso|Política|Términos)/, "una liga legal a #");
  });
});
