import { describe, it, expect } from "vitest";
import { numeroWhatsApp } from "@/lib/utils";

describe("numeroWhatsApp", () => {
  it("agrega el 51 a un celular peruano de 9 dígitos", () => {
    expect(numeroWhatsApp("951234567")).toBe("51951234567");
    expect(numeroWhatsApp("951 234 567")).toBe("51951234567");
  });
  it("deja igual un número que ya tiene código de país", () => {
    expect(numeroWhatsApp("+51951234567")).toBe("51951234567");
    expect(numeroWhatsApp("+1 555 000 0001")).toBe("15550000001");
  });
});
