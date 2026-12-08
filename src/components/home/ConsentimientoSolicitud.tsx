import { Checkbox } from "@/components/ui/checkbox";
import { textoDeAutorizacion } from "@/lib/consentimientoCaptacion";
import {
  AVISO_URL,
  TERMINOS_URL,
  TEXTO_DEL_AVISO_DE_LA_SOLICITUD,
  TEXTO_DEL_CONSENTIMIENTO_DE_LA_SOLICITUD,
} from "@/lib/consentimientoSolicitud";

interface ConsentimientoSolicitudProps {
  /** Quién atenderá la solicitud (`nombreDelSitio`); sin nombre, «el asesor de este sitio». */
  nombre: string | null;
  aceptaAviso: boolean;
  onAceptaAviso: (valor: boolean) => void;
  aceptaDatos: boolean;
  onAceptaDatos: (valor: boolean) => void;
  correo: boolean;
  onCorreo: (valor: boolean) => void;
  whatsapp: boolean;
  onWhatsapp: (valor: boolean) => void;
  disabled?: boolean;
}

/**
 * Paquete consentimiento-solicitud 1.0.0 (HPY-195, IMPL-CBF-2): antes del presupuesto del embudo de compra, el aviso de privacidad y el
 * consentimiento expreso de Homepty.com (obligatorios; el segundo, después del primero, como en Homepty.com) y la autorización de contacto por
 * correo y por WhatsApp (opcionales). Igual en la plantilla y en cada sitio; los colores salen del tema del sitio. Ver
 * `src/lib/consentimientoSolicitud.ts`.
 */
export default function ConsentimientoSolicitud({
  nombre,
  aceptaAviso,
  onAceptaAviso,
  aceptaDatos,
  onAceptaDatos,
  correo,
  onCorreo,
  whatsapp,
  onWhatsapp,
  disabled = false,
}: ConsentimientoSolicitudProps) {
  const t = TEXTO_DEL_AVISO_DE_LA_SOLICITUD;
  const canales = [
    { canal: "email" as const, valor: correo, cambiar: onCorreo },
    { canal: "whatsapp" as const, valor: whatsapp, cambiar: onWhatsapp },
  ];
  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-5 text-left">
      <p className="font-sans text-xs font-semibold text-foreground">{t.titulo}</p>
      <div className="flex items-start gap-3">
        <Checkbox
          id="solicitud-aviso"
          checked={aceptaAviso}
          onCheckedChange={(valor) => onAceptaAviso(valor === true)}
          disabled={disabled}
          aria-required="true"
          className="mt-0.5"
        />
        <label htmlFor="solicitud-aviso" className="cursor-pointer font-sans text-xs leading-relaxed text-muted-foreground">
          {t.antes}
          <a href={TERMINOS_URL} target="_blank" rel="noopener noreferrer" className="text-primary underline">
            {t.terminos}
          </a>
          {t.entre}
          <a href={AVISO_URL} target="_blank" rel="noopener noreferrer" className="text-primary underline">
            {t.aviso}
          </a>
          {t.despues}
        </label>
      </div>
      <div className="flex items-start gap-3">
        <Checkbox
          id="solicitud-datos"
          checked={aceptaDatos}
          onCheckedChange={(valor) => onAceptaDatos(valor === true)}
          disabled={disabled || !aceptaAviso}
          aria-required="true"
          className="mt-0.5"
        />
        <label htmlFor="solicitud-datos" className="cursor-pointer font-sans text-xs leading-relaxed text-muted-foreground">
          {TEXTO_DEL_CONSENTIMIENTO_DE_LA_SOLICITUD}
        </label>
      </div>
      {canales.map(({ canal, valor, cambiar }) => (
        <div key={canal} className="flex items-start gap-3">
          <Checkbox
            id={`solicitud-${canal}`}
            checked={valor}
            onCheckedChange={(nuevo) => cambiar(nuevo === true)}
            disabled={disabled}
            className="mt-0.5"
          />
          <label htmlFor={`solicitud-${canal}`} className="cursor-pointer font-sans text-xs leading-relaxed text-muted-foreground">
            {textoDeAutorizacion(canal, nombre)}
          </label>
        </div>
      ))}
    </div>
  );
}
