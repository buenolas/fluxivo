import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LogoutButton } from "@/components/auth/logout-button";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  refresh: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, refresh: mocks.refresh }),
}));

vi.mock("@phosphor-icons/react", () => ({
  SignOut: (props: React.ComponentProps<"svg">) => <svg {...props} />,
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { signOut: mocks.signOut } }),
}));

describe("LogoutButton", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.signOut.mockResolvedValue({ error: null });
  });

  it("solicita confirmação antes de encerrar todas as sessões", async () => {
    const user = userEvent.setup();
    render(<LogoutButton />);

    await user.click(screen.getByRole("button", { name: "Sair de todos os dispositivos" }));

    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Encerrar sessão em todos os dispositivos?" })).toBeInTheDocument();
    expect(mocks.signOut).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("redireciona somente depois do logout global confirmado e bem-sucedido", async () => {
    const user = userEvent.setup();
    render(<LogoutButton />);

    await user.click(screen.getByRole("button", { name: "Sair de todos os dispositivos" }));
    await user.click(screen.getByRole("button", { name: "Confirmar saída" }));

    await waitFor(() => {
      expect(mocks.signOut).toHaveBeenCalledWith({ scope: "global" });
      expect(mocks.replace).toHaveBeenCalledWith("/login?status=sessao-encerrada");
      expect(mocks.refresh).toHaveBeenCalled();
    });
  });

  it("anuncia a falha e deixa uma ação clara para tentar novamente", async () => {
    const user = userEvent.setup();
    mocks.signOut.mockResolvedValueOnce({ error: { code: "request_timeout" } });
    render(<LogoutButton />);

    await user.click(screen.getByRole("button", { name: "Sair de todos os dispositivos" }));
    await user.click(screen.getByRole("button", { name: "Confirmar saída" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Sua conta continua conectada neste navegador",
    );
    expect(screen.getByRole("button", { name: "Tentar novamente" })).toBeEnabled();
    expect(mocks.replace).not.toHaveBeenCalled();
  });
});
