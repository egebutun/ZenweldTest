"use client";

import { useEffect, useState } from "react";

/**
 * Yazilan deger, ziyaretci kisa bir sure durunca doner (bos deger hemen).
 * Garanti kaydi ve servis talebinde seri numarasina bagli bolumler (fatura,
 * model) her tusta acilip kapanmasin diye kullanilir.
 */
export function useSettled(value: string, delay = 350): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    if (!value) {
      setSettled("");
      return;
    }
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return value ? settled : "";
}
