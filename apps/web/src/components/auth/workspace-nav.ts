import type { LucideIcon } from "lucide-react";
import {
  AlertTriangleIcon,
  ArchiveIcon,
  BellIcon,
  BoxesIcon,
  Building2Icon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  FileCheck2Icon,
  FolderKanbanIcon,
  GaugeIcon,
  HandshakeIcon,
  HardHatIcon,
  LayoutDashboardIcon,
  LibraryIcon,
  MapIcon,
  RouteIcon,
  ScanSearchIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  SwordsIcon,
  UserCheckIcon,
  UserCircleIcon,
  UsersIcon,
  WalletIcon,
  WrenchIcon,
} from "lucide-react";

export type WorkspaceNavBadgeKind = "conflicts" | "coordination" | "notifications";

export type WorkspaceNavChild = {
  href: string;
  label: string;
  icon: LucideIcon;
  badgeKind?: WorkspaceNavBadgeKind;
  i18n: { si: string; ta: string };
  /** Role hint: hidden for other roles. Server enforces authorization. */
  roles?: readonly string[];
};

export type WorkspaceNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badgeKind?: WorkspaceNavBadgeKind;
  i18n: { si: string; ta: string };
  /** Role hint: hidden for other roles. Server enforces authorization. */
  roles?: readonly string[];
  /** Secondary pages belonging to this section (not rendered as top-level sidebar clutter). */
  children?: readonly WorkspaceNavChild[];
};

export type WorkspaceNavGroup = {
  id: string;
  label: string;
  i18n: { si: string; ta: string };
  items: readonly WorkspaceNavItem[];
};

const STAFF_ROLES = [
  "SUPER_ADMIN",
  "GOV_ADMIN",
  "AGENCY_OFFICER",
  "PROJECT_MANAGER",
  "INSPECTOR",
] as const;

const OFFICE_ROLES = [
  "SUPER_ADMIN",
  "GOV_ADMIN",
  "AGENCY_OFFICER",
  "PROJECT_MANAGER",
] as const;

/** Cosmetic role check matching the /nexus navigation item. The API enforces nexus.investigate. */
export function canSeeNexusNav(roleKey: string | null | undefined): boolean {
  return Boolean(roleKey && (OFFICE_ROLES as readonly string[]).includes(roleKey));
}

const ADMIN_ROLES = ["SUPER_ADMIN", "GOV_ADMIN"] as const;

const NON_FINANCE_ROLES = ["CONTRACTOR", "INSPECTOR", "CITIZEN"] as const;

/**
 * Simplified primary sidebar navigation (at most 7 top-level items per role).
 * Secondary pages are grouped under `children` of their parent section.
 * Account links (notifications, profile, settings) live in the topbar/account menu.
 */
export const PRIMARY_NAV_GROUPS: readonly WorkspaceNavGroup[] = [
  {
    id: "workspace",
    label: "Workspace",
    i18n: { si: "වැඩ අවකාශය", ta: "பணி இடம்" },
    items: [
      {
        href: "/dashboard",
        label: "Overview",
        icon: LayoutDashboardIcon,
        i18n: { si: "දළ විශ්ලේෂණය", ta: "மேலோட்டம்" },
        children: [
          {
            href: "/portal/public",
            label: "Public Portal",
            icon: MapIcon,
            i18n: { si: "මහජන ද්වාරය", ta: "பொது தளம்" },
          },
        ],
      },
      {
        href: "/projects",
        label: "Projects",
        icon: FolderKanbanIcon,
        i18n: { si: "ව්‍යාපෘති", ta: "திட்டங்கள்" },
        children: [
          {
            href: "/projects/reviews",
            label: "Project Reviews",
            icon: ClipboardCheckIcon,
            i18n: { si: "ව්‍යාපෘති සමාලෝචන", ta: "திட்ட மதிப்பாய்வுகள்" },
          },
        ],
      },
      {
        href: "/roadsync",
        label: "Operations",
        icon: RouteIcon,
        badgeKind: "conflicts",
        i18n: { si: "මෙහෙයුම්", ta: "செயல்பாடுகள்" },
        children: [
          {
            href: "/roadsync/work-requests",
            label: "Work Requests",
            icon: RouteIcon,
            i18n: { si: "වැඩ ඉල්ලීම්", ta: "பணி கோரிக்கைகள்" },
          },
          {
            href: "/roadsync/conflicts",
            label: "Conflicts",
            icon: SwordsIcon,
            badgeKind: "conflicts",
            i18n: { si: "ගැටුම්", ta: "முரண்பாடுகள்" },
          },
          {
            href: "/roadsync/coordination",
            label: "Coordination",
            icon: HandshakeIcon,
            badgeKind: "coordination",
            i18n: { si: "සම්බන්ධීකරණය", ta: "ஒருங்கிணைப்பு" },
          },
          {
            href: "/roadsync/approvals",
            label: "Approvals",
            icon: FileCheck2Icon,
            i18n: { si: "අනුමැතීන්", ta: "ஒப்புதல்கள்" },
          },
          {
            href: "/roadsync/history",
            label: "History",
            icon: ArchiveIcon,
            i18n: { si: "ඉතිහාසය", ta: "வரலாறு" },
          },
          {
            href: "/inframap",
            label: "InfraMap",
            icon: MapIcon,
            i18n: { si: "InfraMap සිතියම", ta: "InfraMap வரைபடம்" },
          },
          {
            href: "/inspections",
            label: "Inspections",
            icon: ClipboardListIcon,
            i18n: { si: "පරීක්ෂා", ta: "ஆய்வுகள்" },
            roles: STAFF_ROLES,
          },
          {
            href: "/maintenance",
            label: "Maintenance",
            icon: WrenchIcon,
            i18n: { si: "නඩත්තුව", ta: "பராமரிப்பு" },
            roles: STAFF_ROLES,
          },
          {
            href: "/issues",
            label: "Citizen Issues",
            icon: ClipboardListIcon,
            i18n: { si: "පුරවැසි ගැටළු", ta: "குடிமக்கள் பிரச்சினைகள்" },
            roles: STAFF_ROLES,
          },
          {
            href: "/alerts",
            label: "Alerts",
            icon: BellIcon,
            i18n: { si: "අනතුරු ඇඟවීම්", ta: "எச்சரிக்கைகள்" },
            roles: STAFF_ROLES,
          },
        ],
      },
      {
        href: "/finance",
        label: "Finance & Resources",
        icon: WalletIcon,
        i18n: { si: "මූල්‍ය සහ සම්පත්", ta: "நிதி & வளங்கள்" },
        roles: OFFICE_ROLES,
        children: [
          {
            href: "/contractors",
            label: "Contractors",
            icon: HardHatIcon,
            i18n: { si: "කොන්ත්‍රාත්කරුවන්", ta: "ஒப்பந்ததாரர்கள்" },
          },
          {
            href: "/assets",
            label: "Assets",
            icon: BoxesIcon,
            i18n: { si: "වත්කම්", ta: "சொத்துகள்" },
            roles: STAFF_ROLES,
          },
        ],
      },
      {
        href: "/contractors",
        label: "Resources",
        icon: HardHatIcon,
        i18n: { si: "සම්පත්", ta: "வளங்கள்" },
        roles: NON_FINANCE_ROLES,
        children: [
          {
            href: "/assets",
            label: "Assets",
            icon: BoxesIcon,
            i18n: { si: "වත්කම්", ta: "சொத்துகள்" },
            roles: STAFF_ROLES,
          },
        ],
      },
    ],
  },
  {
    id: "intelligence",
    label: "Knowledge & Reports",
    i18n: { si: "ලේඛන සහ වාර්තා", ta: "ஆவணங்கள் & அறிக்கைகள்" },
    items: [
      {
        href: "/documents",
        label: "Documents & AI",
        icon: LibraryIcon,
        i18n: { si: "ලේඛන සහ AI", ta: "ஆவணங்கள் & AI" },
        roles: STAFF_ROLES,
        children: [
          {
            href: "/nexus",
            label: "NEXUS",
            icon: SparklesIcon,
            i18n: { si: "NEXUS", ta: "NEXUS" },
            roles: OFFICE_ROLES,
          },
          {
            href: "/documents/ai",
            label: "AI Documents",
            icon: SparklesIcon,
            i18n: { si: "AI ලේඛන", ta: "AI ஆவணங்கள்" },
            roles: STAFF_ROLES,
          },
          {
            href: "/documents/processing",
            label: "AI Processing",
            icon: ScanSearchIcon,
            i18n: { si: "AI සැකසීම", ta: "AI செயலாக்கம்" },
            roles: OFFICE_ROLES,
          },
          {
            href: "/settings/ai",
            label: "AI Governance",
            icon: SparklesIcon,
            i18n: { si: "AI පාලනය", ta: "AI ஆளுகை" },
            roles: STAFF_ROLES,
          },
        ],
      },
      {
        href: "/reports",
        label: "Reports & Insights",
        icon: GaugeIcon,
        i18n: { si: "වාර්තා සහ තීක්ෂ්ණ බුද්ධිය", ta: "அறிக்கைகள் & நுண்ணறிவுகள்" },
        roles: OFFICE_ROLES,
        children: [
          {
            href: "/risk",
            label: "Risk Intelligence",
            icon: AlertTriangleIcon,
            i18n: { si: "අවදානම් බුද්ධිය", ta: "இடர் நுண்ணறிவு" },
            roles: OFFICE_ROLES,
          },
          {
            href: "/insights/coordination",
            label: "Agency Insights",
            icon: GaugeIcon,
            i18n: { si: "ආයතන තීක්ෂ්ණ බුද්ධිය", ta: "முகமை நுண்ணறிவுகள்" },
            roles: OFFICE_ROLES,
          },
        ],
      },
    ],
  },
  {
    id: "administration",
    label: "Administration",
    i18n: { si: "පරිපාලනය", ta: "நிர்வாகம்" },
    items: [
      {
        href: "/admin/governance",
        label: "Administration",
        icon: ShieldCheckIcon,
        i18n: { si: "පරිපාලනය", ta: "நிர்வாகம்" },
        roles: ADMIN_ROLES,
        children: [
          {
            href: "/admin/users",
            label: "Staff",
            icon: UsersIcon,
            i18n: { si: "කාර්ය මණ්ඩලය", ta: "பணியாளர்கள்" },
            roles: ADMIN_ROLES,
          },
          {
            href: "/admin/registrations",
            label: "Registration Requests",
            icon: UserCheckIcon,
            i18n: { si: "ලියාපදිංචි ඉල්ලීම්", ta: "பதிவு கோரிக்கைகள்" },
            roles: ADMIN_ROLES,
          },
          {
            href: "/admin/agencies",
            label: "Agencies",
            icon: Building2Icon,
            i18n: { si: "ආයතන", ta: "நிறுவனங்கள்" },
            roles: ADMIN_ROLES,
          },
          {
            href: "/admin/roles",
            label: "Roles",
            icon: ShieldCheckIcon,
            i18n: { si: "භූමිකා", ta: "பாத்திரங்கள்" },
            roles: ADMIN_ROLES,
          },
          {
            href: "/admin/audit-logs",
            label: "Audit Ledger",
            icon: ClipboardListIcon,
            i18n: { si: "විගණන ලෙජරය", ta: "தணிக்கை பதிவேடு" },
            roles: ADMIN_ROLES,
          },
          {
            href: "/admin/system",
            label: "System Core",
            icon: SlidersHorizontalIcon,
            i18n: { si: "පද්ධති වින්‍යාසය", ta: "கணினி கட்டமைப்பு" },
            roles: ADMIN_ROLES,
          },
          {
            href: "/admin/security-alerts",
            label: "Security Alerts",
            icon: BellIcon,
            i18n: { si: "ආරක්ෂක අනතුරු ඇඟවීම්", ta: "பாதுகாப்பு எச்சரிக்கைகள்" },
            roles: ADMIN_ROLES,
          },
        ],
      },
    ],
  },
];

/** Account & utility links rendered in the topbar/account menu rather than the sidebar. */
export const ACCOUNT_NAV_ITEMS: readonly WorkspaceNavChild[] = [
  {
    href: "/notifications",
    label: "Notifications",
    icon: BellIcon,
    badgeKind: "notifications",
    i18n: { si: "දැනුම්දීම්", ta: "அறிவிப்புகள்" },
  },
  {
    href: "/profile",
    label: "Profile",
    icon: UserCircleIcon,
    i18n: { si: "පැතිකඩ", ta: "சுயவிவரம்" },
  },
  {
    href: "/settings",
    label: "Settings",
    icon: SlidersHorizontalIcon,
    i18n: { si: "සැකසුම්", ta: "அமைப்புகள்" },
  },
];

/**
 * Full flat-grouped registry kept for backward compatibility with existing consumers
 * and role-scope tests (e.g. sidebar-logout.test.ts).
 */
export const WORKSPACE_NAV: readonly WorkspaceNavGroup[] = [
  ...PRIMARY_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.flatMap((item) => [
      item,
      ...(item.children ?? []).map((child) => ({
        ...child,
        roles: child.roles ?? item.roles,
      })),
    ]),
  })),
  {
    id: "account",
    label: "Account & Settings",
    i18n: { si: "ගිණුම සහ සැකසුම්", ta: "கணக்கு & அமைப்புகள்" },
    items: ACCOUNT_NAV_ITEMS,
  },
];

export function isItemVisibleForRole(
  roles: readonly string[] | undefined,
  role: string,
): boolean {
  if (!roles || roles.length === 0) return true;
  if (!role) return false;
  return roles.includes(role);
}

/** Returns the primary sidebar groups and items visible to `role` (<= 7 primary items per role). */
export function getPrimaryNavForRole(role: string): WorkspaceNavGroup[] {
  return PRIMARY_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items
      .filter((item) => isItemVisibleForRole(item.roles, role))
      .map((item) => ({
        ...item,
        children: (item.children ?? []).filter((child) =>
          isItemVisibleForRole(child.roles ?? item.roles, role),
        ),
      })),
  })).filter((group) => group.items.length > 0);
}

/** Returns every unique href reachable by `role` across primary nav, section children, and account menu. */
export function getReachableHrefsForRole(role: string): string[] {
  const hrefs = new Set<string>();
  for (const group of getPrimaryNavForRole(role)) {
    for (const item of group.items) {
      hrefs.add(item.href);
      for (const child of item.children ?? []) {
        hrefs.add(child.href);
      }
    }
  }
  for (const acc of ACCOUNT_NAV_ITEMS) {
    if (isItemVisibleForRole(acc.roles, role)) {
      hrefs.add(acc.href);
    }
  }
  return Array.from(hrefs);
}

export function navLabel(
  item: { label: string; i18n?: { si?: string; ta?: string } },
  locale: "en" | "si" | "ta",
): string {
  if (locale === "en") return item.label;
  return item.i18n?.[locale] ?? item.label;
}

export function navGroupLabel(
  group: { label: string; i18n?: { si?: string; ta?: string } },
  locale: "en" | "si" | "ta",
): string {
  if (locale === "en") return group.label;
  return group.i18n?.[locale] ?? group.label;
}

export function navCurrent(pathname: string, href: string): boolean {
  const reviews =
    pathname === "/projects/reviews" || /^\/projects\/[^/]+\/review$/.test(pathname);
  if (href === "/projects/reviews") return reviews;
  if (href === "/roadsync")
    return pathname === href || pathname.startsWith("/roadsync/dashboard");
  if (href === "/projects")
    return !reviews && (pathname === href || pathname.startsWith(`${href}/`));
  if (href === "/settings")
    return pathname === "/settings" || pathname === "/settings/profile";
  if (href === "/documents")
    return (
      pathname === "/documents" ||
      (pathname.startsWith("/documents/") &&
        !pathname.startsWith("/documents/ai") &&
        !pathname.startsWith("/documents/processing"))
    );
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function isSectionActive(pathname: string, item: WorkspaceNavItem): boolean {
  if (navCurrent(pathname, item.href)) return true;
  return (item.children ?? []).some((child) => navCurrent(pathname, child.href));
}

export const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Administrator",
  GOV_ADMIN: "Government Administrator",
  AGENCY_OFFICER: "Agency Officer",
  PROJECT_MANAGER: "Project Manager",
  CONTRACTOR: "Contractor",
  INSPECTOR: "Inspector",
  CITIZEN: "Citizen",
};

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const picked = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : [parts[0]];
  const letters = picked.map((p) => (p ? (Array.from(p)[0] ?? "") : "")).join("");
  return letters.toUpperCase() || "?";
}
