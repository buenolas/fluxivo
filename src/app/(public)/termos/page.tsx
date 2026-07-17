import type { Metadata } from "next";

import { LegalPage, type LegalSection } from "@/components/marketing/legal-page";

export const metadata: Metadata = {
  title: "Termos de uso",
  description: "Resumo preliminar dos termos planejados para o Fluxivo.",
  robots: { index: false, follow: false },
};

const sections: readonly LegalSection[] = [
  {
    title: "Finalidade do Fluxivo",
    paragraphs: [
      "O Fluxivo organiza objetivos financeiros em grupo por meio de Espaços compartilhados. A plataforma registra meta, orçamento, contribuições, gastos, comprovantes e histórico.",
      "O Fluxivo não recebe, guarda, transfere ou paga dinheiro. Pix, transferências, recebimentos e pagamentos continuam sob responsabilidade dos participantes e acontecem fora da plataforma.",
    ],
  },
  {
    title: "Conta e participação",
    paragraphs: [
      "Cada pessoa será responsável por proteger sua conta e manter dados de acesso corretos. Convites serão pessoais, vinculados ao e-mail indicado e terão validade limitada.",
      "Os papéis de Responsável, Colaborador e Visualizador definirão o que cada integrante pode consultar ou alterar. O último Responsável de um Espaço não poderá sair, ser removido ou rebaixado.",
    ],
  },
  {
    title: "Registros e responsabilidade",
    paragraphs: [
      "Participantes deverão registrar informações verdadeiras e utilizar apenas arquivos que tenham autorização para compartilhar. Alterações financeiras relevantes serão preservadas em histórico auditável.",
    ],
    items: [
      "não usar o serviço para fraude, abuso ou atividade ilegal;",
      "não tentar acessar Espaços ou arquivos sem autorização;",
      "não inserir conteúdo malicioso ou que viole direitos de terceiros;",
      "revisar informações antes de confirmar lançamentos.",
    ],
  },
  {
    title: "Disponibilidade e revisão",
    paragraphs: [
      "Esta Fase 1 é uma demonstração navegável: formulários de conta, convites e ações financeiras estão inativos e não representam um serviço já disponível.",
      "Condições de suporte, disponibilidade e responsabilidade serão definidas na versão jurídica final antes do lançamento. Alterações materiais serão comunicadas de forma clara.",
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      description="As regras essenciais planejadas para usar o Fluxivo e colaborar com segurança em um objetivo comum."
      eyebrow="Termos de uso"
      sections={sections}
      title="Colaboração clara começa com responsabilidades claras."
    />
  );
}
