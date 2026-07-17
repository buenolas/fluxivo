import type { Database } from "@/types/database";

export type MemberRole = Database["public"]["Enums"]["member_role"];
export type SpaceStatus = Database["public"]["Enums"]["space_status"];

export const memberRoleLabels: Record<MemberRole, string> = {
  owner: "Responsável",
  collaborator: "Colaborador",
  viewer: "Visualizador",
};

export const spaceStatusLabels: Record<SpaceStatus, string> = {
  planning: "Planejamento",
  active: "Em andamento",
  achieved: "Objetivo alcançado",
  finalized: "Finalizado",
  archived: "Arquivado",
};

export const writableSpaceStatuses: SpaceStatus[] = ["planning", "active", "achieved"];

export function isSpaceReadOnly(status: SpaceStatus) {
  return status === "finalized" || status === "archived";
}

export function nextStatusOptions(status: SpaceStatus): SpaceStatus[] {
  switch (status) {
    case "planning":
      return ["active", "archived"];
    case "active":
    case "achieved":
      return ["finalized", "archived"];
    case "finalized":
    case "archived":
      return ["active"];
  }
}

