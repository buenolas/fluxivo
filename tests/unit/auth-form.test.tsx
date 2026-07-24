import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthForm } from "@/components/auth/auth-form";
import { AuthFeedback } from "@/components/auth/auth-feedback";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  refresh: vi.fn(),
  signInWithPassword: vi.fn(),
  signInWithOAuth: vi.fn(),
  signUp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
  reauthenticate: vi.fn(),
  signOut: vi.fn(),
  fetch: vi.fn(),
  hardNavigate: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, refresh: mocks.refresh }),
}));

vi.mock("@/lib/browser-navigation", () => ({ hardNavigate: mocks.hardNavigate }));

vi.mock("@phosphor-icons/react", () => {
  const Icon = (props: React.ComponentProps<"svg">) => <svg {...props} />;
  return {
    CheckCircle: Icon,
    EnvelopeSimple: Icon,
    Eye: Icon,
    EyeSlash: Icon,
    GoogleLogo: Icon,
    LockKey: Icon,
    ShieldCheck: Icon,
    User: Icon,
    WarningCircle: Icon,
  };
});

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      signInWithPassword: mocks.signInWithPassword,
      signInWithOAuth: mocks.signInWithOAuth,
      signUp: mocks.signUp,
      resetPasswordForEmail: mocks.resetPasswordForEmail,
      updateUser: mocks.updateUser,
      reauthenticate: mocks.reauthenticate,
      signOut: mocks.signOut,
    },
  }),
}));

describe("AuthForm", { timeout: 15_000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.signInWithPassword.mockResolvedValue({ error: null });
    mocks.signInWithOAuth.mockResolvedValue({ error: null });
    mocks.signUp.mockResolvedValue({ data: { session: null }, error: null });
    mocks.resetPasswordForEmail.mockResolvedValue({ error: null });
    mocks.updateUser.mockResolvedValue({ error: null });
    mocks.reauthenticate.mockResolvedValue({ error: null });
    mocks.signOut.mockResolvedValue({ error: null });
    mocks.fetch.mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", mocks.fetch);
  });

  it("entra com e-mail e senha e respeita o destino permitido", async () => {
    const user = userEvent.setup();
    render(<AuthForm nextPath="/perfil?aba=seguranca" variant="login" />);

    await user.type(screen.getByLabelText("E-mail"), "Pessoa@Exemplo.com");
    await user.type(screen.getByLabelText("Senha"), "senha-segura");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    await waitFor(() => {
      expect(mocks.signInWithPassword).toHaveBeenCalledWith({ email: "pessoa@exemplo.com", password: "senha-segura" });
      expect(mocks.replace).toHaveBeenCalledWith("/perfil?aba=seguranca");
      expect(mocks.refresh).toHaveBeenCalled();
    });
  });

  it("usa POST como fallback e nunca serializa a senha na URL sem hidratação", () => {
    render(<AuthForm variant="login" />);

    const form = screen.getByRole("form", {
      name: "Formulário de autenticação",
    });
    expect(form).toHaveAttribute("method", "post");
    expect(form).toHaveAttribute("action", "/login");
  });

  it("inicia Google OAuth com PKCE apontando para o callback e destino seguro", async () => {
    const user = userEvent.setup();
    render(<AuthForm googleAuthEnabled nextPath="/notificacoes" variant="login" />);

    await user.click(screen.getByRole("button", { name: "Continuar com Google" }));

    await waitFor(() => expect(mocks.signInWithOAuth).toHaveBeenCalledOnce());
    const request = mocks.signInWithOAuth.mock.calls[0]?.[0] as {
      provider: string;
      options: { redirectTo: string };
    };
    const callback = new URL(request.options.redirectTo);

    expect(request.provider).toBe("google");
    expect(callback.pathname).toBe("/auth/callback");
    expect(callback.searchParams.get("next")).toBe("/notificacoes");
  });

  it("expõe claramente que o Google está indisponível quando o provedor não foi habilitado", () => {
    render(<AuthForm googleAuthEnabled={false} variant="login" />);

    expect(screen.getByRole("status")).toHaveTextContent("Google indisponível");
    expect(screen.queryByRole("button", { name: "Continuar com Google" })).not.toBeInTheDocument();
    expect(mocks.signInWithOAuth).not.toHaveBeenCalled();
  });

  it("valida a política completa antes de tentar criar a conta", async () => {
    const user = userEvent.setup();
    render(<AuthForm variant="signup" />);

    await user.type(screen.getByLabelText("Nome"), "Ana Souza");
    await user.type(screen.getByLabelText("E-mail"), "ana@example.com");
    await user.type(screen.getByLabelText("Senha"), "senhafraca1");
    await user.type(screen.getByLabelText("Confirmar senha"), "senhafraca1");
    await user.click(screen.getByRole("checkbox"));
    fireEvent.submit(screen.getByRole("form", { name: "Formulário de autenticação" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("A senha não atende aos requisitos");
    expect(screen.getByRole("alert")).toHaveTextContent("letra maiúscula, letra minúscula e número");
    expect(mocks.signUp).not.toHaveBeenCalled();
  });

  it("não envia o cadastro quando a confirmação de senha diverge", async () => {
    const user = userEvent.setup();
    render(<AuthForm variant="signup" />);

    await user.type(screen.getByLabelText("Nome"), "Ana Souza");
    await user.type(screen.getByLabelText("E-mail"), "ana@example.com");
    await user.type(screen.getByLabelText("Senha"), "Senha123");
    await user.type(screen.getByLabelText("Confirmar senha"), "Senha456");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Criar conta" }));

    expect(await screen.findByText("As senhas não coincidem")).toBeInTheDocument();
    expect(mocks.signUp).not.toHaveBeenCalled();
  });

  it("cria a conta com confirmação de e-mail pelo callback PKCE", async () => {
    const user = userEvent.setup();
    render(<AuthForm nextPath="/espacos" variant="signup" />);

    await user.type(screen.getByLabelText("Nome"), "Ana Souza");
    await user.type(screen.getByLabelText("E-mail"), "ana@example.com");
    await user.type(screen.getByLabelText("Senha"), "Senha123");
    await user.type(screen.getByLabelText("Confirmar senha"), "Senha123");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Criar conta" }));

    await waitFor(() => expect(mocks.signUp).toHaveBeenCalledOnce());
    const request = mocks.signUp.mock.calls[0]?.[0] as {
      email: string;
      options: { data: { full_name: string }; emailRedirectTo: string };
    };
    const callback = new URL(request.options.emailRedirectTo);

    expect(request.email).toBe("ana@example.com");
    expect(request.options.data.full_name).toBe("Ana Souza");
    expect(callback.pathname).toBe("/auth/callback");
    expect(callback.searchParams.get("next")).toBe("/espacos");
    expect(await screen.findByText("Confirme seu e-mail")).toBeInTheDocument();
    expect(screen.getByText(/Abra-o neste navegador/)).toBeInTheDocument();
  });

  it("envia recuperação para o estado de redefinição da rota prevista", async () => {
    const user = userEvent.setup();
    render(<AuthForm variant="recovery" />);

    await user.type(screen.getByLabelText("E-mail"), "ana@example.com");
    await user.click(screen.getByRole("button", { name: "Enviar instruções" }));

    await waitFor(() => expect(mocks.resetPasswordForEmail).toHaveBeenCalledOnce());
    const [, options] = mocks.resetPasswordForEmail.mock.calls[0] as [string, { redirectTo: string }];
    const callback = new URL(options.redirectTo);

    expect(callback.pathname).toBe("/auth/callback");
    expect(callback.searchParams.get("next")).toBe("/recuperar-senha?modo=redefinir");
    expect(await screen.findByText("Verifique seu e-mail")).toBeInTheDocument();
  });

  it("redefine a senha e encerra todas as sessões", async () => {
    const user = userEvent.setup();
    render(<AuthForm variant="reset" />);

    await user.type(screen.getByLabelText("Nova senha"), "NovaSenha123");
    await user.type(screen.getByLabelText("Confirmar senha"), "NovaSenha123");
    await user.click(screen.getByRole("button", { name: "Definir nova senha" }));

    await waitFor(() => {
      expect(mocks.updateUser).toHaveBeenCalledWith({ password: "NovaSenha123" });
      expect(mocks.fetch).toHaveBeenCalledWith("/auth/signout", { method: "POST" });
      expect(mocks.signOut).toHaveBeenCalledWith({ scope: "local" });
      expect(mocks.hardNavigate).toHaveBeenCalledWith("/login?status=senha-atualizada");
    });
  });

  it("solicita reautenticação e envia o nonce na troca de senha protegida", async () => {
    const user = userEvent.setup();
    mocks.updateUser
      .mockResolvedValueOnce({ error: { code: "reauthentication_needed" } })
      .mockResolvedValueOnce({ error: null });
    render(<AuthForm variant="reset" />);

    await user.type(screen.getByLabelText("Nova senha"), "NovaSenha123");
    await user.type(screen.getByLabelText("Confirmar senha"), "NovaSenha123");
    await user.click(screen.getByRole("button", { name: "Definir nova senha" }));

    await waitFor(() => expect(mocks.reauthenticate).toHaveBeenCalledOnce());
    expect(await screen.findByRole("status")).toHaveTextContent("Confirme que é você");
    await user.type(screen.getByLabelText("Código de confirmação"), "123456");
    await user.click(screen.getByRole("button", { name: "Definir nova senha" }));

    await waitFor(() => {
      expect(mocks.updateUser).toHaveBeenLastCalledWith({ password: "NovaSenha123", nonce: "123456" });
      expect(mocks.fetch).toHaveBeenCalledWith("/auth/signout", { method: "POST" });
      expect(mocks.signOut).toHaveBeenCalledWith({ scope: "local" });
    });
  });

  it("informa quando a senha mudou, mas o logout global falhou", async () => {
    const user = userEvent.setup();
    mocks.fetch.mockResolvedValueOnce({ ok: false });
    render(<AuthForm variant="reset" />);

    await user.type(screen.getByLabelText("Nova senha"), "NovaSenha123");
    await user.type(screen.getByLabelText("Confirmar senha"), "NovaSenha123");
    await user.click(screen.getByRole("button", { name: "Definir nova senha" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Senha alterada, mas a sessão continua ativa");
    expect(mocks.hardNavigate).not.toHaveBeenCalled();
  });
});

describe("AuthFeedback", () => {
  it("usa status para sucesso e alert para erro", () => {
    const { rerender } = render(
      <AuthFeedback feedback={{ tone: "success", title: "Tudo certo", message: "Operação concluída." }} />,
    );

    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");

    rerender(<AuthFeedback feedback={{ tone: "error", title: "Falha", message: "Tente novamente." }} />);
    expect(screen.getByRole("alert")).toHaveAttribute("aria-live", "assertive");
  });
});
