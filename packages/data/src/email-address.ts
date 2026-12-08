/**
 * E-POSTA ADRESININ BICIMI (tek kural; ek not 9.2)
 *
 * Site formlari, panel, sunucu, uyelik ve betikler ayni kurali kullanir:
 * bosluksuz, tek @, @'den sonra en az bir nokta. Adresin gercekten var olup
 * olmadigina bakilmaz. Uzunluk siniri her alanin kendi kuralindadir.
 */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isValidEmail = (value: string) => EMAIL_PATTERN.test(value);
