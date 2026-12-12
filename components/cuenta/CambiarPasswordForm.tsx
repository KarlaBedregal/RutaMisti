"use client";

import { useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cambiarPassword } from "@/actions/cuenta/cambiar-password";

export default function CambiarPasswordForm() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg(null);
    const form = e.currentTarget;
    const fd = new FormData(form);
    startTransition(async () => {
      const r = await cambiarPassword({
        actual: String(fd.get("actual") ?? ""),
        nueva: String(fd.get("nueva") ?? ""),
        confirmar: String(fd.get("confirmar") ?? ""),
      });
      if ("error" in r) setMsg({ ok: false, text: r.error });
      else {
        setMsg({ ok: true, text: "¡Listo! Tu contraseña fue cambiada." });
        form.reset();
      }
    });
  }

  return (
    <form onSubmit={enviar} className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="actual">Contraseña actual</Label>
        <Input id="actual" name="actual" type="password" autoComplete="current-password" required className="h-11" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="nueva">Nueva contraseña (mínimo 8 caracteres)</Label>
        <Input id="nueva" name="nueva" type="password" autoComplete="new-password" required minLength={8} className="h-11" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="confirmar">Repite la nueva contraseña</Label>
        <Input id="confirmar" name="confirmar" type="password" autoComplete="new-password" required className="h-11" />
      </div>
      {msg && <p className={`text-sm font-semibold ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.text}</p>}
      <button type="submit" disabled={isPending} className="w-full sm:w-auto px-6 py-3 rounded-xl font-semibold text-white disabled:opacity-50" style={{ backgroundColor: "var(--primary)" }}>
        {isPending ? "Guardando…" : "Cambiar contraseña"}
      </button>
    </form>
  );
}
