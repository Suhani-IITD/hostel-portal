import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Navbar from "@/components/Navbar";
import AdminNav from "@/components/AdminNav";
import { Role } from "@/lib/types";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const h = headers();
  const role = h.get("x-user-role") as Role | null;
  const displayName = h.get("x-user-display-name") ?? "Admin";
  if (!role || role === "resident") redirect("/feed/mess");
  return (
    <div className="min-h-screen">
      <Navbar displayName={displayName} role={role} />
      <div className="max-w-5xl mx-auto px-4 py-6 flex gap-6">
        <aside className="w-48 shrink-0 hidden md:block">
          <AdminNav role={role} />
        </aside>
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
