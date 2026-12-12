type LogoProps = {
  /** "color": texto oscuro + guinda (fondos claros). "white": todo blanco (fondos oscuros o fotos). */
  variant?: "color" | "white";
  className?: string;
  showText?: boolean;
};

/** Montaña (Misti) + pin de ubicación. Se usa en header, footer, auth y favicon. */
export function LogoMark({ color = "var(--primary)", hole = "white", className = "" }: { color?: string; hole?: string; className?: string }) {
  return (
    <svg viewBox="0 0 108 64" className={className} aria-hidden="true" fill="none">
      {/* Silueta del volcán */}
      <path
        d="M4 46 C16 40 26 36 36 33 L42 35 L58 9 L64 13 L70 7 L88 28 L104 38"
        stroke={color} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round"
      />
      {/* Quebrada interior */}
      <path d="M30 40 L46 30 L50 32" stroke={color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      {/* Trazos del valle */}
      <path d="M6 53 C20 46 36 46 50 52" stroke={color} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M66 50 C76 44 88 42 100 45" stroke={color} strokeWidth="3.4" strokeLinecap="round" />
      {/* Pin */}
      <path
        d="M58 62 C53 54 49 49 49 43 A9 9 0 1 1 67 43 C67 49 63 54 58 62 Z"
        fill={color}
      />
      <circle cx="58" cy="43" r="3.6" fill={hole} />
    </svg>
  );
}

export default function Logo({ variant = "color", className = "", showText = true }: LogoProps) {
  const white = variant === "white";
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark
        className="h-9 w-auto shrink-0"
        color={white ? "#ffffff" : "var(--primary)"}
        hole={white ? "var(--primary)" : "#ffffff"}
      />
      {showText && (
        <span
          className="text-xl font-bold tracking-tight leading-none"
          style={{ fontFamily: "var(--font-heading)" }}
        >
          <span style={{ color: white ? "#ffffff" : "var(--text)" }}>Ruta</span>
          <span style={{ color: white ? "var(--accent-soft)" : "var(--primary)" }}>Misti</span>
        </span>
      )}
    </span>
  );
}
