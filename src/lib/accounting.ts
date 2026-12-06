export type PartnerType = "client" | "supplier";
export type EntryAction = "debit" | "payment" | "return";
export type OperationType = "sale" | "purchase" | "payment" | "return";

export const calculateLineAmount = (
  quantity: string | number,
  unitPrice: string | number,
) => {
  const parsedQuantity = Number(quantity);
  const parsedUnitPrice = Number(unitPrice);
  if (!Number.isFinite(parsedQuantity) || !Number.isFinite(parsedUnitPrice)) return 0;
  return Math.round(parsedQuantity * parsedUnitPrice * 100) / 100;
};

export const getLedgerAmounts = (
  action: EntryAction,
  amount: number,
  partnerType: PartnerType,
) => {
  const operationType: OperationType = action === "debit"
    ? partnerType === "supplier" ? "purchase" : "sale"
    : action;

  return {
    debit: action === "debit" ? amount : 0,
    credit: action === "debit" ? 0 : amount,
    operationType,
  };
};