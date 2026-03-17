"use client";
import { useState } from "react";
import { ComplaintPublic, Role } from "@/lib/types";
import AdminComplaintCard from "./AdminComplaintCard";

export default function AdminComplaintList({
  complaints: initial,
  userRole,
  userId,
}: {
  complaints: ComplaintPublic[];
  userRole: Role;
  userId: string;
}) {
  const [complaints, setComplaints] = useState(initial);

  function handleDelete(id: string) {
    setComplaints((c) => c.filter((x) => x.id !== id));
  }

  return (
    <div className="space-y-3">
      {complaints.map((c) => (
        <AdminComplaintCard
          key={c.id}
          complaint={c}
          userRole={userRole}
          userId={userId}
          onDelete={handleDelete}
        />
      ))}
    </div>
  );
}
