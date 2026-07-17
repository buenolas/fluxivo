import { cache } from "react";

import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export type SpaceRow = Database["public"]["Tables"]["spaces"]["Row"];
export type MemberRow = Database["public"]["Tables"]["space_members"]["Row"];
export type InvitationRow = Database["public"]["Tables"]["invitations"]["Row"];

export const getSpaceAccess = cache(async (spaceId: string) => {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(spaceId)) {
    return null;
  }

  const supabase = await createClient();
  const [{ data: space, error: spaceError }, { data: memberships, error: memberError }] =
    await Promise.all([
      supabase.from("spaces").select("*").eq("id", spaceId).maybeSingle(),
      supabase
        .from("space_members")
        .select("*")
        .eq("space_id", spaceId)
        .is("removed_at", null),
    ]);

  if (spaceError || memberError) {
    throw spaceError ?? memberError;
  }

  if (!space) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const currentMembership = memberships?.find((member) => member.user_id === user?.id) ?? null;

  if (!currentMembership) return null;

  return { space, memberships: memberships ?? [], currentMembership };
});

export async function listSpaceNavigation() {
  const supabase = await createClient();
  const { data: spaces, error } = await supabase
    .from("spaces")
    .select("id,name,status")
    .order("updated_at", { ascending: false });

  if (error) throw error;
  return spaces ?? [];
}

export async function listSpacesOverview() {
  const supabase = await createClient();
  const [{ data: spaces, error: spacesError }, { data: members, error: membersError }, invitations] =
    await Promise.all([
      supabase.from("spaces").select("*").order("updated_at", { ascending: false }),
      supabase.from("space_members").select("space_id").is("removed_at", null),
      supabase.rpc("list_my_pending_invitations"),
    ]);

  if (spacesError || membersError || invitations.error) {
    throw spacesError ?? membersError ?? invitations.error;
  }

  const memberCounts = new Map<string, number>();
  for (const member of members ?? []) {
    memberCounts.set(member.space_id, (memberCounts.get(member.space_id) ?? 0) + 1);
  }

  return {
    spaces: (spaces ?? []).map((space) => ({
      ...space,
      participantCount: memberCounts.get(space.id) ?? 0,
    })),
    invitations: invitations.data ?? [],
  };
}

export async function listSpaceInvitations(spaceId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("invitations")
    .select("id,email,role,expires_at,accepted_at,revoked_at,last_sent_at,created_at")
    .eq("space_id", spaceId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function hasExpiringInvitation(spaceId: string) {
  const supabase = await createClient();
  const threshold = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
  const { count, error } = await supabase
    .from("invitations")
    .select("id", { count: "exact", head: true })
    .eq("space_id", spaceId)
    .is("accepted_at", null)
    .is("revoked_at", null)
    .lte("expires_at", threshold)
    .gt("expires_at", new Date().toISOString());
  if (error) throw error;
  return (count ?? 0) > 0;
}

export async function listSpaceAudit(spaceId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("audit_events")
    .select("id,action,actor_id,entity_type,entity_id,before_data,after_data,created_at")
    .eq("space_id", spaceId)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw error;
  return data ?? [];
}

export async function getFinancialWorkspace(spaceId: string) {
  const supabase = await createClient();
  const [budget, transactions, attachments] = await Promise.all([
    supabase.from("budget_items").select("*").eq("space_id", spaceId).order("sort_order").order("created_at"),
    supabase.from("transactions").select("*").eq("space_id", spaceId).order("created_at", { ascending: false }),
    supabase.from("attachments").select("*").eq("space_id", spaceId).is("removed_at", null).order("created_at", { ascending: false }),
  ]);

  if (budget.error || transactions.error || attachments.error) {
    throw budget.error ?? transactions.error ?? attachments.error;
  }

  return {
    budgetItems: budget.data ?? [],
    transactions: transactions.data ?? [],
    attachments: attachments.data ?? [],
  };
}
