"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { User, Transaction, Budget, Debt } from "@/types";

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
}

const TabContext = createContext<TabContextType | undefined>(undefined);

export function TabProvider({
  children,
  initialUser,
  initialTransactions,
  initialBudgets,
  initialDebts,
}: {
  children: React.ReactNode;
  initialUser: User;
  initialTransactions: Transaction[];
  initialBudgets: Budget[];
  initialDebts: Debt[];
}) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [user, setUser] = useState<User>(initialUser);
  const [transactions, setTransactions] = useState<Transaction[]>(initialTransactions);
  const [budgets, setBudgets] = useState<Budget[]>(initialBudgets);
  const [debts, setDebts] = useState<Debt[]>(initialDebts);

  // Sync active tab with browser pathname on first mount and popstate events
  useEffect(() => {
    const handleLocationChange = () => {
      const path = window.location.pathname;
      if (path === "/giao-dich") {
        setActiveTab("transactions");
      } else if (path === "/ngan-sach") {
        setActiveTab("budget");
      } else if (path === "/ho-so-no") {
        setActiveTab("debts");
      } else if (path === "/hop-dong-no") {
        setActiveTab("debt-contracts");
      } else if (path === "/bao-cao") {
        setActiveTab("reports");
      } else if (path === "/cai-dat") {
        setActiveTab("settings");
      } else {
        setActiveTab("dashboard");
      }
    };

    handleLocationChange();
    window.addEventListener("popstate", handleLocationChange);
    return () => window.removeEventListener("popstate", handleLocationChange);
  }, []);

  const changeTab = (tab: string) => {
    setActiveTab(tab);
    
    // Update path mapping
    let path = "/";
    if (tab === "transactions") path = "/giao-dich";
    else if (tab === "budget") path = "/ngan-sach";
    else if (tab === "debts") path = "/ho-so-no";
    else if (tab === "debt-contracts") path = "/hop-dong-no";
    else if (tab === "reports") path = "/bao-cao";
    else if (tab === "settings") path = "/cai-dat";

    if (window.location.pathname !== path) {
      window.history.pushState(null, "", path);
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
