import { describe, expect, it, vi } from "vitest";
import { pgErrorCode, pgErrorMessage, retryOnDeadlock } from "../../packages/db/src/panel";

/* Kilitlenmede bir kez yeniden deneme (kod incelemesi 3.10) */

const pgError = (code: string) => Object.assign(new Error(`pg ${code}`), { code });
/** drizzle veritabani hatasini sarar: kod "cause"tadir. */
const wrapped = (code: string) => Object.assign(new Error("Failed query"), { cause: pgError(code) });

describe("kilitlenmede yeniden deneme", () => {
  it("kilitlenme (40P01) bir kez yeniden denenir; ikinci deneme sonucu döner", async () => {
    const run = vi.fn().mockRejectedValueOnce(wrapped("40P01")).mockResolvedValueOnce("tamam");
    await expect(retryOnDeadlock(run)).resolves.toBe("tamam");
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("başka hata yeniden denenmez; art arda iki kilitlenmede ikinci hata döner", async () => {
    const other = vi.fn().mockRejectedValue(pgError("23505"));
    await expect(retryOnDeadlock(other)).rejects.toThrow("pg 23505");
    expect(other).toHaveBeenCalledTimes(1);
    const twice = vi.fn().mockRejectedValue(pgError("40P01"));
    await expect(retryOnDeadlock(twice)).rejects.toThrow("pg 40P01");
    expect(twice).toHaveBeenCalledTimes(2);
  });

  it("hata kodu hatanın kendisinden ya da sardığı hatadan okunur; kod değilse yok sayılır", () => {
    expect([pgErrorCode(pgError("22021")), pgErrorCode(wrapped("40P01")), pgErrorCode(new Error("x")), pgErrorCode({ code: "ENOENT" })]).toEqual([
      "22021",
      "40P01",
      undefined,
      undefined,
    ]);
    // Sarilmis hatada veritabaninin kendi metni (sorgu ve degerler degil).
    expect([pgErrorMessage(wrapped("40P01")), pgErrorMessage(new Error("düz")), pgErrorMessage("metin")]).toEqual(["pg 40P01", "düz", "metin"]);
  });
});
