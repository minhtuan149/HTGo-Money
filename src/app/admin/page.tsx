import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getAdminStats, getAdminUsers } from "@/app/actions";
import AdminDashboardPage from "@/components/pages/admin/AdminDashboardPage";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getSessionUser();

  if (!user || user.role !== "admin") {
    redirect("/");
  }

  const [stats, users] = await Promise.all([
    getAdminStats(),
    getAdminUsers(),
  ]);

  return <AdminDashboardPage initialStats={stats} initialUsers={users} user={user} />;
}
