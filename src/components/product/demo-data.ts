export const DEMO_SPACE_ID = "demo";

export const activeSpaces = [
  {
    id: DEMO_SPACE_ID,
    name: "Viagem para o Japão",
    icon: "✦",
    status: "Ativo",
    received: "R$ 26.480,00",
    goal: "R$ 48.000,00",
    balance: "R$ 22.830,00",
    progress: 55,
    participants: 4,
    targetDate: "21 jul. 2026",
    alert: "Prazo em 6 dias",
  },
  {
    id: "estudio-criativo",
    name: "Estúdio criativo compartilhado",
    icon: "◉",
    status: "Planejamento",
    received: "R$ 5.200,00",
    goal: "R$ 32.000,00",
    balance: "R$ 5.200,00",
    progress: 16,
    participants: 3,
    targetDate: "30 mar. 2028",
    alert: null,
  },
] as const;

export const archivedSpaces = [
  {
    id: "formatura-2026",
    name: "Formatura da turma",
    icon: "✓",
    status: "Finalizado",
    received: "R$ 18.500,00",
    goal: "R$ 18.500,00",
    balance: "R$ 0,00",
    progress: 100,
    participants: 12,
    targetDate: "Concluído em 20 dez. 2026",
    alert: null,
  },
] as const;

export const dashboardMetrics = [
  { label: "Meta total", value: "R$ 48.000,00", detail: "Custo previsto do objetivo" },
  { label: "Total recebido", value: "R$ 26.480,00", detail: "55,2% da meta" },
  { label: "Total gasto", value: "R$ 3.650,00", detail: "Somente saídas confirmadas" },
  { label: "Saldo atual", value: "R$ 22.830,00", detail: "Recebido menos gasto" },
] as const;

export const budgetItems = [
  { name: "Passagens aéreas", planned: "R$ 19.000,00", realized: "R$ 3.650,00", progress: 19, status: "Em andamento" },
  { name: "Hospedagem", planned: "R$ 14.000,00", realized: "R$ 0,00", progress: 0, status: "Planejado" },
  { name: "Alimentação", planned: "R$ 8.000,00", realized: "R$ 0,00", progress: 0, status: "Planejado" },
  { name: "Transporte local", planned: "R$ 5.800,00", realized: "R$ 0,00", progress: 0, status: "Planejado" },
] as const;

export const transactions = [
  { description: "Contribuição de Marina", type: "Entrada", status: "Confirmado", value: "+ R$ 1.500,00", date: "12 jul. 2026", owner: "Marina Lima" },
  { description: "Reserva das passagens", type: "Saída", status: "Pendente", value: "− R$ 3.650,00", date: "08 jul. 2026", owner: "Rafael Nunes" },
  { description: "Contribuição externa — Família Costa", type: "Entrada", status: "Previsto", value: "+ R$ 2.000,00", date: "20 jul. 2026", owner: "Rafael Nunes" },
  { description: "Primeira parcela da hospedagem", type: "Saída", status: "Cancelado", value: "− R$ 2.800,00", date: "01 jul. 2026", owner: "Ana Souza" },
] as const;

export const participants = [
  { name: "Rafael Nunes", initials: "RN", role: "Responsável", expected: "R$ 14.000,00", confirmed: "R$ 9.200,00", difference: "R$ 4.800,00" },
  { name: "Marina Lima", initials: "ML", role: "Colaborador", expected: "R$ 12.000,00", confirmed: "R$ 7.500,00", difference: "R$ 4.500,00" },
  { name: "Ana Souza", initials: "AS", role: "Colaborador", expected: "R$ 12.000,00", confirmed: "R$ 6.780,00", difference: "R$ 5.220,00" },
  { name: "Caio Melo", initials: "CM", role: "Visualizador", expected: "Não definida", confirmed: "R$ 3.000,00", difference: "—" },
] as const;

export const historyEvents = [
  { title: "Movimentação marcada como pendente", actor: "Rafael Nunes", date: "12 jul. 2026 · 14:32", detail: "Reserva das passagens · R$ 3.650,00" },
  { title: "Contribuição confirmada", actor: "Rafael Nunes", date: "12 jul. 2026 · 10:08", detail: "Marina Lima · R$ 1.500,00" },
  { title: "Item de orçamento atualizado", actor: "Marina Lima", date: "10 jul. 2026 · 18:45", detail: "Passagens aéreas · planejado ajustado para R$ 19.000,00" },
  { title: "Participante entrou no Espaço", actor: "Sistema Fluxivo", date: "08 jul. 2026 · 09:20", detail: "Caio Melo aceitou o convite como Visualizador" },
] as const;

export const notifications = [
  { title: "Convite expira em breve", description: "O convite para julia@example.com expira em menos de 48 horas.", date: "Hoje, 09:30", unread: true },
  { title: "Movimentação pendente há 7 dias", description: "A reserva das passagens ainda precisa de validação de um Responsável.", date: "Ontem, 14:12", unread: true },
  { title: "Nova contribuição confirmada", description: "A contribuição fictícia de Marina, no valor de R$ 1.500,00, foi confirmada.", date: "12 jul. 2026", unread: false },
] as const;
