"use client";

import Link from "@/components/common/Link";
import { couponStatusOf, couponUsage, findCoupon, useDatabase, useNow } from "@zenweld/store";
import { Alert } from "@zenweld/ui";
import { AdminPageHeader } from "@/components/admin/AdminShell";
import { CouponForm } from "@/components/admin/CouponForm";
import { COUPON_STATUS } from "@/lib/coupon";

export function EditCouponClient({ id }: { id: string }) {
  const db = useDatabase();
  const now = useNow();
  const coupon = findCoupon(id, db);
  if (!coupon) return <Alert tone="danger">Kupon bulunamadı.</Alert>;

  return (
    <>
      <AdminPageHeader
        title={coupon.code}
        description={`${COUPON_STATUS[couponStatusOf(coupon, db, now)].label} · ${couponUsage(coupon.id, db)} kullanım`}
        action={
          <Link href="/yonetim/kuponlar" className="text-sm font-semibold text-zw-grey-600 hover:text-zw-ink">
            ← Tüm kuponlar
          </Link>
        }
      />
      <CouponForm coupon={coupon} />
    </>
  );
}
