import { notFound } from "next/navigation";

import { getSpaceAccess } from "@/features/spaces/data";

export type SpaceRouteProps = Readonly<{
  params: Promise<{ id: string }>;
}>;

export async function requireSpace(params: SpaceRouteProps["params"]) {
  const { id } = await params;
  const access = await getSpaceAccess(id);

  if (!access) notFound();
  return access;
}

