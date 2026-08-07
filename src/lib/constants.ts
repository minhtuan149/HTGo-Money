import { 
  LayoutDashboard, 
  ArrowLeftRight, 
  PiggyBank, 
  FileText, 
  TrendingUp, 
  Settings,
  Wallet,
  Handshake,
  CreditCard,
  Users
} from "lucide-react";


export const NAV_ITEMS = [
  {
    label: "Tổng quan",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    label: "Thu chi",
    icon: Wallet,
    children: [
      {
        label: "Giao dịch",
        href: "/giao-dich",
        icon: ArrowLeftRight,
      },
      {
        label: "Báo cáo",
        href: "/bao-cao",
        icon: TrendingUp,
      },
    ],
  },
  {
    label: "Ngân sách",
    href: "/ngan-sach",
    icon: PiggyBank,
  },
  {
    label: "Hồ sơ nợ",
    icon: FileText,
    children: [
      {
        label: "Hồ sơ đối tác",
        href: "/ho-so-no",
        icon: Handshake,
      },
      {
        label: "Hợp đồng nợ",
        href: "/hop-dong-no",
        icon: CreditCard,
      },
      {
        label: "Danh sách đối tác",
        href: "/doi-tac",
        icon: Users,
      },
    ],
  },

  {
    label: "Cài đặt",
    href: "/cai-dat",
    icon: Settings,
  }
];

export const BOTTOM_NAV_ITEMS = [
  {
    label: "Tổng quan",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    label: "Giao dịch",
    href: "/giao-dich",
    icon: ArrowLeftRight,
  },
  {
    label: "Ngân sách",
    href: "/ngan-sach",
    icon: PiggyBank,
  },
  {
    label: "Hồ sơ nợ",
    href: "/ho-so-no",
    icon: FileText,
  },
  {
    label: "Báo cáo",
    href: "/bao-cao",
    icon: TrendingUp,
  }
];

export const CATEGORIES: Record<string, { label: string; color: string; bgClass: string; textClass: string; icon: string }> = {
  "Ăn uống": {
    label: "Ăn uống",
    color: "#4CAF7D", // Primary Green
    bgClass: "bg-[#DDF4E5]",
    textClass: "text-[#278A57]",
    icon: "Utensils",
  },
  "Nhà ở": {
    label: "Nhà ở",
    color: "#5599E8", // Blue
    bgClass: "bg-[#E6F0FA]",
    textClass: "text-[#2F80ED]",
    icon: "Home",
  },
  "Đi lại": {
    label: "Đi lại",
    color: "#F4A340", // Warning/Orange
    bgClass: "bg-[#FFF4E6]",
    textClass: "text-[#D97706]",
    icon: "Car",
  },
  "Giải trí": {
    label: "Giải trí",
    color: "#8B5CF6", // Purple
    bgClass: "bg-[#F3E8FF]",
    textClass: "text-[#7C3AED]",
    icon: "Gamepad2",
  },
  "Mua sắm": {
    label: "Mua sắm",
    color: "#EC4899", // Pink
    bgClass: "bg-[#FCE7F3]",
    textClass: "text-[#DB2777]",
    icon: "ShoppingBag",
  },
  "Lương": {
    label: "Lương",
    color: "#28A66A", // Success Green
    bgClass: "bg-[#E8F8F0]",
    textClass: "text-[#1E824C]",
    icon: "Briefcase",
  },
  "Thưởng": {
    label: "Thưởng",
    color: "#10B981", // Light Green
    bgClass: "bg-[#D1FAE5]",
    textClass: "text-[#059669]",
    icon: "Award",
  },
  "Khác": {
    label: "Khác",
    color: "#6B7C70", // Secondary gray-green
    bgClass: "bg-[#F1F3F2]",
    textClass: "text-[#5A685F]",
    icon: "HelpCircle",
  },
};

export const DEBT_STATUS = {
  normal: {
    label: "Bình thường",
    bgClass: "bg-[#E8F8F0] text-[#1E824C] border-[#A3E4D7]",
  },
  "near-due": {
    label: "Sắp đến hạn",
    bgClass: "bg-[#FFF4E6] text-[#D97706] border-[#FDE6D2]",
  },
  overdue: {
    label: "Quá hạn",
    bgClass: "bg-[#FEE2E2] text-[#EF4444] border-[#FCA5A5]",
  },
  completed: {
    label: "Đã hoàn thành",
    bgClass: "bg-gray-100 text-gray-600 border-gray-200",
  },
};

export const COMMON_PARTNERS = [
  "Vietcombank",
  "Techcombank",
  "BIDV",
  "VietinBank",
  "MB Bank",
  "Agribank",
  "ACB",
  "VPBank",
  "Sacombank",
  "TPBank",
  "VIB",
  "SHB",
  "FE Credit",
  "Home Credit",
  "HD Saison",
  "Bạn bè / Người thân",
  "Đối tác kinh doanh"
];
