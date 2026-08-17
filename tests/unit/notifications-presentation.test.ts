import { describe, expect, it } from "vitest";

import { hasUnreadNotifications, notificationAriaLabel } from "@/features/notifications/presentation";

describe("apresentação das notificações", () => {
  it("exibe indicador e quantidade quando há notificações não lidas", () => {
    expect(hasUnreadNotifications(2)).toBe(true);
    expect(notificationAriaLabel(2)).toBe("Ver notificações (2 não lidas)");
    expect(notificationAriaLabel(1)).toBe("Ver notificações (1 não lida)");
  });

  it("não exibe indicador quando não há contagem ou não há pendências", () => {
    expect(hasUnreadNotifications(0)).toBe(false);
    expect(hasUnreadNotifications(null)).toBe(false);
    expect(notificationAriaLabel(0)).toBe("Ver notificações");
    expect(notificationAriaLabel(null)).toBe("Ver notificações");
  });
});
