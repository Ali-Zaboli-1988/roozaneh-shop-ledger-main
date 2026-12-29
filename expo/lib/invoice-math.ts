export interface DraftLine {
  title: string;
  quantity: number;
  unitPrice: number;
}

/** An invoice's amounts in Tomans: the payable total is the items minus the discount plus the shipping fee. */
export function invoiceTotals(lines: DraftLine[], discount: number, shippingFee: number) {
  const subtotal = lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
  return {
    subtotal,
    total: subtotal - discount + shippingFee,
    // A discount can never be more than what the items cost.
    discountTooLarge: discount > subtotal,
  };
}
