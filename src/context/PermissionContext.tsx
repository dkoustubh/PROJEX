"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useSession } from "next-auth/react";

interface PermissionContextType {
  perms: any;
  loading: boolean;
  can: (cat: string, key: string) => boolean;
  refreshPerms: () => void;
}

const PermissionContext = createContext<PermissionContextType>({
  perms: null,
  loading: true,
  can: () => true,
  refreshPerms: () => {},
});

export const PermissionProvider = ({ children }: { children: React.ReactNode }) => {
  const { data: session } = useSession();
  const [perms, setPerms] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchPerms = async () => {
    if (!session?.user?.id) {
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(`/api/admin/access-matrix?userId=${session.user.id}`);
      if (res.ok) {
        const data = await res.json();
        const myPerms = data.users.find((u: any) => u.id === session.user.id)?.permissions;
        if (myPerms) setPerms(myPerms);
      }
    } catch (e) {
      console.error("Failed to fetch permissions", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPerms();
  }, [session?.user?.id]);

  const can = (cat: string, key: string) => {
    if (session?.user?.role === "ADMIN") return true; 
    // HOD should have full control over tasks, tracker and navbar summary in their department by default
    if (session?.user?.role === "HOD" && (cat === 'tasks' || cat === 'tracker' || cat === 'navbar')) return true;
    
    if (!perms) return true; // Default to true if not yet loaded
    return perms[cat]?.[key] !== false;
  };

  return (
    <PermissionContext.Provider value={{ perms, loading, can, refreshPerms: fetchPerms }}>
      {children}
    </PermissionContext.Provider>
  );
};

export const usePerms = () => useContext(PermissionContext);
