import MainLayout from "@/components/layout/MainLayout";
import { getUser, getTransactions, getBudgets, getDebts, getPartners } from "@/app/actions";
import { isAuthenticated } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function MainPagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await isAuthenticated())) {
    redirect("/dang-nhap");
  }

  const [user, transactions, budgets, debts, partners] = await Promise.all([
    getUser(),
    getTransactions(),
    getBudgets(),
    getDebts(),
    getPartners(),
  ]);

  return (
    <MainLayout
      initialUser={user}
      initialTransactions={transactions}
      initialBudgets={budgets}
      initialDebts={debts}
      initialPartners={partners}
    >
      {children}
    </MainLayout>
  );
}
