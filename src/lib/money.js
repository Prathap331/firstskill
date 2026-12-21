export const rupees = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

/** Price = sessions × fee, less the package discount. The backend must apply the same rule. */
export function packagePrice(tier, fee) {
  const sessions = tier.childSessions + tier.parentSessions;
  const price = sessions * fee;
  const discount = Math.round((price * tier.discountPct) / 100);
  return { sessions, price, discount, total: price - discount };
}
