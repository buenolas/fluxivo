export function hasUnreadNotifications(unreadNotificationCount: number | null) {
  return unreadNotificationCount !== null && unreadNotificationCount > 0;
}

export function notificationAriaLabel(unreadNotificationCount: number | null) {
  if (!hasUnreadNotifications(unreadNotificationCount)) return "Ver notificações";

  const label = unreadNotificationCount === 1 ? "não lida" : "não lidas";
  return `Ver notificações (${unreadNotificationCount} ${label})`;
}
