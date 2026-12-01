import { Suspense } from "react";
import { notFound } from "next/navigation";
import { usesDatabase } from "@/lib/server/db";
import { SerialsClient } from "./SerialsClient";

/**
 * Teknik Servis › Seri Numaraları (KARARLAR K-132). SAP'tan okunan seri
 * numaralari sistemin arka plan verisidir: veritabani modunda (canli) bu
 * ekran yoktur; demo modunda ornek kayitlar salt okunur listelenir.
 */
export default function AdminSerialsPage() {
  if (usesDatabase()) notFound();
  return (
    <Suspense>
      <SerialsClient />
    </Suspense>
  );
}
