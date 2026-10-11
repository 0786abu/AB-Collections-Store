export const toMinor = (amount: number) => Math.round(amount * 100);
export const fromMinor = (amount: number) => amount / 100;
export const money = (amount: number) =>
  `Rs. ${new Intl.NumberFormat('en-PK', {
    minimumFractionDigits: toMinor(amount) % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)}`;
export const salePercent = (price: number, original?: number) =>
  original && original > price ? Math.round((1 - price / original) * 100) : 0;
