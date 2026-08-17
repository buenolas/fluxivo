import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import ProductLoading from "@/app/(product)/loading";
import { PageFeedback } from "@/components/product/page-feedback";
import { ProgressBar } from "@/components/product/progress-bar";
import { StatePanel } from "@/components/product/state-panel";

describe("componentes fundamentais", () => {
  it("expõe um estado de carregamento identificável", () => {
    const { container } = render(<ProductLoading />);

    expect(
      container.querySelector('[data-state="loading"]'),
    ).toBeInTheDocument();
  });

  it("renderiza um estado de produto com semântica e conteúdo próprios", () => {
    const { container } = render(
      <StatePanel
        state="empty"
        title="Nenhum Espaço por aqui"
        description="Crie o primeiro Espaço para começar."
      />,
    );

    expect(container.querySelector('[data-state="empty"]')).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Nenhum Espaço por aqui",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Crie o primeiro Espaço para começar."),
    ).toBeInTheDocument();
  });

  it("limita o progresso visual a 100% e informa o excedente", () => {
    render(<ProgressBar value={140} label="Progresso da meta" />);

    const progress = screen.getByRole("progressbar", {
      name: "Progresso da meta",
    });
    expect(progress).toHaveAttribute("aria-valuemin", "0");
    expect(progress).toHaveAttribute("aria-valuemax", "100");
    expect(progress).toHaveAttribute("aria-valuenow", "100");
    expect(
      screen.getByText("Excedente de 40% mostrado separadamente."),
    ).toBeInTheDocument();
  });

  it("diferencia feedback de sucesso e erro para tecnologias assistivas", () => {
    const { rerender } = render(<PageFeedback success="Espaço criado." />);

    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    rerender(<PageFeedback error="Revise os campos." />);
    expect(screen.getByRole("alert")).toHaveAttribute("aria-live", "assertive");
  });
});
