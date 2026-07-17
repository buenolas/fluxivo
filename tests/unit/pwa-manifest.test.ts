import { describe, expect, it } from "vitest";

import manifest from "../../src/app/manifest";

describe("manifesto PWA", () => {
  it("declara a experiência instalável em pt-BR com as cores da marca", () => {
    expect(manifest()).toMatchObject({
      id: "/",
      name: "Fluxivo — objetivos financeiros em conjunto",
      short_name: "Fluxivo",
      lang: "pt-BR",
      start_url: "/",
      scope: "/",
      display: "standalone",
      background_color: "#F5F9FF",
      theme_color: "#061B49",
    });
  });

  it("oferece ícones any e maskable em 192 e 512 pixels", () => {
    expect(manifest().icons).toEqual([
      {
        src: "/brand/icons/pwa-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/brand/icons/pwa-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/brand/icons/pwa-maskable-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/brand/icons/pwa-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ]);
  });
});
