"use client";

import React, { createContext, useContext, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { User, Transaction, Budget, Debt, Partner } from "@/types";

interface TabContextType {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: User;
  setUser: React.Dispatch<React.SetStateAction<User>>;
  transactions: Transaction[];
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  budgets: Budget[];
  setBudgets: React.Dispatch<React.SetStateAction<Budget[]>>;
  debts: Debt[];
  setDebts: React.Dispatch<React.SetStateAction<Debt[]>>;
  partners: Partner[];
  setPartners: React.Dispatch<React.SetStateAction<Partner[]>>;
}

const TabContext = createContext<TabContextType | undefined>(undefined);

function getTabFromPath(path: string) {
  if (path === "/giao-dich") return "transactions";
  if (path === "/ngan-sach") return "budget";
  if (path === "/ho-so-no") return "debts";
  if (path === "/hop-dong-no") return "debt-contracts";
  if (path === "/doi-tac") return "partners";
  if (path === "/bao-cao") return "reports";
  if (path === "/cai-dat") return "settings";
  return "dashboard";
}

function getPathFromTab(tab: string) {
  if (tab === "transactions") return "/giao-dich";
  if (tab === "budget") return "/ngan-sach";
  if (tab === "debts") return "/ho-so-no";
  if (tab === "debt-contracts") return "/hop-dong-no";
  if (tab === "partners") return "/doi-tac";
  if (tab === "reports") return "/bao-cao";
  if (tab === "settings") return "/cai-dat";
  return "/";
}

export function TabProvider({
  children,
  initialUser,
  initialTransactions,
  initialBudgets,
  initialDebts,
  initialPartners = [],
}: {
  children: React.ReactNode;
  initialUser: User;
  initialTransactions: Transaction[];
  initialBudgets: Budget[];
  initialDebts: Debt[];
  initialPartners?: Partner[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const activeTab = getTabFromPath(pathname);
  const [user, setUser] = useState<User>(initialUser);
  const [transactions, setTransactions] = useState<Transaction[]>(initialTransactions);
  const [budgets, setBudgets] = useState<Budget[]>(initialBudgets);
  const [debts, setDebts] = useState<Debt[]>(initialDebts);
  const [partners, setPartners] = useState<Partner[]>(initialPartners);

  const changeTab = (tab: string) => {
    const path = getPathFromTab(tab);

    if (pathname !== path) {
      router.push(path);
    }
  };

  return (
    <TabContext.Provider
      value={{
        activeTab,
        setActiveTab: changeTab,
        user,
        setUser,
        transactions,
        setTransactions,
        budgets,
        setBudgets,
        debts,
        setDebts,
        partners,
        setPartners,
      }}
    >
      {children}
    </TabContext.Provider>
  );
}

export function useTab() {
  const context = useContext(TabContext);
  if (!context) {
    throw new Error("useTab must be used within a TabProvider");
  }
  return context;
}
