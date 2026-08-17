import type { Metadata } from "next";

import { ProductShell } from "@/components/product/product-shell";
import { countUnreadNotifications } from "@/features/notifications/data";
import { getAvatarUrl } from "@/features/profile/data";
import { listSpaceNavigation } from "@/features/spaces/data";
import { identityFromClaims, requireVerifiedClaims } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: {
    default: "Meus Espaços | Fluxivo",
    template: "%s | Fluxivo",
  },
  description: "Protótipo navegável da área de objetivos compartilhados do Fluxivo.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ProductLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const claims = await requireVerifiedClaims();
  const [avatarUrl, spaces, unreadNotificationCount] = await Promise.all([
    getAvatarUrl(claims.sub),
    listSpaceNavigation(),
    countUnreadNotifications(),
  ]);

  return <ProductShell avatarUrl={avatarUrl} identity={identityFromClaims(claims)} spaces={spaces} unreadNotificationCount={unreadNotificationCount}>{children}</ProductShell>;
}
