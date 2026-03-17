import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Navbar from "@/components/Navbar";
import FeedTabs from "@/components/FeedTabs";
import { Role } from "@/lib/types";

export default function FeedLayout({ children }: { children: React.ReactNode }) {
  const h = headers();
  const role = h.get("x-user-role") as Role | null;
  const displayName = h.get("x-user-display-name") ?? "User";
  if (!role) redirect("/login");
  return (
    <div className="min-h-screen">
      <Navbar displayName={displayName} role={role} />
      <div className="max-w-5xl mx-auto px-4 py-6">
        <FeedTabs />
        {children}
      </div>
    </div>
  );
}
