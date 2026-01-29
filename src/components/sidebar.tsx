"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Users,
  UserPlus,
  GitBranch,
  AlertTriangle,
  Receipt,
  LayoutDashboard,
  LogOut,
} from "lucide-react";
import { signOut } from "next-auth/react";
import { Button } from "./ui/button";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Drivers", href: "/drivers", icon: Users },
  { name: "Leads", href: "/leads", icon: UserPlus },
  { name: "Pipeline", href: "/pipeline", icon: GitBranch },
  { name: "Shortages", href: "/shortages", icon: AlertTriangle },
  { name: "Debit Logs", href: "/debit-logs", icon: Receipt },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <div className="flex h-full w-64 flex-col bg-cityflo-navy">
      <div className="flex h-16 items-center justify-center border-b border-cityflo-navy-light">
        <h1 className="text-xl font-bold text-white tracking-wide">Cityflo</h1>
      </div>
      <nav className="flex-1 space-y-1 px-2 py-4">
        {navigation.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "group flex items-center rounded-md px-2 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-cityflo-gold text-cityflo-navy"
                  : "text-cityflo-blue-light hover:bg-cityflo-navy-light hover:text-white"
              )}
            >
              <item.icon
                className={cn(
                  "mr-3 h-5 w-5 flex-shrink-0",
                  isActive
                    ? "text-cityflo-navy"
                    : "text-cityflo-blue group-hover:text-white"
                )}
              />
              {item.name}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-cityflo-navy-light p-4">
        <Button
          variant="ghost"
          className="w-full justify-start text-cityflo-blue-light hover:bg-cityflo-navy-light hover:text-white"
          onClick={() => signOut()}
        >
          <LogOut className="mr-3 h-5 w-5" />
          Sign out
        </Button>
      </div>
    </div>
  );
}
