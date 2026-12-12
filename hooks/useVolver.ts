"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/**
 * Lee el parámetro ?volver= de la URL actual (sin useSearchParams, para no
 * obligar a envolver la página en <Suspense>). En el servidor devuelve null.
 */
export function useVolver(): string | null {
  return useSyncExternalStore(
    noop,
    () => new URLSearchParams(window.location.search).get("volver"),
    () => null
  );
}
