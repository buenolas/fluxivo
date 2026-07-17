import { describe, expect, it } from "vitest";

import { isSpaceReadOnly, nextStatusOptions } from "@/features/spaces/domain";
import { domainErrorMessage } from "@/features/spaces/errors";
import { formatMoney, parseMoneyToCents } from "@/lib/money";

describe("contratos de domínio dos Espaços", () => {
  it.each([
    ["35.000,00", 3_500_000],
    ["R$ 1.234,56", 123_456],
    ["10", 1_000],
    ["10,5", 1_050],
  ])("converte %s para centavos inteiros", (value, cents) => {
    expect(parseMoneyToCents(value)).toBe(cents);
  });

  it.each(["", "0", "-10", "1,234", "abc", "10.00,00"])(
    "rejeita valor monetário inválido %s",
    (value) => expect(parseMoneyToCents(value)).toBeNull(),
  );

  it("formata centavos somente na apresentação", () => {
    expect(formatMoney(123_456, "BRL")).toContain("1.234,56");
  });

  it("mantém finalizados e arquivados somente leitura", () => {
    expect(isSpaceReadOnly("finalized")).toBe(true);
    expect(isSpaceReadOnly("archived")).toBe(true);
    expect(isSpaceReadOnly("active")).toBe(false);
  });

  it("expõe apenas transições manuais permitidas", () => {
    expect(nextStatusOptions("planning")).toEqual(["active", "archived"]);
    expect(nextStatusOptions("finalized")).toEqual(["active"]);
  });

  it("traduz códigos estáveis sem vazar detalhes SQL", () => {
    expect(domainErrorMessage({ message: "P0001 LAST_OWNER" }, "fallback")).toContain("último Responsável");
    expect(domainErrorMessage(new Error("detalhe interno"), "Mensagem segura")).toBe("Mensagem segura");
  });
});

