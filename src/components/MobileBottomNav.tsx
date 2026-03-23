"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ClipboardList, Users, MessageSquare } from "lucide-react";

export default function MobileBottomNav({ role }: { role: string }) {
  const pathname = usePathname();

  const NAV_ITEMS = [
    { label: "Home", href: "/dashboard", icon: <Home size={22} /> },
    { label: "Tracker", href: "/tracker", icon: <ClipboardList size={22} /> },
    ...(role === "ADMIN" || role === "HOD" ? [{ label: "Team", href: "/team", icon: <Users size={22} /> }] : []),
    { label: "Messages", href: "/chat", icon: <MessageSquare size={22} /> },
  ];

  return (
    <nav className="mobile-bottom-nav">
      {NAV_ITEMS.map((item) => {
        const isActive = pathname.startsWith(item.href);
        return (
          <Link 
            key={item.href} 
            href={item.href}
            className={`nav-tab ${isActive ? "active" : ""}`}
          >
            <div className={`icon-container ${isActive ? "active-icon" : ""}`}>
              {item.icon}
            </div>
            <span className="tab-label">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
