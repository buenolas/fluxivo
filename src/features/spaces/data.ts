import { cache } from "react";

import { getVerifiedClaims } from "@/lib/auth/session";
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

  const claims = await getVerifiedClaims();
  const currentMembership = memberships?.find((member) => member.user_id === claims?.sub) ?? null;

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

export async function listMemberAvatarUrls(userIds: string[]) {
  if (!userIds.length) return new Map<string, string>();

  const supabase = await createClient();
  const { data: profiles, error } = await supabase
    .from("shared_profiles")
    .select("id,avatar_path")
    .in("id", userIds);

  if (error) throw error;

  const signedAvatars = await Promise.all(
    (profiles ?? []).map(async (profile) => {
      if (!profile.id || !profile.avatar_path) return null;
      const { data } = await supabase.storage
        .from("avatars")
        .createSignedUrl(profile.avatar_path, 300);
      return data?.signedUrl ? ([profile.id, data.signedUrl] as const) : null;
    }),
  );

  return new Map(signedAvatars.filter((entry): entry is readonly [string, string] => entry !== null));
}

export async function listSpacesOverview() {
  const supabase = await createClient();
  const [{ data: spaces, error: spacesError }, { data: members, error: membersError }, { data: transactions, error: transactionsError }, invitations] =
    await Promise.all([
      supabase.from("spaces").select("*").order("updated_at", { ascending: false }),
      supabase.from("space_members").select("space_id").is("removed_at", null),
      supabase.from("transactions").select("space_id,type,status,amount_cents"),
      supabase.rpc("list_my_pending_invitations"),
    ]);

  if (spacesError || membersError) {
    throw spacesError ?? membersError;
  }

  if (transactionsError) console.error("Fluxivo overview financial summary unavailable", transactionsError);
  if (invitations.error) console.error("Fluxivo pending invitations unavailable", invitations.error);

  const memberCounts = new Map<string, number>();
  for (const member of members ?? []) {
    memberCounts.set(member.space_id, (memberCounts.get(member.space_id) ?? 0) + 1);
  }

  const financials = new Map<string, { totalReceived: number; totalSpent: number }>();
  for (const transaction of transactions ?? []) {
    if (transaction.status !== "confirmed") continue;
    const current = financials.get(transaction.space_id) ?? { totalReceived: 0, totalSpent: 0 };
    if (transaction.type === "income") current.totalReceived += transaction.amount_cents;
    if (transaction.type === "expense") current.totalSpent += transaction.amount_cents;
    financials.set(transaction.space_id, current);
  }

  return {
    financialsAvailable: !transactionsError,
    invitationsAvailable: !invitations.error,
    spaces: (spaces ?? []).map((space) => ({
      ...space,
      participantCount: memberCounts.get(space.id) ?? 0,
      totalReceived: financials.get(space.id)?.totalReceived ?? 0,
      totalSpent: financials.get(space.id)?.totalSpent ?? 0,
    })),
    invitations: invitations.error ? [] : invitations.data ?? [],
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

export async function getFinancialWorkspace(spaceId: string, options: { includeAttachments?: boolean } = {}) {
  const supabase = await createClient();
  const includeAttachments = options.includeAttachments ?? true;
  const [budget, transactions, attachments] = await Promise.all([
    supabase.from("budget_items").select("*").eq("space_id", spaceId).order("sort_order").order("created_at"),
    supabase.from("transactions").select("*").eq("space_id", spaceId).order("created_at", { ascending: false }),
    includeAttachments
      ? supabase.from("attachments").select("*").eq("space_id", spaceId).is("removed_at", null).order("created_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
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
