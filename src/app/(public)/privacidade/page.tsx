import type { Metadata } from "next";

import { LegalPage, type LegalSection } from "@/components/marketing/legal-page";

export const metadata: Metadata = {
  title: "Privacidade",
  description: "Resumo preliminar das práticas de privacidade planejadas para o Fluxivo.",
  robots: { index: false, follow: false },
};

const sections: readonly LegalSection[] = [
  {
    title: "Dados previstos no MVP",
    paragraphs: [
      "O Fluxivo precisará de dados de conta, perfil e participação para identificar usuários e aplicar permissões dentro de cada Espaço.",
    ],
    items: [
      "e-mail, nome e avatar da conta;",
      "associações, papéis e convites de cada Espaço;",
      "metas, orçamentos, movimentações, comprovantes e histórico criados pelo grupo;",
      "preferências de notificação e registros técnicos necessários para segurança.",
    ],
  },
  {
    title: "Finalidades e acesso",
    paragraphs: [
      "Os dados serão usados para autenticar a conta, organizar objetivos compartilhados, aplicar permissões, entregar notificações e preservar um histórico auditável.",
      "O acesso aos dados de um Espaço dependerá de autenticação e associação ativa. Perfis relacionados exporão somente identificador, nome e avatar. Comprovantes, avatares e imagens de Espaço ficarão em áreas privadas separadas.",
    ],
  },
  {
    title: "Retenção e exclusão",
    paragraphs: [
      "A solicitação de exclusão revogará sessões e reduzirá a identidade associada à conta sem apagar silenciosamente o histórico financeiro necessário para os demais participantes.",
      "O planejamento atual prevê comprovantes por 24 meses após o encerramento e vínculos pessoais do histórico por 5 anos antes de anonimização irreversível. Esses prazos dependem de revisão jurídica obrigatória antes do lançamento.",
    ],
  },
  {
    title: "Segurança e escolhas",
    paragraphs: [
      "O produto será construído com políticas de acesso no banco, armazenamento privado, permissões mínimas e testes específicos contra vazamento entre Espaços.",
      "A exportação de dados será gerada sob demanda em formato estruturado. Um canal de contato para direitos de privacidade será publicado antes do lançamento.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      description="Como o Fluxivo pretende tratar dados de conta, participação e objetivos compartilhados no MVP."
      eyebrow="Privacidade"
      sections={sections}
      title="Privacidade com isolamento por Espaço."
    />
  );
}
