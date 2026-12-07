// Google Ads en ESTE sitio: la cuenta de su dueño y dónde se envía la conversión. `node --test tests/*.test.ts`
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { resolveGoogleAdsConfig } from "../src/lib/googleAds.ts";

/** La cuenta del dueño en `src/lib/tracking.ts`; vacía mientras el dueño no comparta su etiqueta. */
const EXPECTED_ACCOUNT = { id: "", conversionLabel: "" };

/** Los formularios de contacto: el archivo y la llamada que envía la solicitud a CBF. */
const CONVERSION_POINTS: [file: string, submit: string][] = [
  ["src/components/home/FormularioMultiStep.tsx", "await submitLead("],
  ["src/components/home/FormularioVenderPropiedad.tsx", "await submitSellerInquiry("],
];

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

function sourceFiles(dir: string): string[] {
  return readdirSync(new URL(`../${dir}`, import.meta.url)).flatMap((name) => {
    const path = `${dir}/${name}`;
    if (path === "src/components/ui") return [];
    if (statSync(new URL(`../${path}`, import.meta.url)).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

function siteConstant(source: string, name: string): string {
  const match = source.match(new RegExp(`const ${name} = "([^"]*)";`));
  assert.ok(match, `${name} en src/lib/tracking.ts`);
  return match[1];
}

describe("cuenta de Google Ads del sitio", () => {
  const source = read("src/lib/tracking.ts");
  const account = {
    id: siteConstant(source, "SITE_GOOGLE_ADS_ID"),
    conversionLabel: siteConstant(source, "SITE_GOOGLE_ADS_CONVERSION_LABEL"),
  };

  it("es la del dueño", () => {
    assert.deepEqual(account, EXPECTED_ACCOUNT);
  });

  it(EXPECTED_ACCOUNT.id ? "es válida y envía conversiones" : "sin cuenta conectada no se carga nada", () => {
    const config = resolveGoogleAdsConfig(account.id, account.conversionLabel);
    assert.deepEqual(config, EXPECTED_ACCOUNT.id ? EXPECTED_ACCOUNT : null);
  });

  it("el entorno del despliegue la reemplaza completa: ID y etiqueta juntos", () => {
    assert.match(source, /const fromEnvironment = Boolean\(import\.meta\.env\.VITE_GOOGLE_ADS_ID\);/);
    assert.match(source, /fromEnvironment \? import\.meta\.env\.VITE_GOOGLE_ADS_ID : SITE_GOOGLE_ADS_ID,/);
    assert.match(
      source,
      /fromEnvironment \? import\.meta\.env\.VITE_GOOGLE_ADS_CONVERSION_LABEL : SITE_GOOGLE_ADS_CONVERSION_LABEL,/,
    );
  });
});

describe("dónde se mide", () => {
  it("main.tsx instala la etiqueta antes de montar la app", () => {
    const main = read("src/main.tsx");
    assert.match(main, /import \{ initTracking \} from "\.\/lib\/tracking";/);
    const init = main.indexOf("initTracking();");
    assert.ok(init !== -1 && init < main.indexOf("createRoot("), "initTracking() antes de createRoot");
  });

  for (const [file, submit] of CONVERSION_POINTS) {
    it(`${file}: la conversión sólo sale tras enviar con éxito`, () => {
      const source = read(file);
      assert.match(source, /import \{ trackContactConversion \} from "@\/lib\/tracking";/);
      const sent = source.indexOf(submit);
      assert.ok(sent !== -1, `${submit} en ${file}`);
      const conversion = source.indexOf("trackContactConversion();", sent);
      const failure = source.indexOf("catch", sent);
      assert.ok(conversion !== -1 && conversion < failure, "después del envío y antes del catch");
      assert.equal(source.indexOf("trackContactConversion();"), conversion, "ninguna antes del envío");
      assert.equal(source.split("trackContactConversion();").length - 1, 1, "una sola por envío");
    });
  }

  it("cada WhatsApp, teléfono o correo que se abre con código (no con un enlace) avisa su clic de contacto", () => {
    // window.open siempre se trata como contacto (la URL puede venir en una variable); location.* sólo si su valor es un
    // contacto. Una ruta del sitio no cuenta, y un caso que no sea contacto se marca con «google-ads: no es contacto».
    const CONTACT = /wa\.me|whatsapp|tel:|mailto:/i;
    const missing: string[] = [];
    for (const file of sourceFiles("src")) {
      const lines = read(file).split("\n");
      lines.forEach((line, index) => {
        const opens = /window\.open\(|location\.(?:href\s*=|assign\(|replace\()/.exec(line);
        if (!opens) return;
        if (`${lines[index - 1] ?? ""}${line}`.includes("google-ads: no es contacto")) return;
        const target = line.slice(opens.index + opens[0].length).trim();
        if (/^["'`]\//.test(target)) return;
        const variable = /^([A-Za-z_$][\w$]*)\s*[,;)]?/.exec(target)?.[1];
        const assignment = variable ? new RegExp(`\\b${variable}\\b\\s*=[^=>]`) : null;
        const contact =
          CONTACT.test(line) ||
          opens[0] === "window.open(" ||
          (assignment !== null && lines.slice(Math.max(0, index - 15), index).some((l) => assignment.test(l) && CONTACT.test(l)));
        if (!contact) return;
        const handler = lines.slice(Math.max(0, index - 3), index + 1).join("\n");
        if (!handler.includes("trackContactClick()")) missing.push(`${file}:${index + 1}`);
      });
    }
    assert.deepEqual(missing, []);
  });
});
