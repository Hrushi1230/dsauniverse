import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Bell,
  CreditCard,
  ShieldCheck,
  SlidersHorizontal,
  User,
  type LucideIcon,
} from "lucide-react";

export type SettingsNavKey =
  | "Profile"
  | "Security"
  | "Preferences"
  | "Notifications"
  | "Billing"
  | "Danger zone";

const ITEMS: { label: SettingsNavKey; icon: LucideIcon; to: string; muted?: boolean }[] = [
  { label: "Profile", icon: User, to: "/settings" },
  { label: "Security", icon: ShieldCheck, to: "/settings" },
  { label: "Preferences", icon: SlidersHorizontal, to: "/settings" },
  { label: "Notifications", icon: Bell, to: "/notifications" },
  { label: "Billing", icon: CreditCard, to: "/settings/billing" },
  { label: "Danger zone", icon: AlertTriangle, to: "/settings", muted: true },
];

export function SettingsNav({ active }: { active: SettingsNavKey }) {
  return (
    <nav className="w-[220px] shrink-0 space-y-1 self-start rounded-2xl border border-hairline bg-white p-3">
      {ITEMS.map(({ label, icon: Icon, to, muted }) => {
        const isActive = label === active;
        return (
          <Link
            key={label}
            to={to}
            className={[
              "relative flex items-center gap-3 rounded-xl px-3 py-2.5 font-mono text-[13.5px] transition-colors",
              isActive
                ? "bg-primary-tint text-primary"
                : muted
                  ? "text-muted-foreground/70 hover:bg-secondary"
                  : "text-foreground hover:bg-secondary",
            ].join(" ")}
          >
            {isActive && (
              <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-primary" />
            )}
            <Icon
              className={`h-[18px] w-[18px] shrink-0 ${isActive ? "text-primary" : "text-muted-foreground"}`}
              strokeWidth={1.7}
            />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
