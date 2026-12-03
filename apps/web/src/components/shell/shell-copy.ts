import type { AuthLocale } from "@/lib/auth/types";

export type ShellCopy = {
  platformSub: string;
  workspace: string;
  demoLabel: string;
  agencyScope: string;
  allAgencies: string;
  collapseSidebar: string;
  expandSidebar: string;
  searchPlaceholder: string;
  searchShort: string;
  profile: string;
  settings: string;
  notifications: string;
  openNotifications: string;
  allClear: string;
  unreadLabel: string;
  signOut: string;
  signingOut: string;
  openNav: string;
  closeNav: string;
  skipToContent: string;
  accountMenu: string;
  languageLabel: string;
  primaryNavLabel: string;
  connected: string;
  reconnecting: string;
  offline: string;
  updatedAt: string;
  demoNotice: string;
};

export const SHELL_COPY: Record<AuthLocale, ShellCopy> = {
  en: {
    platformSub: "Infrastructure Coordination",
    workspace: "Workspace",
    demoLabel: "Demo data",
    agencyScope: "Agency scope",
    allAgencies: "All agencies",
    collapseSidebar: "Collapse sidebar",
    expandSidebar: "Expand sidebar",
    searchPlaceholder: "Search projects, works, conflicts...",
    searchShort: "Search",
    profile: "Profile",
    settings: "Settings",
    notifications: "Notifications",
    openNotifications: "View all notifications",
    allClear: "No recent notifications.",
    unreadLabel: "unread",
    signOut: "Sign out",
    signingOut: "Signing out…",
    openNav: "Open navigation menu",
    closeNav: "Close navigation menu",
    skipToContent: "Skip to main content",
    accountMenu: "Account menu",
    languageLabel: "Interface language",
    primaryNavLabel: "Primary navigation",
    connected: "Live updates",
    reconnecting: "Realtime reconnecting",
    offline: "Realtime paused",
    updatedAt: "Updated",
    demoNotice: "Demo data. Not an official government record.",
  },
  si: {
    platformSub: "යටිතල පහසුකම් සම්බන්ධීකරණය",
    workspace: "වැඩ අවකාශය",
    demoLabel: "නිරූපණ දත්ත",
    agencyScope: "ආයතන විෂය පථය",
    allAgencies: "සියලුම ආයතන",
    collapseSidebar: "පැති තීරුව හකුළන්න",
    expandSidebar: "පැති තීරුව දිගහරින්න",
    searchPlaceholder: "ව්‍යාපෘති, වැඩ ඉල්ලීම්, ගැටුම් සොයන්න...",
    searchShort: "සොයන්න",
    profile: "පැතිකඩ",
    settings: "සැකසුම්",
    notifications: "දැනුම්දීම්",
    openNotifications: "සියලුම දැනුම්දීම් බලන්න",
    allClear: "නව දැනුම්දීම් නොමැත.",
    unreadLabel: "නොකියවූ",
    signOut: "ඉවත් වන්න",
    signingOut: "ඉවත් වෙමින්…",
    openNav: "යාත්‍රණ මෙනුව විවෘත කරන්න",
    closeNav: "යාත්‍රණ මෙනුව වසන්න",
    skipToContent: "ප්‍රධාන අන්තර්ගතයට යන්න",
    accountMenu: "ගිණුම් මෙනුව",
    languageLabel: "අතුරුමුහුණත් භාෂාව",
    primaryNavLabel: "ප්‍රධාන යාත්‍රණය",
    connected: "සම්බන්ධයි",
    reconnecting: "නැවත සම්බන්ධ වෙමින්",
    offline: "සබඳතාවය නැත",
    updatedAt: "යාවත්කාලීන කළේ",
    demoNotice: "Demo data. Not an official government record.",
  },
  ta: {
    platformSub: "உள்கட்டமைப்பு ஒருங்கிணைப்பு",
    workspace: "பணி இடம்",
    demoLabel: "மாதிரி தரவு",
    agencyScope: "முகமை வரம்பு",
    allAgencies: "அனைத்து முகமைகள்",
    collapseSidebar: "பக்கப்பட்டியைச் சுருக்கு",
    expandSidebar: "பக்கப்பட்டியை விரிவாக்கு",
    searchPlaceholder: "திட்டங்கள், பணிகள், முரண்பாடுகளைத் தேடுக...",
    searchShort: "தேடுக",
    profile: "சுயவிவரம்",
    settings: "அமைப்புகள்",
    notifications: "அறிவிப்புகள்",
    openNotifications: "அனைத்து அறிவிப்புகளையும் காண்க",
    allClear: "புதிய அறிவிப்புகள் இல்லை.",
    unreadLabel: "படிக்காதவை",
    signOut: "வெளியேறு",
    signingOut: "வெளியேறுகிறது…",
    openNav: "வழிசெலுத்தல் மெனுவைத் திற",
    closeNav: "வழிசெலுத்தல் மெனுவை மூடு",
    skipToContent: "முதன்மை உள்ளடக்கத்திற்குச் செல்க",
    accountMenu: "கணக்கு மெனு",
    languageLabel: "இடைமுக மொழி",
    primaryNavLabel: "முதன்மை வழிசெலுத்தல்",
    connected: "இணைக்கப்பட்டது",
    reconnecting: "மீண்டும் இணைக்கிறது",
    offline: "இணைப்பு இல்லை",
    updatedAt: "புதுப்பிக்கப்பட்டது",
    demoNotice: "Demo data. Not an official government record.",
  },
};
