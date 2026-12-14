import type { CustomerCoupon } from '../types';

export function selectUnissuedTemplate<T extends { id: number }>(
  templates: T[], eligible: (template: T) => boolean, coupons: CustomerCoupon[],
): { template: T | undefined; existingCoupon: CustomerCoupon | undefined } {
  const matches = templates.filter(eligible);
  const template = matches.find((item) => !coupons.some((coupon) => coupon.templateId === item.id)) || matches[0];
  return { template, existingCoupon: coupons.find((coupon) => coupon.templateId === template?.id) };
}
