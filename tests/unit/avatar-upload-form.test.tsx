import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AvatarUploadForm } from "@/components/profile/avatar-upload-form";

describe("upload de avatar", () => {
  it("expõe formatos, tamanho e privacidade do arquivo", () => {
    render(<AvatarUploadForm currentAvatarUrl={null} initials="LB" name="Lucas Bueno" />);

    expect(screen.getByLabelText("Novo avatar")).toHaveAttribute("accept", "image/jpeg,image/png,image/webp");
    expect(screen.getByText(/até 5 MB/i)).toBeVisible();
    expect(screen.getByText(/imagem fica privada/i)).toBeVisible();
    expect(screen.getByText("LB")).toBeVisible();
    expect(screen.getByText("Escolher imagem")).toBeVisible();
    expect(screen.getByRole("button", { name: "Salvar nova foto" })).toBeDisabled();
  });
});
