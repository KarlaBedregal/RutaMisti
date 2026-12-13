export { cn } from "cn"

/**
 * Deja un número listo para wa.me (solo dígitos, con código de país).
 * wa.me necesita el código de país: si es un celular peruano de 9 dígitos
 * (empieza con 9) guardado sin el 51, se lo agrega.
 */
export function numeroWhatsApp(numero: string): string {
  const digitos = numero.replace(/\D/g, "");
  return digitos.length === 9 && digitos.startsWith("9") ? `51${digitos}` : digitos;
}
