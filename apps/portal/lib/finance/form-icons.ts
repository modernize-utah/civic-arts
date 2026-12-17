import { createElement } from "react";
import { ArrowLeftRight, Banknote, CreditCard, FileCheck, FileText, HandCoins, Receipt, TrendingUp, type LucideIcon, type LucideProps } from "lucide-react";

// Step 15 (B.1): the icons administrators pick for each finance form. The keys match app.finance_form_icons() in
// the database, which refuses any other key.
export const FINANCE_ICONS: { key: string; name: string; Icon: LucideIcon }[] = [
  { key: "credit-card", name: "Card", Icon: CreditCard },
  { key: "file-check", name: "Check request", Icon: FileCheck },
  { key: "arrow-left-right", name: "Reimbursement", Icon: ArrowLeftRight },
  { key: "banknote", name: "Cash or expense", Icon: Banknote },
  { key: "trending-up", name: "Income", Icon: TrendingUp },
  { key: "receipt", name: "Receipt", Icon: Receipt },
  { key: "file-text", name: "Invoice", Icon: FileText },
  { key: "hand-coins", name: "Payment", Icon: HandCoins },
];

export const financeIcon = (key: string): LucideIcon => FINANCE_ICONS.find((i) => i.key === key)?.Icon ?? Receipt;
export const isFinanceIcon = (key: string) => FINANCE_ICONS.some((i) => i.key === key);

export function FinanceIcon({ name, ...props }: { name: string } & LucideProps) {
  return createElement(financeIcon(name), props);
}
