export const AVYLINK_DEPOSIT_FEE_RATE = 0.02; // +2% pour dépôt portefeuille & paiements articles visiteurs
export const AVYLINK_WITHDRAWAL_FEE_RATE = 0.10; // +10% pour les retraits utilisateurs

export interface DepositBreakdown {
  baseAmount: number;
  feeRate: number;
  feeAmount: number;
  totalToPay: number;
  netCredited: number;
}

export interface WithdrawalBreakdown {
  grossAmount: number;
  feeRate: number;
  feeAmount: number;
  netPayout: number;
}

export function computeDepositBreakdown(baseAmount: number): DepositBreakdown {
  const safeBase = Math.max(0, Math.round(Number(baseAmount) || 0));
  const feeAmount = Math.round(safeBase * AVYLINK_DEPOSIT_FEE_RATE);
  return {
    baseAmount: safeBase,
    feeRate: AVYLINK_DEPOSIT_FEE_RATE,
    feeAmount,
    totalToPay: safeBase + feeAmount,
    netCredited: safeBase,
  };
}

export function computeWithdrawalBreakdown(
  grossAmount: number,
): WithdrawalBreakdown {
  const safeGross = Math.max(0, Math.round(Number(grossAmount) || 0));
  const feeAmount = Math.round(safeGross * AVYLINK_WITHDRAWAL_FEE_RATE);
  return {
    grossAmount: safeGross,
    feeRate: AVYLINK_WITHDRAWAL_FEE_RATE,
    feeAmount,
    netPayout: Math.max(0, safeGross - feeAmount),
  };
}
