import MainLayout from "@/components/layout/MainLayout";
import { getUser, getTransactions, getBudgets, getDebts } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function MainPagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, transactions, budgets, debts] = await Promise.all([
    getUser(),
    getTransactions(),
    getBudgets(),
    getDebts(),
  ]);

  return (
    <MainLayout
      initialUser={user}
      initialTransactions={transactions}
      initialBudgets={budgets}
      initialDebts={debts}
    >
      {children}
    </MainLayout>
  );
}
