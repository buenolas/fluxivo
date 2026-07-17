import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { InstallCard } from "@/components/pwa/install-card";

describe("instalação PWA", () => {
  it("oferece instalação quando o navegador dispara o prompt", async () => {
    const prompt = vi.fn().mockResolvedValue(undefined);
    const event = new Event("beforeinstallprompt") as Event & {
      prompt: typeof prompt;
      userChoice: Promise<{ outcome: "accepted"; platform: string }>;
    };
    event.prompt = prompt;
    event.userChoice = Promise.resolve({ outcome: "accepted", platform: "web" });

    render(<InstallCard />);
    fireEvent(window, event);
    const button = await screen.findByRole("button", { name: "Instalar agora" });
    fireEvent.click(button);

    await waitFor(() => expect(prompt).toHaveBeenCalledOnce());
    expect(await screen.findByText("O Fluxivo já está instalado neste dispositivo.")).toBeVisible();
  });

  it("explica que alterações offline continuam bloqueadas", () => {
    render(<InstallCard />);
    expect(screen.getByText(/não habilita alterações offline/i)).toBeVisible();
  });
});
