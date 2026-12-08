import { Checkbox } from "@/components/ui/checkbox";
import { AVISO_URL, TERMINOS_URL, TEXTO_DEL_CONSENTIMIENTO, textoDeAutorizacion } from "@/lib/consentimientoCaptacion";

interface ConsentimientoCaptacionProps {
  /** Quién atenderá la solicitud (`nombreDelSitio`); sin nombre, «el asesor de este sitio». */
  nombre: string | null;
  aceptaAviso: boolean;
  onAceptaAviso: (valor: boolean) => void;
  correo: boolean;
  onCorreo: (valor: boolean) => void;
  whatsapp: boolean;
  onWhatsapp: (valor: boolean) => void;
  disabled?: boolean;
}

/**
 * Paquete consentimiento-captacion 1.0.0 (HPY-195): el aviso de privacidad con el consentimiento expreso (obligatorio) y la autorización de
 * contacto por correo y por WhatsApp (opcionales), al final del formulario de venta. Igual en la plantilla y en cada sitio; los colores salen
 * del tema del sitio. Ver `src/lib/consentimientoCaptacion.ts`.
 */
export default function ConsentimientoCaptacion({
  nombre,
  aceptaAviso,
  onAceptaAviso,
  correo,
  onCorreo,
  whatsapp,
  onWhatsapp,
  disabled = false,
}: ConsentimientoCaptacionProps) {
  const canales = [
    { canal: "email" as const, valor: correo, cambiar: onCorreo },
    { canal: "whatsapp" as const, valor: whatsapp, cambiar: onWhatsapp },
  ];
  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-5 text-left">
      <div className="flex items-start gap-3">
        <Checkbox
          id="captacion-aviso"
          checked={aceptaAviso}
          onCheckedChange={(valor) => onAceptaAviso(valor === true)}
          disabled={disabled}
          aria-required="true"
          className="mt-0.5"
        />
        <label htmlFor="captacion-aviso" className="cursor-pointer font-sans text-xs leading-relaxed text-muted-foreground">
          {TEXTO_DEL_CONSENTIMIENTO.antes}
          <a href={TERMINOS_URL} target="_blank" rel="noopener noreferrer" className="text-primary underline">
            {TEXTO_DEL_CONSENTIMIENTO.terminos}
          </a>
          {TEXTO_DEL_CONSENTIMIENTO.entre}
          <a href={AVISO_URL} target="_blank" rel="noopener noreferrer" className="text-primary underline">
            {TEXTO_DEL_CONSENTIMIENTO.aviso}
          </a>
          {TEXTO_DEL_CONSENTIMIENTO.despues}
        </label>
      </div>
      {canales.map(({ canal, valor, cambiar }) => (
        <div key={canal} className="flex items-start gap-3">
          <Checkbox
            id={`captacion-${canal}`}
            checked={valor}
            onCheckedChange={(nuevo) => cambiar(nuevo === true)}
            disabled={disabled}
            className="mt-0.5"
          />
          <label htmlFor={`captacion-${canal}`} className="cursor-pointer font-sans text-xs leading-relaxed text-muted-foreground">
            {textoDeAutorizacion(canal, nombre)}
          </label>
        </div>
      ))}
    </div>
  );
}
