"use client";
import { useState } from "react";
import { ComplaintPublic, Role } from "@/lib/types";
import ComplaintCard from "./ComplaintCard";

interface Props {
  complaints: ComplaintPublic[];
  role: Role;
  userId: string;
  showVertical?: boolean;
}

export default function FeedList({ complaints: initial, role, userId, showVertical = false }: Props) {
  const [complaints, setComplaints] = useState(initial);

  function handleDelete(id: string) {
    setComplaints((c) => c.filter((x) => x.id !== id));
  }

  return (
    <div className="space-y-3">
      {complaints.map((c) => (
        <ComplaintCard
          key={c.id}
          complaint={c}
          userRole={role}
          userId={userId}
          showVertical={showVertical}
          onDelete={handleDelete}
        />
      ))}
    </div>
  );
}
