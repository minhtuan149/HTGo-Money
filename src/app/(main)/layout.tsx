import MainLayout from "@/components/layout/MainLayout";
import { getUser, getTransactions, getBudgets, getDebts } from "@/app/actions";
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
