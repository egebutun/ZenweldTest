import type { UserRole } from "@zenweld/data";

export const ROLE_LABELS: Record<UserRole, string> = {
  individual: "Bireysel",
  business: "Kurumsal",
  admin: "Yönetici",
};

/**
 * Panelde rol degisikliginin onay sorusu (kod incelemesi 7.8): rol tek
 * tikla degismesin. Yonetici yapilirken panel yetkisi ayrica uyarilir.
 */
export function roleChangeQuestion(email: string, from: UserRole, to: UserRole): string {
  const question = `${email}: rolü "${ROLE_LABELS[from]}" yerine "${ROLE_LABELS[to]}" olsun mu?`;
  return to === "admin"
    ? `${question}\n\nDİKKAT: Yönetici, yönetim panelinin tamamına (siparişler, üyeler, ayarlar) erişir ve değişiklik yapar. Yalnızca Zenweld çalışanına verin.`
    : question;
}
