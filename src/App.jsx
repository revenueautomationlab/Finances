import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useAuth } from "./contexts/AuthContext";
import { toast } from "sonner";
import {
  fetchState as fetchStateFromDB,
  addProject as dbAddProject,
  updateProject as dbUpdateProject,
  deleteProject as dbDeleteProject,
  addPayment as dbAddPayment,
  deletePayment as dbDeletePayment,
  addExpense as dbAddExpense,
  deleteExpense as dbDeleteExpense,
  addBankSpending as dbAddBankSpending,
  deleteBankSpending as dbDeleteBankSpending,
  addSecretInvestmentSpending as dbAddSecretInvestmentSpending,
  deleteSecretInvestmentSpending as dbDeleteSecretInvestmentSpending,
  addSecretInvestmentTransfer as dbAddSecretInvestmentTransfer,
  deleteSecretInvestmentTransfer as dbDeleteSecretInvestmentTransfer,
  addPartnerWithdrawal as dbAddPartnerWithdrawal,
  deletePartnerWithdrawal as dbDeletePartnerWithdrawal,
  setPartnerVestingStart as dbSetPartnerVestingStart,
  setPartnerEarningStart as dbSetPartnerEarningStart,
  addBudget as dbAddBudget,
  updateBudget as dbUpdateBudget,
  deleteBudget as dbDeleteBudget,
  addBudgetSpending as dbAddBudgetSpending,
  deleteBudgetSpending as dbDeleteBudgetSpending,
  addRecurringRevenue as dbAddRecurringRevenue,
  updateRecurringRevenue as dbUpdateRecurringRevenue,
  deleteRecurringRevenue as dbDeleteRecurringRevenue,
  addRecurringExpense as dbAddRecurringExpense,
  updateRecurringExpense as dbUpdateRecurringExpense,
  deleteRecurringExpense as dbDeleteRecurringExpense,
  addRecurringRevenuePayment as dbAddRecurringRevenuePayment,
  deleteRecurringRevenuePayment as dbDeleteRecurringRevenuePayment,
  addRecurringExpensePayment as dbAddRecurringExpensePayment,
  deleteRecurringExpensePayment as dbDeleteRecurringExpensePayment,
  addPartnerDividend as dbAddPartnerDividend,
  deletePartnerDividend as dbDeletePartnerDividend,
  addDomain as dbAddDomain,
  updateDomain as dbUpdateDomain,
  deleteDomain as dbDeleteDomain,
  addPaymentSchedule as dbAddPaymentSchedule,
  updatePaymentSchedule as dbUpdatePaymentSchedule,
  setPaymentScheduleActive as dbSetPaymentScheduleActive,
  setPaymentScheduleAmount as dbSetPaymentScheduleAmount,
  deletePaymentSchedule as dbDeletePaymentSchedule,
  addPaymentSchedulePayment as dbAddPaymentSchedulePayment,
  deletePaymentSchedulePayment as dbDeletePaymentSchedulePayment,
  fetchAppUsers as dbFetchAppUsers,
  addAppUser as dbAddAppUser,
  updateAppUser as dbUpdateAppUser,
  deleteAppUser as dbDeleteAppUser,
  fetchAuditLog as dbFetchAuditLog,
  applyAuditRevert as dbApplyAuditRevert,
  inviteUser as dbInviteUser,
  fetchSnapshots as dbFetchSnapshots,
  fetchSnapshotData as dbFetchSnapshotData,
  takeSnapshotNow as dbTakeSnapshotNow,
  requestRestoreOtp as dbRequestRestoreOtp,
  restoreSnapshot as dbRestoreSnapshot,
  fetchResendUsage as dbFetchResendUsage,
} from "./services/supabaseService";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  LayoutDashboard, FolderKanban, Landmark, PiggyBank, Repeat, FileBarChart,
  TrendingUp, TrendingDown, DollarSign, Plus, Trash2, Pencil, Eye, ArrowLeft,
  Menu, LogOut, Users, Wallet, ChevronRight, CircleDollarSign, ArrowUpRight,
  ArrowDownRight, Target, Loader2, AlertTriangle, Percent, CheckCircle2, X,
  Globe, Clock, BadgeDollarSign, CalendarClock, CreditCard, ListChecks, Ban,
  RotateCcw, ChevronDown, ShieldCheck, History, UserPlus, Lock, Hourglass, Gem,
} from "lucide-react";

// --- Helpers ---
const currency = (n) => {
  const num = Number(n) || 0;
  return "BHD " + num.toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
};

const formatDate = (d) => {
  if (!d) return "-";
  const date = new Date(d + "T00:00:00");
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

// Generate all period dates from startDate up to current period (YYYY-MM-01 format)
const generateRecurringPeriods = (startDate, frequency) => {
  if (!startDate) return [];
  const periods = [];
  const start = new Date(startDate + "T00:00:00");
  const now = new Date();
  let current = new Date(start.getFullYear(), start.getMonth(), 1);
  const limit = new Date(now.getFullYear(), now.getMonth(), 1);
  while (current <= limit) {
    periods.push(
      current.getFullYear() +
        "-" +
        String(current.getMonth() + 1).padStart(2, "0") +
        "-01"
    );
    if (frequency === "yearly") {
      current = new Date(current.getFullYear() + 1, current.getMonth(), 1);
    } else {
      current = new Date(current.getFullYear(), current.getMonth() + 1, 1);
    }
  }
  return periods;
};

const formatPeriodLabel = (dateStr, frequency) => {
  const d = new Date(dateStr + "T00:00:00");
  return frequency === "yearly"
    ? d.toLocaleDateString("en-US", { year: "numeric" })
    : d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
};

// Count periods from start (or current month if no date) to end of current year
const getYearPotentialCount = (startDate, frequency) => {
  const now = new Date();
  if (frequency === "yearly") return 1;
  const yearEnd = new Date(now.getFullYear(), 11, 1); // December of current year
  let from;
  if (startDate) {
    const s = new Date(startDate + "T00:00:00");
    from = new Date(s.getFullYear(), s.getMonth(), 1);
    const yearStart = new Date(now.getFullYear(), 0, 1);
    if (from < yearStart) from = yearStart; // cap to this year
  } else {
    from = new Date(now.getFullYear(), now.getMonth(), 1);
  }
  if (from > yearEnd) return 0;
  return (yearEnd.getFullYear() - from.getFullYear()) * 12 + yearEnd.getMonth() - from.getMonth() + 1;
};

// Days between today (local) and an ISO date string. Negative = past.
const daysUntil = (dateStr) => {
  if (!dateStr) return null;
  const target = new Date(dateStr + "T00:00:00");
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
};

// Reminder threshold: 90 days for yearly cadence, 7 days for monthly
const reminderThresholdDays = (frequency) => (frequency === "monthly" ? 7 : 90);

// --- Equity vesting (Suhaib / Mohammed / Hisham, 1/3 each) ---
// 4-year monthly schedule with a 1-year cliff: nothing vests before 12 full months,
// then 25% unlocks at the cliff and 1/48 more per completed month after. Computed from
// today's date on every render, so it "updates daily" for free.
const VEST_TOTAL_MONTHS = 48;
const VEST_CLIFF_MONTHS = 12;
// Founders Partnership Agreement, signed 2026-11-29 (the Effective Date).
// Clause 1: 300,000 shares. Clause 3: 30% of net profit is split by shares, the other 70% stays
// in the Company. Before the Effective Date Suhaib and Mohammed earned 10% each; that is kept as is.
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const AGREEMENT_DATE = "2026-11-29";
const TOTAL_SHARES = 300000;
const PROFIT_POOL = 0.30;
const LEGACY_RATE = 0.10;
const LEGACY_PARTNERS = ["suhaib", "mohammed"];
const FOUNDER_SHARES = { suhaib: 85000, mohammed: 85000, hisham: 85000, husain: 45000 };
const equityOf = (key) => (FOUNDER_SHARES[key] || 0) / TOTAL_SHARES;
const profitRateOf = (key) => PROFIT_POOL * equityOf(key);
const pctLabel = (x) => `${+(x * 100).toFixed(2)}%`;

// Full months completed since startStr (negative = start date is in the future).
const monthsSince = (startStr) => {
  const s = new Date(startStr + "T00:00:00");
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (today < s) return -1;
  let m = (today.getFullYear() - s.getFullYear()) * 12 + (today.getMonth() - s.getMonth());
  if (today.getDate() < s.getDate()) m -= 1;
  return m;
};

// ponytail: uses Date month rollover (Jan 31 + 1mo shows Mar 3); dates are indicative only
const addMonthsISO = (startStr, n) => {
  const s = new Date(startStr + "T00:00:00");
  const d = new Date(s.getFullYear(), s.getMonth() + n, s.getDate());
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const vestingStatus = (startStr) => {
  if (!startStr) return { state: "unset", fraction: 0, months: 0, cliffDate: null, fullDate: null, nextVestDate: null };
  const cliffDate = addMonthsISO(startStr, VEST_CLIFF_MONTHS);
  const fullDate = addMonthsISO(startStr, VEST_TOTAL_MONTHS);
  const m = monthsSince(startStr);
  if (m < 0) return { state: "future", fraction: 0, months: 0, cliffDate, fullDate, nextVestDate: cliffDate };
  const fraction = m < VEST_CLIFF_MONTHS ? 0 : Math.min(1, m / VEST_TOTAL_MONTHS);
  return {
    state: fraction >= 1 ? "done" : m < VEST_CLIFF_MONTHS ? "cliff" : "vesting",
    months: Math.min(m, VEST_TOTAL_MONTHS),
    fraction,
    cliffDate,
    fullDate,
    nextVestDate: fraction >= 1 ? null : addMonthsISO(startStr, m < VEST_CLIFF_MONTHS ? VEST_CLIFF_MONTHS : m + 1),
  };
};

const formatExpiryDistance = (days) => {
  if (days === null || days === undefined) return "";
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days < 30) return `${days}d`;
  const months = Math.round(days / 30);
  return `${months}mo`;
};

// --- Payment tracking helpers (a todo/reminder layer — never touches bank/profit/margin calcs) ---
const PAYMENT_CATEGORIES = [
  { id: "domain", name: "Domain" },
  { id: "cr", name: "CR / License" },
  { id: "vps", name: "VPS / Server" },
  { id: "hosting", name: "Hosting" },
  { id: "apple", name: "Apple Developer" },
  { id: "android", name: "Google Play" },
  { id: "amc", name: "AMC (maintenance)" },
  { id: "other", name: "Other" },
];
const paymentCategoryLabel = (id) => PAYMENT_CATEGORIES.find((c) => c.id === id)?.name || "Other";
const PAYMENT_FREQUENCIES = [
  { id: "monthly", name: "Monthly" },
  { id: "yearly", name: "Yearly" },
  { id: "one_time", name: "One-time" },
];
const frequencyLabel = (id) => PAYMENT_FREQUENCIES.find((f) => f.id === id)?.name || id;

// How far ahead a payment starts showing as "due soon" / triggers reminders, by cadence:
// monthly = 2 weeks before, yearly = 3 months before, one-time = 30 days before.
const paymentLeadDays = (frequency) => (frequency === "monthly" ? 14 : frequency === "one_time" ? 30 : 90);
const leadLabel = (frequency) => (frequency === "monthly" ? "2 weeks ahead" : frequency === "one_time" ? "30 days ahead" : "3 months ahead");

const toISODate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

// Advance a date by one frequency step, clamping monthly to the month's last valid day.
const addFrequencyStep = (date, frequency) => {
  if (frequency === "yearly") return new Date(date.getFullYear() + 1, date.getMonth(), date.getDate());
  const totalMonth = date.getMonth() + 1;
  const year = date.getFullYear() + Math.floor(totalMonth / 12);
  const month = ((totalMonth % 12) + 12) % 12;
  const lastDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(date.getDate(), lastDay));
};

// All due-date occurrences from startDate up to (today + horizonDays), bounded by endDate. one_time => single date.
const generatePaymentOccurrences = (startDate, frequency, endDate, horizonDays = 550) => {
  if (!startDate) return [];
  const occ = [];
  let cur = new Date(startDate + "T00:00:00");
  const now = new Date();
  const horizon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + horizonDays);
  const end = endDate ? new Date(endDate + "T00:00:00") : null;
  let guard = 0;
  while (cur <= horizon && (!end || cur <= end) && guard < 2400) {
    occ.push(toISODate(cur));
    if (frequency === "one_time") break;
    cur = addFrequencyStep(cur, frequency);
    guard += 1;
  }
  return occ;
};

// Next unpaid occurrence + overdue/paid counts, given a Set of paid period dates for this item.
// "Next due" anchors on the CURRENT cycle (latest occurrence on/before today) and future cycles —
// older unpaid cycles stay visible in the history panel but don't nag as overdue.
const paymentItemStatus = (item, paidPeriods) => {
  const occurrences = generatePaymentOccurrences(item.startDate, item.frequency, item.endDate);
  const today = toISODate(new Date());
  let anchorIdx = -1;
  for (let i = 0; i < occurrences.length; i += 1) {
    if (occurrences[i] <= today) anchorIdx = i; else break;
  }
  const relevant = anchorIdx >= 0 ? occurrences.slice(anchorIdx) : occurrences;
  const unpaidRelevant = relevant.filter((o) => !paidPeriods.has(o));
  const nextDue = unpaidRelevant.length ? unpaidRelevant[0] : null;
  const overdueCount = unpaidRelevant.filter((o) => o < today).length;
  const paidCount = occurrences.filter((o) => paidPeriods.has(o)).length;
  // The "current period" = the cycle covering today (anchor), or the first cycle if it hasn't started.
  const currentPeriod = anchorIdx >= 0 ? occurrences[anchorIdx] : (occurrences[0] || null);
  const currentPaid = currentPeriod ? paidPeriods.has(currentPeriod) : false;
  const curIdx = currentPeriod ? occurrences.indexOf(currentPeriod) : -1;
  // The next time a payment becomes due after the current one (when it's "next available to pay").
  const nextPeriod = curIdx >= 0 ? (occurrences[curIdx + 1] || null) : null;
  return { occurrences, nextDue, overdueCount, paidCount, settled: nextDue === null, currentPeriod, currentPaid, nextPeriod };
};

const initialState = {
  projects: [], bankSpending: [], secretInvestmentSpending: [],
  partnerWithdrawals: [], partnerDividends: [],
  budgets: [], recurringRevenue: [], recurringExpenses: [],
  recurringRevenuePayments: [], recurringExpensePayments: [],
  domains: [],
  paymentSchedule: [], paymentSchedulePayments: [],
  secretInvestmentTransfers: [],
  partners: [],
};

// --- Stat Card Component ---
function StatCard({ icon: Icon, label, value, sub, variant = "default", className, onClick }) {
  const variants = {
    default: "bg-card",
    income: "bg-emerald-50 border-emerald-200/60",
    expense: "bg-red-50 border-red-200/60",
    bank: "bg-indigo-50 border-indigo-200/60",
    partner1: "bg-amber-50 border-amber-200/60",
    partner2: "bg-violet-50 border-violet-200/60",
    secret: "bg-pink-50 border-pink-200/60",
    highlight: "bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20",
  };
  const iconVariants = {
    default: "bg-primary/10 text-primary",
    income: "bg-emerald-500/10 text-emerald-600",
    expense: "bg-red-500/10 text-red-600",
    bank: "bg-indigo-500/10 text-indigo-600",
    partner1: "bg-amber-500/10 text-amber-600",
    partner2: "bg-violet-500/10 text-violet-600",
    secret: "bg-pink-500/10 text-pink-600",
    highlight: "bg-primary/10 text-primary",
  };
  const valueVariants = {
    default: "text-foreground",
    income: "text-emerald-700",
    expense: "text-red-600",
    bank: "text-indigo-700",
    partner1: "text-amber-700",
    partner2: "text-violet-700",
    secret: "text-pink-700",
    highlight: "text-primary",
  };
  return (
    <Card
      className={cn("transition-all hover:shadow-md", variants[variant], onClick && "cursor-pointer hover:-translate-y-0.5", className)}
      onClick={onClick}
    >
      <CardContent className="flex items-center gap-4 p-5">
        {Icon && (
          <div className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", iconVariants[variant])}>
            <Icon className="h-5 w-5" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className={cn("text-xl font-bold tabular-nums tracking-tight", valueVariants[variant])}>{value}</p>
          {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

// --- Empty State ---
function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="mb-4 rounded-2xl bg-muted/50 p-5">
        <Icon className="h-10 w-10 text-muted-foreground/50" />
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground max-w-sm">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export default function App() {
  const { user, signOut, role, isAdmin, canWrite } = useAuth();
  const [state, setState] = useState(initialState);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState("dashboard");
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [modal, setModal] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [loading, setLoading] = useState(false);
  const [reportMonth, setReportMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  // Payments tab UI state lifted to App scope so it survives data refreshes (mark-paid etc.)
  const [paymentsTab, setPaymentsTab] = useState("upcoming");
  const [paymentsExpandedId, setPaymentsExpandedId] = useState(null);
  const [recurringExpandedId, setRecurringExpandedId] = useState(null);
  // Dashboard period: a year number, or "all" for all-time.
  const [dashPeriod, setDashPeriod] = useState(() => new Date().getFullYear());
  const [dashMonth, setDashMonth] = useState("all"); // "all" or "01".."12"; only applies when a year is picked

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await fetchStateFromDB();
        setState(data);
      } catch (error) {
        console.error("Failed to load data:", error);
        toast.error("Failed to load data");
      } finally {
        setLoaded(true);
      }
    };
    loadData();
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const data = await fetchStateFromDB();
      setState(data);
    } catch (error) {
      console.error("Failed to refresh data:", error);
    }
  }, []);

  // Readers (role !== full/admin) can't mutate — RLS enforces this server-side; this is the clean UX guard.
  const guardWrite = () => {
    if (!canWrite) { toast.error("Read-only access — ask an admin for edit rights."); return false; }
    return true;
  };

  const showConfirm = (title, message, action, onConfirm, isDangerous = false) => {
    setConfirm({ title, message, action, onConfirm, isDangerous });
  };

  const { projects, bankSpending, secretInvestmentSpending, partnerWithdrawals, partnerDividends, budgets, recurringRevenue, recurringExpenses, recurringRevenuePayments, recurringExpensePayments, domains, paymentSchedule, paymentSchedulePayments, secretInvestmentTransfers, partners } = state;

  // --- Computed Values (cash-basis) ---
  // The bank holds ALL our real money — no profit-split pots. Every figure counts only once
  // money is actually received/paid (dated records). Secret investment is a year-end event:
  // 25% of a year's net profit, physically moved out and marked (secretInvestmentTransfers).
  // The 10% founder shares (Suhaib/Mohammed) are still shown, derived from project profit.
  const inYear = (dateStr, y) => typeof dateStr === "string" && dateStr.slice(0, 4) === String(y);

  const projectStats = useMemo(() => {
    return projects.map((p) => {
      const contractPayments = (p.payments || []).reduce((a, x) => a + x.amount, 0);
      const projectExpenses = (p.expenses || []).reduce((a, x) => a + x.amount, 0);

      // Cash actually received / paid on this project's recurring streams (period-tracked).
      const projRecurringPaid = recurringRevenuePayments
        .filter((rp) => rp.projectId === p.id)
        .reduce((a, rp) => a + rp.amount, 0);
      const projRecurringExpPaid = recurringExpensePayments
        .filter((ep) => ep.projectId === p.id)
        .reduce((a, ep) => a + ep.amount, 0);

      const totalPaid = contractPayments + projRecurringPaid;
      const totalRevenue = totalPaid;
      const totalPotential = p.totalValue; // contract-only — "paid" status is contract-based
      const totalExp = projectExpenses + projRecurringExpPaid;
      const profit = totalRevenue - totalExp;
      // "Paid" status reflects the contract only — recurring is extra/ongoing
      const unpaid = Math.max(0, p.totalValue - contractPayments);
      const isPaid = unpaid <= 0;

      // Founder 10% shares — informational display, based on project profit.
      const suhaibShare = profit > 0 ? profit * 0.10 : 0;
      const mohammedShare = profit > 0 ? profit * 0.10 : 0;
      return {
        ...p,
        contractPayments,
        projRecurringPaid,
        projRecurringExpPaid,
        totalPaid, totalRevenue, totalPotential,
        unpaid, contractUnpaid: unpaid, isPaid,
        totalExpenses: totalExp,
        profit, suhaibShare, mohammedShare,
      };
    });
  }, [projects, recurringRevenue, recurringExpenses, recurringRevenuePayments, recurringExpensePayments]);

  // --- Cash-basis primitives (all dated). pred(dateStr) selects which records to include. ---
  const allContractPayments = projects.flatMap((p) => p.payments || []);
  const allProjectExpenses = projects.flatMap((p) => p.expenses || []);
  const allBudgetSpending = budgets.flatMap((b) => b.spending || []);
  const sumBy = (arr, getDate, pred) => arr.reduce((a, x) => a + (pred(getDate(x)) ? x.amount : 0), 0);
  const ALL = () => true;

  // Money actually received: contract payments + recurring revenue payments (tagged & general).
  const incomeReceived = (pred = ALL) =>
    sumBy(allContractPayments, (x) => x.date, pred)
    + sumBy(recurringRevenuePayments, (x) => x.periodDate, pred);

  // Operating cash out: project expenses + recurring expense payments + bank + budget spending.
  const expensesPaid = (pred = ALL) =>
    sumBy(allProjectExpenses, (x) => x.date, pred)
    + sumBy(recurringExpensePayments, (x) => x.periodDate, pred)
    + sumBy(bankSpending, (x) => x.date, pred)
    + sumBy(allBudgetSpending, (x) => x.date, pred);

  // Owner distributions — leave the bank but aren't operating costs.
  const distributions = (pred = ALL) =>
    sumBy(partnerWithdrawals, (x) => x.date, pred)
    + sumBy(partnerDividends, (x) => x.date, pred);

  // Secret-investment yearly transfers (25% of a year's net profit, moved out).
  const secretMovedTotal = secretInvestmentTransfers.reduce((a, t) => a + t.amount, 0);
  const secretMovedForYear = (y) => {
    const t = secretInvestmentTransfers.find((x) => Number(x.year) === Number(y));
    return t ? t.amount : 0;
  };
  // Net profit BEFORE we pay ourselves (revenue − operating expenses). Drives the Dashboard + margin.
  const netProfitForYear = (y) => incomeReceived((d) => inYear(d, y)) - expensesPaid((d) => inYear(d, y));
  // Final net AFTER partner payouts (withdrawals + dividends) — the basis for the 25% secret investment.
  const finalNetForYear = (y) => netProfitForYear(y) - distributions((d) => inYear(d, y));
  const secretDueForYear = (y) => Math.max(0, finalNetForYear(y)) * 0.25;

  // THE BANK — all our real money, cumulative: received − paid − owner payouts − secret moved out.
  const bankBalance = incomeReceived() - expensesPaid() - distributions() - secretMovedTotal;

  // Recurring revenue received (tagged & general), from dated payment records.
  const recurringRevenueIncome = useMemo(() => {
    const projectLinkedPaid = recurringRevenuePayments.filter((rp) => rp.projectId).reduce((a, rp) => a + rp.amount, 0);
    const generalPaid = recurringRevenuePayments.filter((rp) => !rp.projectId).reduce((a, rp) => a + rp.amount, 0);
    return { projectLinkedPaid, generalPaid, total: projectLinkedPaid + generalPaid };
  }, [recurringRevenuePayments]);

  const globalProjectProfit = projectStats.reduce((a, p) => a + p.profit, 0);

  // --- Partners: Suhaib / Mohammed / Hisham / Husain (Founders Partnership Agreement) ---
  // Earned = legacy part + current part, both on COMPANY net cash (income received minus ALL spending).
  //  legacy:  Suhaib & Mohammed, 10% of net cash dated before AGREEMENT_DATE (frozen, kept as is).
  //  current: each founder's 30% x shares/300,000 of net cash dated on/after max(AGREEMENT_DATE, earning_start).
  // A founder earns only once partners.earning_start is set and <= today. Hisham's is left empty until
  // the partners press "Start earning" (Clause 4); until then his 8.5% simply stays in the bank.
  const todayISO = toISODate(new Date());
  const partnerRow = (key) => partners.find((x) => x.partnerName === key) || {};
  const partnerStartOf = (key) => partnerRow(key).vestingStart || null;
  const earningStartOf = (key) => partnerRow(key).earningStart || null;
  const netCash = (pred) => incomeReceived(pred) - expensesPaid(pred);
  const legacyNet = Math.max(0, netCash((d) => typeof d === "string" && d < AGREEMENT_DATE));
  const splitNet = Math.max(0, netCash((d) => typeof d === "string" && d >= AGREEMENT_DATE));
  const splitFor = (key) => {
    const earningStart = earningStartOf(key);
    const active = !!earningStart && earningStart <= todayISO;
    const since = earningStart && earningStart > AGREEMENT_DATE ? earningStart : AGREEMENT_DATE;
    const rate = profitRateOf(key);
    const legacy = LEGACY_PARTNERS.includes(key) ? legacyNet * LEGACY_RATE : 0;
    const current = active ? Math.max(0, netCash((d) => typeof d === "string" && d >= since)) * rate : 0;
    return { earningStart, active, since, rate, legacy, current, earned: legacy + current };
  };
  const globalContractRevenue = projectStats.reduce((a, p) => a + p.contractPayments, 0);
  // Total revenue = all cash received (contract + all recurring paid).
  const globalRevenue = incomeReceived();
  // Total expenses = ALL operating spend (project + recurring + bank spending + budget spending).
  const globalExpenses = expensesPaid();
  // Year-end potential: project contracts + active recurring projected to Dec 31 (informational only).
  const globalPotential =
    projectStats.reduce((a, p) => a + p.totalPotential, 0)
    + recurringRevenue
      .filter((r) => r.active)
      .reduce((a, r) => a + getYearPotentialCount(r.startDate, r.frequency) * r.amount, 0);
  const sumForPartner = (arr, key) => arr.filter((x) => x.partnerName === key).reduce((a, x) => a + x.amount, 0);
  const totalWithdrawn = partnerWithdrawals.reduce((a, w) => a + w.amount, 0);

  // Bank-funded dividend payouts (the salary mechanism)
  const totalDividendsPaid = partnerDividends.reduce((a, d) => a + d.amount, 0);

  // One row per partner, driving every partner-facing UI (Hisham appears once active).
  const PARTNER_META = [
    { key: "suhaib", label: "Suhaib", cardBorder: "border-amber-200/60", iconCls: "bg-amber-100 text-amber-600", dot: "bg-amber-500", tile: "bg-amber-50", statVariant: "partner1" },
    { key: "mohammed", label: "Mohammed", cardBorder: "border-violet-200/60", iconCls: "bg-violet-100 text-violet-600", dot: "bg-violet-500", tile: "bg-violet-50", statVariant: "partner2" },
    { key: "hisham", label: "Hisham", cardBorder: "border-indigo-200/60", iconCls: "bg-indigo-100 text-indigo-600", dot: "bg-indigo-500", tile: "bg-indigo-50", statVariant: "bank" },
    { key: "husain", label: "Husain", cardBorder: "border-sky-200/60", iconCls: "bg-sky-100 text-sky-600", dot: "bg-sky-500", tile: "bg-sky-50", statVariant: "highlight" },
  ];
  const partnerLabel = (k) => PARTNER_META.find((p) => p.key === k)?.label || k;
  // Every founder with their profit-split status (drives the Profit Split card, incl. not-started ones).
  const founderSplit = PARTNER_META.map((m) => ({ ...m, shares: FOUNDER_SHARES[m.key], ...splitFor(m.key) }));
  // Share of net profit that stays in the Company: 70% plus the part of anyone not earning yet.
  const companyKeepRate = 1 - founderSplit.filter((f) => f.active).reduce((a, f) => a + f.rate, 0);
  // Partner balances only list founders who earn (or have earned) a share; Hisham appears once started.
  const partnerFin = founderSplit
    .filter((m) => m.active || m.earned > 0)
    .map((m) => {
      const earned = m.earned;
      const withdrawn = sumForPartner(partnerWithdrawals, m.key);
      const dividends = sumForPartner(partnerDividends, m.key);
      const dividendCount = partnerDividends.filter((d) => d.partnerName === m.key).length;
      return { ...m, earned, withdrawn, dividends, dividendCount, available: earned - withdrawn };
    });

  const budgetStats = budgets.map((b) => {
    const spent = (b.spending || []).reduce((a, s) => a + s.amount, 0);
    return { ...b, spent, remaining: b.allocatedAmount - spent };
  });
  const totalBudgetAllocated = budgetStats.reduce((a, b) => a + b.allocatedAmount, 0);
  const totalBudgetSpent = budgetStats.reduce((a, b) => a + b.spent, 0);

  // Owner distributions — money paid to ourselves (leaves the bank; not an operating cost).
  const totalDistributions = distributions();

  // All operating cash out (excludes owner distributions).
  const operatingOutflow = expensesPaid();
  // Operating net & margin — cash the business made before paying ourselves.
  const operatingNet = globalRevenue - operatingOutflow;
  const globalMargin = globalRevenue > 0 ? (operatingNet / globalRevenue) * 100 : 0;

  const selectedProject = projectStats.find((p) => p.id === selectedProjectId) || null;

  // --- Expiry Alerts (domains + recurring revenue end_date) ---
  // Suppress an alert if a successor exists: another active recurring rev with matching project_id
  // (or matching description for general items) and start_date >= the expiring item's end_date.
  const expiryAlerts = useMemo(() => {
    const alerts = [];

    // Domain expiries — yearly cadence threshold (90d). Suppressed if a domain with same name
    // and a later expiry_date exists (renewal added as a new row), or if the same row's expiry was bumped.
    domains.forEach((d) => {
      const days = daysUntil(d.expiryDate);
      if (days === null || days > 90) return;
      const renewed = domains.some(
        (other) => other.id !== d.id && other.name.toLowerCase() === d.name.toLowerCase() && daysUntil(other.expiryDate) > days,
      );
      if (renewed) return;
      alerts.push({
        kind: "domain",
        id: d.id,
        title: d.name,
        subtitle: d.registrar ? `Registrar: ${d.registrar}` : "Domain expiry",
        date: d.expiryDate,
        days,
        severity: days < 0 ? "overdue" : days <= 30 ? "urgent" : "soon",
      });
    });

    // Recurring revenue with end_date — threshold by frequency
    recurringRevenue.forEach((r) => {
      if (!r.active || !r.endDate) return;
      const days = daysUntil(r.endDate);
      if (days === null) return;
      const threshold = reminderThresholdDays(r.frequency);
      if (days > threshold) return;
      // Successor: another active recurring revenue with same project (or matching description for general)
      // and start_date strictly after this end_date.
      const successor = recurringRevenue.some((other) => {
        if (other.id === r.id || !other.active || !other.startDate) return false;
        const startsAfter = other.startDate > r.endDate;
        if (!startsAfter) return false;
        if (r.projectId) return other.projectId === r.projectId;
        return other.description.trim().toLowerCase() === r.description.trim().toLowerCase();
      });
      if (successor) return;
      alerts.push({
        kind: "recurring",
        id: r.id,
        title: r.description,
        subtitle: `${r.frequency} · ${currency(r.amount)}${r.projectId ? ` · ${projects.find((p) => p.id === r.projectId)?.name || "project"}` : " · general"}`,
        date: r.endDate,
        days,
        severity: days < 0 ? "overdue" : days <= Math.max(7, Math.floor(threshold / 3)) ? "urgent" : "soon",
      });
    });

    return alerts.sort((a, b) => a.days - b.days);
  }, [domains, recurringRevenue, projects]);

  // --- Payment tracking (todo layer — intentionally NOT part of any bank/profit/margin computation) ---
  const paidPeriodsByScheduleItem = useMemo(() => {
    const map = {};
    paymentSchedulePayments.forEach((pp) => {
      (map[pp.paymentScheduleId] ||= new Set()).add(pp.periodDate);
    });
    return map;
  }, [paymentSchedulePayments]);

  // One entry per upcoming obligation: the next unpaid occurrence of each active schedule item,
  // plus each domain's next renewal (its expiry date). Sorted by due date.
  const paymentTimeline = useMemo(() => {
    const entries = [];
    paymentSchedule.forEach((item) => {
      if (!item.active) return;
      const paid = paidPeriodsByScheduleItem[item.id] || new Set();
      const { nextDue } = paymentItemStatus(item, paid);
      if (nextDue) entries.push({ kind: "schedule", id: `s_${item.id}`, item, dueDate: nextDue, days: daysUntil(nextDue) });
    });
    domains.forEach((d) => {
      if (!d.expiryDate) return;
      entries.push({ kind: "domain", id: `d_${d.id}`, domain: d, dueDate: d.expiryDate, days: daysUntil(d.expiryDate) });
    });
    return entries.sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""));
  }, [paymentSchedule, paidPeriodsByScheduleItem, domains]);

  const paymentsBadgeCount = useMemo(
    () => paymentTimeline.filter((e) => e.days !== null && e.days <= 14).length,
    [paymentTimeline],
  );

  // --- CRUD Operations ---
  const addProject = async (name, totalValue) => {
    setLoading(true);
    try {
      await dbAddProject(name, totalValue);
      await refreshData();
      toast.success(`Project "${name}" created`);
      setModal(null);
    } catch (error) {
      toast.error(`Failed to create project: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const editProject = async (id, name, totalValue) => {
    setLoading(true);
    try {
      await dbUpdateProject(id, name, totalValue);
      await refreshData();
      toast.success(`Project "${name}" updated`);
      setModal(null);
    } catch (error) {
      toast.error(`Failed to update project: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const deleteProject = (id, name) => {
    showConfirm("Delete Project", `Are you sure you want to delete "${name}"? All payments and expenses will be permanently removed.`, "Delete", async () => {
      setLoading(true);
      try {
        await dbDeleteProject(id);
        if (selectedProjectId === id) { setSelectedProjectId(null); setView("dashboard"); }
        await refreshData();
        toast.success(`Project "${name}" deleted`);
        setConfirm(null);
      } catch (error) {
        toast.error(`Failed to delete project: ${error.message}`);
      } finally {
        setLoading(false);
      }
    }, true);
  };

  const addPayment = async (projectId, amount, date, note) => {
    setLoading(true);
    try {
      await dbAddPayment(projectId, amount, date, note);
      await refreshData();
      toast.success(`Payment of ${currency(amount)} recorded`);
      setModal(null);
    } catch (error) {
      toast.error(`Failed to record payment: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const deletePayment = (projectId, paymentId, amount) => {
    showConfirm("Delete Payment", `Delete this payment of ${currency(amount)}?`, "Delete", async () => {
      setLoading(true);
      try {
        await dbDeletePayment(projectId, paymentId);
        await refreshData();
        toast.success(`Payment deleted`);
        setConfirm(null);
      } catch (error) {
        toast.error(`Failed to delete payment: ${error.message}`);
      } finally {
        setLoading(false);
      }
    }, true);
  };

  const addExpense = async (projectId, amount, date, description) => {
    setLoading(true);
    try {
      await dbAddExpense(projectId, amount, date, description);
      await refreshData();
      toast.success(`Expense of ${currency(amount)} recorded`);
      setModal(null);
    } catch (error) {
      toast.error(`Failed to record expense: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const deleteExpense = (projectId, expenseId, amount) => {
    showConfirm("Delete Expense", `Delete this expense of ${currency(amount)}?`, "Delete", async () => {
      setLoading(true);
      try {
        await dbDeleteExpense(projectId, expenseId);
        await refreshData();
        toast.success(`Expense deleted`);
        setConfirm(null);
      } catch (error) {
        toast.error(`Failed to delete expense: ${error.message}`);
      } finally {
        setLoading(false);
      }
    }, true);
  };

  const addBankSpending = async (amount, date, description) => {
    setLoading(true);
    try {
      await dbAddBankSpending(amount, date, description);
      await refreshData();
      toast.success(`Bank spending of ${currency(amount)} recorded`);
      setModal(null);
    } catch (error) {
      toast.error(`Failed to record spending: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const deleteBankSpending = (id, amount) => {
    showConfirm("Delete Bank Spending", `Delete this spending of ${currency(amount)}?`, "Delete", async () => {
      setLoading(true);
      try {
        await dbDeleteBankSpending(id);
        await refreshData();
        toast.success(`Spending deleted`);
        setConfirm(null);
      } catch (error) {
        toast.error(`Failed to delete spending: ${error.message}`);
      } finally {
        setLoading(false);
      }
    }, true);
  };

  const addSecretInvestmentSpending = async (amount, date, description) => {
    setLoading(true);
    try {
      await dbAddSecretInvestmentSpending(amount, date, description);
      await refreshData();
      toast.success(`Secret Investment spending of ${currency(amount)} recorded`);
      setModal(null);
    } catch (error) {
      toast.error(`Failed to record spending: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const deleteSecretInvestmentSpending = (id, amount) => {
    showConfirm("Delete Spending", `Delete this spending of ${currency(amount)}?`, "Delete", async () => {
      setLoading(true);
      try {
        await dbDeleteSecretInvestmentSpending(id);
        await refreshData();
        toast.success(`Spending deleted`);
        setConfirm(null);
      } catch (error) {
        toast.error(`Failed to delete spending: ${error.message}`);
      } finally {
        setLoading(false);
      }
    }, true);
  };

  const addSecretInvestmentTransfer = async (year, amount, movedDate, note) => {
    setLoading(true);
    try {
      await dbAddSecretInvestmentTransfer(year, amount, movedDate, note);
      await refreshData();
      toast.success(`${currency(amount)} moved to secret investment for ${year}`);
      setModal(null);
    } catch (error) {
      toast.error(`Failed to record transfer: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const deleteSecretInvestmentTransfer = (id, year, amount) => {
    showConfirm("Undo Transfer", `Undo the ${year} secret-investment transfer of ${currency(amount)}? This returns it to the bank.`, "Undo", async () => {
      setLoading(true);
      try {
        await dbDeleteSecretInvestmentTransfer(id);
        await refreshData();
        toast.success("Transfer undone");
        setConfirm(null);
      } catch (error) {
        toast.error(`Failed to undo transfer: ${error.message}`);
      } finally {
        setLoading(false);
      }
    }, true);
  };

  const addPartnerWithdrawal = async (partnerName, amount, date, note) => {
    setLoading(true);
    try {
      await dbAddPartnerWithdrawal(partnerName, amount, date, note);
      await refreshData();
      toast.success(`Withdrawal of ${currency(amount)} recorded for ${partnerLabel(partnerName)}`);
      setModal(null);
    } catch (error) {
      toast.error(`Failed to record withdrawal: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const deletePartnerWithdrawal = (id, amount) => {
    showConfirm("Delete Withdrawal", `Delete this withdrawal of ${currency(amount)}?`, "Delete", async () => {
      setLoading(true);
      try {
        await dbDeletePartnerWithdrawal(id);
        await refreshData();
        toast.success(`Withdrawal deleted`);
        setConfirm(null);
      } catch (error) {
        toast.error(`Failed to delete withdrawal: ${error.message}`);
      } finally {
        setLoading(false);
      }
    }, true);
  };

  const addBudget = async (name, allocatedAmount, description) => {
    setLoading(true);
    try {
      await dbAddBudget(name, allocatedAmount, description);
      await refreshData();
      toast.success(`Budget "${name}" created`);
      setModal(null);
    } catch (error) {
      toast.error(`Failed to create budget: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const editBudget = async (id, name, allocatedAmount, description) => {
    setLoading(true);
    try {
      await dbUpdateBudget(id, name, allocatedAmount, description);
      await refreshData();
      toast.success(`Budget "${name}" updated`);
      setModal(null);
    } catch (error) {
      toast.error(`Failed to update budget: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const deleteBudget = (id, name) => {
    showConfirm("Delete Budget", `Delete "${name}"? All spending records will be removed.`, "Delete", async () => {
      setLoading(true);
      try {
        await dbDeleteBudget(id);
        await refreshData();
        toast.success(`Budget "${name}" deleted`);
        setConfirm(null);
      } catch (error) {
        toast.error(`Failed to delete budget: ${error.message}`);
      } finally {
        setLoading(false);
      }
    }, true);
  };

  const addBudgetSpending = async (budgetId, amount, date, description) => {
    setLoading(true);
    try {
      await dbAddBudgetSpending(budgetId, amount, date, description);
      await refreshData();
      toast.success(`Spending of ${currency(amount)} recorded`);
      setModal(null);
    } catch (error) {
      toast.error(`Failed to record spending: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const deleteBudgetSpending = (id, amount) => {
    showConfirm("Delete Spending", `Delete this spending of ${currency(amount)}?`, "Delete", async () => {
      setLoading(true);
      try {
        await dbDeleteBudgetSpending(id);
        await refreshData();
        toast.success(`Spending deleted`);
        setConfirm(null);
      } catch (error) {
        toast.error(`Failed to delete spending: ${error.message}`);
      } finally {
        setLoading(false);
      }
    }, true);
  };

  const addRecurringRevenue = async (projectId, amount, frequency, description, startDate, endDate, domainName, domainExpiry) => {
    setLoading(true);
    try {
      const created = await dbAddRecurringRevenue(projectId, amount, frequency, description, startDate, endDate);
      if (domainName && domainExpiry) {
        await dbAddDomain(domainName, domainExpiry, projectId || null, created?.id || null, null, false, null);
      }
      await refreshData();
      toast.success(`Recurring revenue "${description}" added${domainName ? ` (with domain ${domainName})` : ""}`);
      setModal(null);
    } catch (error) {
      toast.error(`Failed to add recurring revenue: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const deleteRecurringRevenue = (id, description) => {
    showConfirm("Delete Recurring Revenue", `Delete "${description}"?`, "Delete", async () => {
      setLoading(true);
      try {
        await dbDeleteRecurringRevenue(id);
        await refreshData();
        toast.success(`Recurring revenue deleted`);
        setConfirm(null);
      } catch (error) {
        toast.error(`Failed to delete: ${error.message}`);
      } finally {
        setLoading(false);
      }
    }, true);
  };

  const toggleRecurringRevenue = async (id, currentActive) => {
    setLoading(true);
    try {
      const item = recurringRevenue.find((r) => r.id === id);
      await dbUpdateRecurringRevenue(id, item.projectId, item.amount, item.frequency, item.description, !currentActive, item.startDate ?? null, item.endDate ?? null);
      await refreshData();
      toast.success(`Recurring revenue ${!currentActive ? "activated" : "paused"}`);
    } catch (error) {
      toast.error(`Failed to update: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const editRecurringRevenue = async (id, amount, frequency, description, startDate, endDate, projectId) => {
    setLoading(true);
    try {
      const item = recurringRevenue.find((r) => r.id === id);
      const resolvedEnd = endDate === undefined ? (item.endDate ?? null) : (endDate || null);
      const resolvedProject = projectId === undefined ? item.projectId : (projectId || null);
      await dbUpdateRecurringRevenue(id, resolvedProject, amount, frequency, description, item.active, startDate || null, resolvedEnd);
      await refreshData();
      toast.success("Recurring revenue updated");
      setModal(null);
    } catch (error) {
      toast.error(`Failed to update: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const addRecurringExpense = async (projectId, amount, frequency, description, startDate, endDate) => {
    setLoading(true);
    try {
      await dbAddRecurringExpense(projectId, amount, frequency, description, startDate, endDate);
      await refreshData();
      toast.success(`Recurring expense "${description}" added`);
      setModal(null);
    } catch (error) {
      toast.error(`Failed to add recurring expense: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const deleteRecurringExpense = (id, description) => {
    showConfirm("Delete Recurring Expense", `Delete "${description}"?`, "Delete", async () => {
      setLoading(true);
      try {
        await dbDeleteRecurringExpense(id);
        await refreshData();
        toast.success(`Recurring expense deleted`);
        setConfirm(null);
      } catch (error) {
        toast.error(`Failed to delete: ${error.message}`);
      } finally {
        setLoading(false);
      }
    }, true);
  };

  const toggleRecurringExpense = async (id, currentActive) => {
    setLoading(true);
    try {
      const item = recurringExpenses.find((r) => r.id === id);
      await dbUpdateRecurringExpense(id, item.projectId, item.amount, item.frequency, item.description, !currentActive, item.startDate ?? null, item.endDate ?? null);
      await refreshData();
      toast.success(`Recurring expense ${!currentActive ? "activated" : "paused"}`);
    } catch (error) {
      toast.error(`Failed to update: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const editRecurringExpense = async (id, amount, frequency, description, startDate, endDate, projectId) => {
    setLoading(true);
    try {
      const item = recurringExpenses.find((r) => r.id === id);
      const resolvedEnd = endDate === undefined ? (item.endDate ?? null) : (endDate || null);
      const resolvedProject = projectId === undefined ? item.projectId : (projectId || null);
      await dbUpdateRecurringExpense(id, resolvedProject, amount, frequency, description, item.active, startDate || null, resolvedEnd);
      await refreshData();
      toast.success("Recurring expense updated");
      setModal(null);
    } catch (error) {
      toast.error(`Failed to update: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // --- Partner Dividends (bank-funded payouts) ---
  const addPartnerDividend = async (partnerName, amount, date, note) => {
    setLoading(true);
    try {
      await dbAddPartnerDividend(partnerName, amount, date, note);
      await refreshData();
      toast.success(`Dividend of ${currency(amount)} paid to ${partnerLabel(partnerName)}`);
      setModal(null);
    } catch (error) {
      toast.error(`Failed to record dividend: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const deletePartnerDividend = (id, amount) => {
    showConfirm("Delete Dividend", `Delete this dividend of ${currency(amount)}?`, "Delete", async () => {
      setLoading(true);
      try {
        await dbDeletePartnerDividend(id);
        await refreshData();
        toast.success("Dividend deleted");
        setConfirm(null);
      } catch (error) {
        toast.error(`Failed to delete dividend: ${error.message}`);
      } finally {
        setLoading(false);
      }
    }, true);
  };

  // --- Vesting: set/change/clear a partner's start date ---
  const setVestingStart = async (partnerName, startDate) => {
    if (!guardWrite()) return;
    setLoading(true);
    try {
      await dbSetPartnerVestingStart(partnerName, startDate);
      await refreshData();
      toast.success(startDate ? `${partnerLabel(partnerName)}'s vesting starts ${formatDate(startDate)}` : `${partnerLabel(partnerName)}'s vesting start cleared`);
      setModal(null);
    } catch (error) {
      toast.error(`Failed to update vesting: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Founders Agreement: start (or stop) a founder's profit-share earning. Only profit dated on or
  // after the start date counts; before that their part stays in the bank.
  const setEarningStart = async (partnerName, startDate) => {
    if (!guardWrite()) return;
    setLoading(true);
    try {
      await dbSetPartnerEarningStart(partnerName, startDate);
      await refreshData();
      toast.success(startDate ? `${partnerLabel(partnerName)} earns their profit share from ${formatDate(startDate)}` : `${partnerLabel(partnerName)}'s profit share stopped`);
      setModal(null);
      setConfirm(null);
    } catch (error) {
      toast.error(`Failed to update earning start: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };
  const startEarningModal = (f) => setModal({
    title: `Start earning: ${f.label}`,
    fields: [{ name: "startDate", label: "Earns from (only profit on or after this date counts)", type: "date", default: f.earningStart || todayISO, required: true }],
    onSubmit: (v) => setEarningStart(f.key, v.startDate),
  });
  const stopEarning = (f) => showConfirm("Stop earning", `Clear ${f.label}'s earning start? Their ${pctLabel(f.rate)} goes back to staying in the bank. Nothing already paid out changes.`, "Clear", () => setEarningStart(f.key, null), true);

  const clearVestingStart = (partnerName) => {
    showConfirm("Clear Start Date", `Remove ${partnerLabel(partnerName)}'s vesting start date? Vesting resets to "not started".`, "Clear", async () => {
      setLoading(true);
      try {
        await dbSetPartnerVestingStart(partnerName, null);
        await refreshData();
        toast.success("Vesting start cleared");
        setConfirm(null);
      } catch (error) {
        toast.error(`Failed: ${error.message}`);
      } finally {
        setLoading(false);
      }
    }, true);
  };

  // --- Domains ---
  const addDomain = async (name, expiryDate, projectId, recurringRevenueId, registrar, autoRenew, notes, renewalCost) => {
    setLoading(true);
    try {
      await dbAddDomain(name, expiryDate, projectId, recurringRevenueId, registrar, autoRenew, notes, renewalCost);
      await refreshData();
      toast.success(`Domain "${name}" added`);
      setModal(null);
    } catch (error) {
      toast.error(`Failed to add domain: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const editDomain = async (id, name, expiryDate, projectId, recurringRevenueId, registrar, autoRenew, notes, renewalCost) => {
    setLoading(true);
    try {
      await dbUpdateDomain(id, name, expiryDate, projectId, recurringRevenueId, registrar, autoRenew, notes, renewalCost);
      await refreshData();
      toast.success(`Domain "${name}" updated`);
      setModal(null);
    } catch (error) {
      toast.error(`Failed to update domain: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const deleteDomain = (id, name) => {
    showConfirm("Delete Domain", `Delete domain "${name}"?`, "Delete", async () => {
      setLoading(true);
      try {
        await dbDeleteDomain(id);
        await refreshData();
        toast.success("Domain deleted");
        setConfirm(null);
      } catch (error) {
        toast.error(`Failed to delete domain: ${error.message}`);
      } finally {
        setLoading(false);
      }
    }, true);
  };

  const toggleRecurringRevPayment = async (recurringItem, periodDate, existingPayment) => {
    if (!guardWrite()) return;
    setLoading(true);
    try {
      if (existingPayment) {
        await dbDeleteRecurringRevenuePayment(existingPayment.id);
        toast.success(`${formatPeriodLabel(periodDate, recurringItem.frequency)} marked as unpaid`);
      } else {
        await dbAddRecurringRevenuePayment(recurringItem.id, recurringItem.projectId, periodDate, recurringItem.amount);
        toast.success(`${formatPeriodLabel(periodDate, recurringItem.frequency)} marked as paid`);
      }
      await refreshData();
    } catch (error) {
      toast.error(`Failed to update: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const toggleRecurringExpPayment = async (recurringItem, periodDate, existingPayment) => {
    if (!guardWrite()) return;
    setLoading(true);
    try {
      if (existingPayment) {
        await dbDeleteRecurringExpensePayment(existingPayment.id);
        toast.success(`${formatPeriodLabel(periodDate, recurringItem.frequency)} marked as unpaid`);
      } else {
        await dbAddRecurringExpensePayment(recurringItem.id, recurringItem.projectId, periodDate, recurringItem.amount);
        toast.success(`${formatPeriodLabel(periodDate, recurringItem.frequency)} marked as paid`);
      }
      await refreshData();
    } catch (error) {
      toast.error(`Failed to update: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // --- Payment tracking CRUD (tracking-only) ---
  const addPaymentItem = async (direction, category, name, amount, frequency, startDate, endDate, projectId, notes) => {
    setLoading(true);
    try {
      await dbAddPaymentSchedule(direction, category, name, amount, frequency, startDate, endDate, projectId, notes);
      await refreshData();
      toast.success(`"${name}" added to tracking`);
      setModal(null);
    } catch (error) {
      toast.error(`Failed to add: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const editPaymentItem = async (id, direction, category, name, amount, frequency, startDate, endDate, projectId, active, notes) => {
    setLoading(true);
    try {
      await dbUpdatePaymentSchedule(id, direction, category, name, amount, frequency, startDate, endDate, projectId, active, notes);
      await refreshData();
      toast.success(`"${name}" updated`);
      setModal(null);
    } catch (error) {
      toast.error(`Failed to update: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const setPaymentItemActive = (item) => {
    const closing = item.active;
    showConfirm(
      closing ? "Close / End Item" : "Reopen Item",
      closing
        ? `Stop tracking "${item.name}"? It will no longer show upcoming dues or trigger reminders. You can reopen it later.`
        : `Reopen "${item.name}" and resume upcoming dues?`,
      closing ? "Close" : "Reopen",
      async () => {
        setLoading(true);
        try {
          await dbSetPaymentScheduleActive(item.id, !item.active);
          await refreshData();
          toast.success(closing ? `"${item.name}" closed` : `"${item.name}" reopened`);
          setConfirm(null);
        } catch (error) {
          toast.error(`Failed: ${error.message}`);
        } finally {
          setLoading(false);
        }
      },
      false,
    );
  };

  const deletePaymentItem = (id, name) => {
    showConfirm("Delete Item", `Permanently delete "${name}" and its payment history? This can't be undone.`, "Delete", async () => {
      setLoading(true);
      try {
        await dbDeletePaymentSchedule(id);
        await refreshData();
        toast.success("Item deleted");
        setConfirm(null);
      } catch (error) {
        toast.error(`Failed to delete: ${error.message}`);
      } finally {
        setLoading(false);
      }
    }, true);
  };

  const togglePaymentPaid = async (item, periodDate, existingPayment) => {
    if (!guardWrite()) return;
    setLoading(true);
    try {
      if (existingPayment) {
        await dbDeletePaymentSchedulePayment(existingPayment.id);
        toast.success(`${formatDate(periodDate)} marked unpaid`);
      } else {
        // Freeze this occurrence's amount so editing the item's future amount never rewrites it.
        await dbAddPaymentSchedulePayment(item.id, periodDate, toISODate(new Date()), null, item.amount);
        toast.success(`${formatDate(periodDate)} marked paid`);
      }
      await refreshData();
    } catch (error) {
      toast.error(`Failed to update: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Edit the going-forward expected amount for a tracking item (affects only unpaid/future
  // occurrences — already-paid occurrences keep their own frozen amount).
  const setPaymentItemAmount = async (id, amount) => {
    if (!guardWrite()) return;
    setLoading(true);
    try {
      await dbSetPaymentScheduleAmount(id, amount);
      await refreshData();
      toast.success(`Amount updated to ${currency(amount)}`);
      setModal(null);
    } catch (error) {
      toast.error(`Failed to update amount: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Bulk "catch up": mark every occurrence on/before `throughISO` paid (skipping already-paid).
  const markPaidThrough = async (item, occurrences, throughISO) => {
    if (!guardWrite()) return;
    const paid = paidPeriodsByScheduleItem[item.id] || new Set();
    const toMark = occurrences.filter((o) => o <= throughISO && !paid.has(o));
    if (!toMark.length) { toast.info("Already up to date."); return; }
    setLoading(true);
    try {
      for (const o of toMark) await dbAddPaymentSchedulePayment(item.id, o, toISODate(new Date()), null, item.amount);
      await refreshData();
      toast.success(`Marked ${toMark.length} period${toMark.length !== 1 ? "s" : ""} paid`);
    } catch (error) {
      toast.error(`Failed: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Delete every paid record for an item (used to reset, or to clear orphaned records).
  const clearPayments = (item, rows, label) => {
    if (!rows.length) { toast.info("Nothing to clear."); return; }
    showConfirm(label || "Clear payments", `Unmark ${rows.length} paid period${rows.length !== 1 ? "s" : ""} for "${item.name}"?`, "Clear", async () => {
      setLoading(true);
      try {
        for (const r of rows) await dbDeletePaymentSchedulePayment(r.id);
        await refreshData();
        toast.success("Cleared");
        setConfirm(null);
      } catch (error) {
        toast.error(`Failed: ${error.message}`);
      } finally {
        setLoading(false);
      }
    }, true);
  };

  // Renewing a domain = mark its renewal "paid": bump expiry by one year.
  const renewDomain = async (d) => {
    if (!guardWrite()) return;
    const cur = new Date(d.expiryDate + "T00:00:00");
    const next = toISODate(new Date(cur.getFullYear() + 1, cur.getMonth(), cur.getDate()));
    setLoading(true);
    try {
      await dbUpdateDomain(d.id, d.name, next, d.projectId, d.recurringRevenueId, d.registrar, d.autoRenew, d.notes, d.renewalCost);
      await refreshData();
      toast.success(`${d.name} renewed → ${formatDate(next)}`);
    } catch (error) {
      toast.error(`Failed to renew: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const openProject = (id) => { setSelectedProjectId(id); setView("project"); };

  // --- Modal Form with Validation ---
  function ModalForm({ title, fields, onSubmit, onClose }) {
    const [values, setValues] = useState(() => {
      const v = {};
      fields.forEach((f) => { v[f.name] = f.default || ""; });
      return v;
    });
    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});

    const set = (name, val) => {
      const normalized = val === "__none__" ? "" : val;
      setValues((v) => ({ ...v, [name]: normalized }));
      if (errors[name]) setErrors((e) => ({ ...e, [name]: null }));
    };

    const validate = () => {
      const errs = {};
      fields.forEach((f) => {
        if (f.required && !values[f.name] && values[f.name] !== "0") {
          errs[f.name] = `${f.label} is required`;
        }
        if (f.type === "number" && values[f.name] !== "" && values[f.name] !== undefined) {
          const num = parseFloat(values[f.name]);
          if (isNaN(num)) errs[f.name] = "Must be a number";
          else if (f.allowZero ? num < 0 : num <= 0) {
            errs[f.name] = f.allowZero ? "Must be 0 or greater" : "Must be a positive number";
          }
        }
      });
      return errs;
    };

    const handleSubmit = (e) => {
      e.preventDefault();
      if (!guardWrite()) return;
      const errs = validate();
      if (Object.keys(errs).length > 0) {
        setErrors(errs);
        setTouched(Object.fromEntries(fields.map((f) => [f.name, true])));
        return;
      }
      onSubmit(values);
    };

    const handleBlur = (name) => {
      setTouched((t) => ({ ...t, [name]: true }));
      const errs = validate();
      if (errs[name]) setErrors((e) => ({ ...e, [name]: errs[name] }));
    };

    const submitLabel = title.startsWith("Edit") ? "Update" : title.startsWith("Spend") || title.startsWith("Add Spending") ? "Record" : title.startsWith("Withdraw") ? "Withdraw" : "Add";

    return (
      <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>Fill in the details below. All required fields are marked.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            {fields.map((f) => (
              <div key={f.name} className="space-y-2">
                <Label htmlFor={f.name} className="flex items-center gap-1">
                  {f.label}
                  {f.required && <span className="text-red-500">*</span>}
                </Label>
                {f.type === "select" ? (
                  <Select value={values[f.name]} onValueChange={(val) => set(f.name, val)}>
                    <SelectTrigger className={cn("w-full", errors[f.name] && touched[f.name] && "border-red-500 ring-red-500/20 ring-2")}>
                      <SelectValue placeholder={f.placeholder || "Select..."} />
                    </SelectTrigger>
                    <SelectContent>
                      {f.placeholder && <SelectItem value="__none__">{f.placeholder}</SelectItem>}
                      {(f.options || []).map((opt) => {
                        if (typeof opt === "object") return <SelectItem key={opt.id} value={opt.id}>{opt.name}</SelectItem>;
                        return <SelectItem key={opt} value={opt}>{opt.charAt(0).toUpperCase() + opt.slice(1)}</SelectItem>;
                      })}
                    </SelectContent>
                  </Select>
                ) : f.type === "checkbox" ? (
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      id={f.name}
                      type="checkbox"
                      checked={values[f.name] === true || values[f.name] === "true"}
                      onChange={(e) => set(f.name, e.target.checked)}
                      className="h-4 w-4 rounded border-input"
                    />
                    <span className="text-muted-foreground">{f.checkboxLabel || "Enabled"}</span>
                  </label>
                ) : (
                  <Input
                    id={f.name}
                    type={f.type || "text"}
                    value={values[f.name]}
                    onChange={(e) => set(f.name, e.target.value)}
                    onBlur={() => handleBlur(f.name)}
                    placeholder={f.placeholder}
                    step={f.type === "number" ? "0.001" : undefined}
                    min={f.type === "number" && f.allowZero ? 0 : undefined}
                    className={cn(errors[f.name] && touched[f.name] && "border-red-500 ring-red-500/20 ring-2")}
                  />
                )}
                {errors[f.name] && touched[f.name] && (
                  <p className="text-xs text-red-500 flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3" /> {errors[f.name]}
                  </p>
                )}
              </div>
            ))}
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {loading ? "Processing..." : submitLabel}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    );
  }

  // --- Navigation ---
  const navItems = [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { key: "projects", label: "Projects", icon: FolderKanban, count: projects.length },
    { key: "bank", label: "Bank Savings", icon: Landmark },
    { key: "budgets", label: "Budgets", icon: Target, count: budgets.length },
    { key: "recurring", label: "Recurring", icon: Repeat },
    { key: "payments", label: "Payments", icon: CalendarClock, count: paymentsBadgeCount },
    { key: "reports", label: "Reports", icon: FileBarChart },
    { key: "vesting", label: "Vesting", icon: Hourglass },
    { key: "networth", label: "Net Worth", icon: Gem },
    { key: "secretInvestment", label: "Secret Investment", icon: PiggyBank },
    ...(isAdmin ? [{ key: "admin", label: "Admin", icon: ShieldCheck }] : []),
  ];

  function SidebarContent() {
    return (
      <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
        <div className="flex items-center gap-3 border-b border-sidebar-border px-5 py-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-violet-500 text-lg font-extrabold text-white">
            R
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight">RAL Finance</h2>
            <p className="text-xs text-sidebar-foreground/50">Project Tracker</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-widest text-sidebar-foreground/30">Menu</p>
          {navItems.map((n) => (
            <button
              key={n.key}
              onClick={() => { setView(n.key); setSidebarOpen(false); }}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                view === n.key || (n.key === "projects" && view === "project")
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/60 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              )}
            >
              <n.icon className="h-[18px] w-[18px]" />
              <span className="flex-1 text-left">{n.label}</span>
              {n.count > 0 && (
                <span className="rounded-full bg-sidebar-foreground/10 px-2 py-0.5 text-[11px] font-semibold">{n.count}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="border-t border-sidebar-border p-4 space-y-3">
          <div className="rounded-lg bg-sidebar-accent/50 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-sidebar-foreground/50">Total in Bank</span>
              <Landmark className="h-3.5 w-3.5 text-sidebar-foreground/40" />
            </div>
            <p className={cn("text-sm font-bold tabular-nums", bankBalance >= 0 ? "text-emerald-400" : "text-red-400")}>
              {currency(bankBalance)}
            </p>
            <div className="flex items-center justify-between border-t border-sidebar-border/60 pt-2">
              <span className="text-[11px] font-medium text-sidebar-foreground/50">Year Potential</span>
              <span className="text-xs font-semibold tabular-nums text-sidebar-foreground/70">{currency(globalPotential)}</span>
            </div>
          </div>
          <Separator className="bg-sidebar-border" />
          <div className="space-y-1">
            <p className="text-[11px] text-sidebar-foreground/40">Signed in as</p>
            <p className="text-xs font-medium truncate">{user?.email || "user"}</p>
          </div>
          <Button variant="outline" size="sm" className="w-full bg-sidebar-accent/50 border-sidebar-border text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent" onClick={signOut}>
            <LogOut className="mr-2 h-3.5 w-3.5" /> Sign Out
          </Button>
        </div>
      </div>
    );
  }

  // ==================== VIEWS ====================

  // --- Expiry Alerts Banner ---
  function ExpiryAlertsBanner({ alerts }) {
    return (
      <Card className="border-amber-300/70 bg-gradient-to-br from-amber-50 to-orange-50">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-200 text-amber-700">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base">Upcoming Expiries</CardTitle>
                <CardDescription>{alerts.length} item{alerts.length !== 1 ? "s" : ""} need{alerts.length === 1 ? "s" : ""} renewal · adding a successor dismisses the alert</CardDescription>
              </div>
            </div>
            <Button size="sm" variant="outline" onClick={() => setView("domains")}>
              <Globe className="mr-1.5 h-3.5 w-3.5" /> Manage Domains
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {alerts.map((a) => {
              const sevColor =
                a.severity === "overdue" ? "border-red-300 bg-red-50" :
                a.severity === "urgent" ? "border-orange-300 bg-orange-50" :
                "border-amber-200 bg-amber-50";
              const sevText =
                a.severity === "overdue" ? "text-red-700" :
                a.severity === "urgent" ? "text-orange-700" :
                "text-amber-700";
              return (
                <div key={`${a.kind}-${a.id}`} className={cn("rounded-lg border p-3 space-y-1.5", sevColor)}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {a.kind === "domain" ? <Globe className="h-3.5 w-3.5 text-muted-foreground" /> : <Repeat className="h-3.5 w-3.5 text-muted-foreground" />}
                      <p className="font-semibold text-sm truncate">{a.title}</p>
                    </div>
                    <Badge className={cn("text-[10px]", sevColor, sevText)}>{formatExpiryDistance(a.days)}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{a.subtitle}</p>
                  <p className="text-xs"><span className="text-muted-foreground">Expires </span><span className="font-medium">{formatDate(a.date)}</span></p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    );
  }

  // --- Dashboard ---
  function AdminView() {
    const [adminTab, setAdminTab] = useState("users");
    const [users, setUsers] = useState([]);
    const [audit, setAudit] = useState([]);
    const [auditTable, setAuditTable] = useState("");
    const [expandedAudit, setExpandedAudit] = useState(null);
    const [snapshots, setSnapshots] = useState([]);
    const [backupBusy, setBackupBusy] = useState(false);
    const [restoreId, setRestoreId] = useState(null);
    const [otpSent, setOtpSent] = useState(false);
    const [otpCode, setOtpCode] = useState("");
    const [usage, setUsage] = useState(null);
    const [usageBusy, setUsageBusy] = useState(false);

    const loadUsers = async () => { try { setUsers(await dbFetchAppUsers()); } catch (e) { toast.error(`Load users failed: ${e.message}`); } };
    const loadAudit = async (table = auditTable) => { try { setAudit(await dbFetchAuditLog({ limit: 200, table: table || null })); } catch (e) { toast.error(`Load audit failed: ${e.message}`); } };
    const loadSnapshots = async () => { try { setSnapshots(await dbFetchSnapshots()); } catch (e) { toast.error(`Load backups failed: ${e.message}`); } };
    const loadUsage = async (showError = false) => { setUsageBusy(true); try { setUsage(await dbFetchResendUsage()); } catch (e) { console.error("email usage:", e); if (showError) toast.error(`Email usage: ${e.message}`); } finally { setUsageBusy(false); } };
    useEffect(() => { loadUsers(); loadAudit(""); loadSnapshots(); loadUsage(); /* eslint-disable-next-line */ }, []);

    const backupNow = async () => {
      setBackupBusy(true);
      try { await dbTakeSnapshotNow(); await loadSnapshots(); toast.success("Backup created"); }
      catch (e) { toast.error(`Backup failed: ${e.message}`); } finally { setBackupBusy(false); }
    };
    const exportSnapshot = async (id) => {
      try {
        const s = await dbFetchSnapshotData(id);
        const blob = new Blob([JSON.stringify(s.data, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `ral-finance-backup-${(s.created_at || "").slice(0, 10)}-${id}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
      } catch (e) { toast.error(`Export failed: ${e.message}`); }
    };
    const sendRestoreOtp = async () => {
      try { await dbRequestRestoreOtp(); setOtpSent(true); toast.success("Confirmation code sent to revenueautomationlab@gmail.com"); }
      catch (e) { toast.error(`Couldn't send code: ${e.message}`); }
    };
    const confirmRestore = async () => {
      setBackupBusy(true);
      try {
        await dbRestoreSnapshot(restoreId, otpCode.trim());
        toast.success("Database restored from backup");
        setRestoreId(null); setOtpSent(false); setOtpCode("");
        await refreshData(); await loadSnapshots();
      } catch (e) { toast.error(`Restore failed: ${e.message}`); } finally { setBackupBusy(false); }
    };
    const snapTotal = (rc) => Object.values(rc || {}).reduce((a, n) => a + (Number(n) || 0), 0);

    const onboard = () => setModal({
      title: "Onboard User",
      fields: [
        { name: "email", label: "Google email (must be @gmail.com)", placeholder: "person@gmail.com", required: true },
        { name: "role", label: "Role", type: "select", options: [{ id: "reader", name: "Reader — view only" }, { id: "full", name: "Full — edit & delete" }, { id: "admin", name: "Admin — full + manage users" }], default: "reader", required: true },
      ],
      onSubmit: async (v) => {
        const email = (v.email || "").toLowerCase().trim();
        if (!/^[^@\s]+@gmail\.com$/.test(email)) { toast.error("Must be a valid @gmail.com address"); return; }
        try {
          await dbAddAppUser(email, v.role, user?.email);
          await loadUsers();
          setModal(null);
          try {
            await dbInviteUser(email, v.role);
            toast.success(`${email} onboarded as ${v.role} — invite email sent`);
          } catch (mailErr) {
            toast.success(`${email} onboarded as ${v.role}`);
            toast.error(`Invite email failed: ${mailErr.message}`);
          }
        } catch (e) { toast.error(`Failed: ${e.message}`); }
      },
    });

    const setUserRole = async (email, role) => { try { await dbUpdateAppUser(email, { role }); await loadUsers(); toast.success(`${email} → ${role}`); } catch (e) { toast.error(e.message); } };
    const setUserStatus = async (email, status) => { try { await dbUpdateAppUser(email, { status }); await loadUsers(); toast.success(`${email} ${status}`); } catch (e) { toast.error(e.message); } };
    const removeUser = (email) => showConfirm("Remove User", `Remove ${email}? They'll lose access immediately.`, "Remove", async () => {
      try { await dbDeleteAppUser(email); await loadUsers(); toast.success("User removed"); setConfirm(null); } catch (e) { toast.error(e.message); }
    }, true);

    const revertEntry = (entry) => showConfirm(
      "Revert this change",
      `Undo the ${entry.action} on ${entry.tableName} (${formatDate(entry.changedAt?.slice(0, 10))})? This restores the previous state and is itself logged.`,
      "Revert",
      async () => { try { await dbApplyAuditRevert(entry); await loadAudit(); await refreshData(); toast.success("Change reverted"); setConfirm(null); } catch (e) { toast.error(`Revert failed: ${e.message}`); } },
    );

    const actionBadge = (a) => a === "INSERT" ? "bg-emerald-100 text-emerald-700" : a === "DELETE" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700";
    const changedFields = (e) => {
      if (e.action !== "UPDATE" || !e.oldData || !e.newData) return [];
      return Object.keys(e.newData).filter((k) => JSON.stringify(e.oldData[k]) !== JSON.stringify(e.newData[k]));
    };
    const auditTables = ["", "projects", "payments", "expenses", "bank_spending", "secret_investment_spending", "secret_investment_transfers", "partners", "partner_withdrawals", "partner_dividends", "budgets", "budget_spending", "recurring_revenue", "recurring_expenses", "recurring_revenue_payments", "recurring_expense_payments", "domains", "payment_schedule", "payment_schedule_payments", "app_users"];

    return (
      <div className="animate-fade-in-up space-y-6">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight"><ShieldCheck className="h-6 w-6 text-primary" /> Admin</h1>
          <p className="text-sm text-muted-foreground">Manage who can access the system, review every change, and revert mistakes. Visible only to {user?.email}.</p>
        </div>

        {/* Email quota (Resend) */}
        <Card>
          <CardContent className="p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Email quota — Resend</p>
                <p className="text-xs text-muted-foreground">{usage?.updatedAt ? `As of ${new Date(usage.updatedAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : "Updates whenever an email is sent"}</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => loadUsage(true)} disabled={usageBusy}>{usageBusy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <RotateCcw className="mr-1.5 h-4 w-4" />} Refresh</Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[{ label: "Today", used: usage?.dailyUsed, limit: usage?.dailyLimit, rem: usage?.dailyRemaining }, { label: "This month", used: usage?.monthlyUsed, limit: usage?.monthlyLimit, rem: usage?.monthlyRemaining }].map((q) => {
                const pct = q.used != null && q.limit ? Math.min(100, Math.round((q.used / q.limit) * 100)) : 0;
                const danger = pct >= 90, warn = pct >= 70;
                return (
                  <div key={q.label} className="rounded-lg border p-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs font-medium text-muted-foreground">{q.label}</span>
                      <span className="text-sm font-semibold tabular-nums">{q.used != null ? `${q.used} / ${q.limit}` : `— / ${q.limit ?? "?"}`}</span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full", danger ? "bg-red-500" : warn ? "bg-amber-500" : "bg-emerald-500")} style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">{q.rem != null ? `${q.rem} remaining` : "Send an email to populate"}</p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Tabs value={adminTab} onValueChange={setAdminTab}>
          <TabsList>
            <TabsTrigger value="users">Users &amp; Roles</TabsTrigger>
            <TabsTrigger value="audit">Audit Log</TabsTrigger>
            <TabsTrigger value="backups">Backups &amp; Restore</TabsTrigger>
          </TabsList>

          {/* USERS */}
          <TabsContent value="users" className="mt-4">
            <Card>
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-4">
                <div><CardTitle className="text-base">Team access</CardTitle><CardDescription>Onboard Google accounts and set their role</CardDescription></div>
                <Button size="sm" onClick={onboard}><UserPlus className="mr-1.5 h-4 w-4" /> Onboard user</Button>
              </CardHeader>
              <CardContent>
                <div className="rounded-lg border overflow-x-auto">
                  <Table>
                    <TableHeader><TableRow className="bg-muted/50">
                      <TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead>Added</TableHead><TableHead className="w-44" />
                    </TableRow></TableHeader>
                    <TableBody>
                      <TableRow>
                        <TableCell className="font-medium flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-primary" />{user?.email}</TableCell>
                        <TableCell><Badge className="bg-primary/10 text-primary hover:bg-primary/10">admin</Badge></TableCell>
                        <TableCell><Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">active</Badge></TableCell>
                        <TableCell className="text-muted-foreground">—</TableCell>
                        <TableCell className="text-xs text-muted-foreground">owner</TableCell>
                      </TableRow>
                      {users.map((u) => (
                        <TableRow key={u.email}>
                          <TableCell className="font-medium">{u.email}</TableCell>
                          <TableCell>
                            <Select value={u.role} onValueChange={(v) => setUserRole(u.email, v)}>
                              <SelectTrigger size="sm" className="w-28"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="reader">Reader</SelectItem>
                                <SelectItem value="full">Full</SelectItem>
                                <SelectItem value="admin">Admin</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell>
                            <Badge className={cn("hover:opacity-100", u.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground")}>{u.status}</Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground text-xs tabular-nums">{u.createdAt ? formatDate(u.createdAt.slice(0, 10)) : "—"}</TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <Button variant="ghost" size="sm" className="h-8" onClick={() => setUserStatus(u.email, u.status === "active" ? "disabled" : "active")}>{u.status === "active" ? "Disable" : "Enable"}</Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-600" onClick={() => removeUser(u.email)}><Trash2 className="h-3.5 w-3.5" /></Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      {users.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">No users onboarded yet. Click “Onboard user”.</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </div>
                <p className="mt-3 text-xs text-muted-foreground"><b>Reader</b> can view everything. <b>Full</b> can add, edit and delete. Roles are enforced by the database (RLS), not just the UI.</p>
              </CardContent>
            </Card>
          </TabsContent>

          {/* AUDIT */}
          <TabsContent value="audit" className="mt-4">
            <Card>
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-4">
                <div><CardTitle className="text-base">Audit log</CardTitle><CardDescription>Every change, who made it, and one-click revert</CardDescription></div>
                <div className="flex items-center gap-2">
                  <select value={auditTable} onChange={(e) => { setAuditTable(e.target.value); loadAudit(e.target.value); }} className="rounded-md border bg-card px-2 py-1.5 text-xs">
                    {auditTables.map((t) => <option key={t} value={t}>{t === "" ? "All tables" : t}</option>)}
                  </select>
                  <Button size="sm" variant="outline" onClick={() => loadAudit()}><RotateCcw className="mr-1 h-3.5 w-3.5" /> Refresh</Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="rounded-lg border overflow-x-auto">
                  <Table>
                    <TableHeader><TableRow className="bg-muted/50">
                      <TableHead>When</TableHead><TableHead>Who</TableHead><TableHead>Action</TableHead><TableHead>Table</TableHead><TableHead>Change</TableHead><TableHead className="w-28" />
                    </TableRow></TableHeader>
                    <TableBody>
                      {audit.map((e) => {
                        const fields = changedFields(e);
                        const open = expandedAudit === e.id;
                        return (
                          <React.Fragment key={e.id}>
                            <TableRow className={cn(e.revertedAt && "opacity-50")}>
                              <TableCell className="text-xs tabular-nums whitespace-nowrap">{e.changedAt ? new Date(e.changedAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—"}</TableCell>
                              <TableCell className="text-xs truncate max-w-[140px]">{e.actorEmail || "—"}</TableCell>
                              <TableCell><Badge className={cn("text-[10px]", actionBadge(e.action))}>{e.action}</Badge></TableCell>
                              <TableCell className="text-xs">{e.tableName}</TableCell>
                              <TableCell className="text-xs text-muted-foreground">
                                {e.action === "UPDATE" ? `${fields.length} field${fields.length !== 1 ? "s" : ""}` : e.action === "DELETE" ? "row deleted" : "row created"}
                                {" · "}<button className="underline" onClick={() => setExpandedAudit(open ? null : e.id)}>{open ? "hide" : "details"}</button>
                              </TableCell>
                              <TableCell>
                                {e.revertedAt
                                  ? <span className="text-[11px] text-muted-foreground">reverted</span>
                                  : <Button size="sm" variant="outline" className="h-7" onClick={() => revertEntry(e)}><RotateCcw className="mr-1 h-3 w-3" /> Revert</Button>}
                              </TableCell>
                            </TableRow>
                            {open && (
                              <TableRow><TableCell colSpan={6} className="bg-muted/30">
                                <pre className="max-h-64 overflow-auto text-[11px] leading-relaxed">{JSON.stringify({ old: e.oldData, new: e.newData }, null, 2)}</pre>
                              </TableCell></TableRow>
                            )}
                          </React.Fragment>
                        );
                      })}
                      {audit.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">No changes logged yet.</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">Showing the latest {audit.length} entries. Revert restores a single change and is itself logged.</p>
              </CardContent>
            </Card>
          </TabsContent>

          {/* BACKUPS */}
          <TabsContent value="backups" className="mt-4">
            <Card>
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-4">
                <div><CardTitle className="text-base">Backups &amp; restore</CardTitle><CardDescription>Daily snapshots (last 30 kept) · OTP-gated restore</CardDescription></div>
                <Button size="sm" onClick={backupNow} disabled={backupBusy}>{backupBusy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <History className="mr-1.5 h-4 w-4" />} Back up now</Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Backup status: automatic schedule + most recent backup */}
                <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-3">
                  <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", snapshots.length ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600")}>
                    <History className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-medium">Automatic backup — daily at 08:00 (Asia/Bahrain), last 30 kept</p>
                    {snapshots.length ? (
                      <p className="text-xs text-muted-foreground">
                        Latest: <b>{new Date(snapshots[0].createdAt).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</b>
                        {" · "}{snapshots[0].createdBy?.startsWith("cron") ? "automatic" : (snapshots[0].createdBy?.startsWith("pre-restore") ? "pre-restore safety" : `manual (${snapshots[0].createdBy})`)}
                        {" · "}{snapTotal(snapshots[0].rowCounts)} rows · {snapshots.length} total
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground">No backup yet — the first runs at 8am, or click “Back up now”.</p>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>For everyday mistakes, prefer the <b>Audit Log</b> (revert a change / restore a deleted row while keeping later data). A full <b>Restore</b> below replaces all current data with the snapshot — a safety backup is taken automatically first, and it needs a code emailed to {user?.email}.</span>
                </div>
                {snapshots.length === 0 ? (
                  <EmptyState icon={History} title="No backups yet" description='Click "Back up now", or wait for the automatic daily snapshot.' />
                ) : (
                  <div className="rounded-lg border overflow-x-auto">
                    <Table>
                      <TableHeader><TableRow className="bg-muted/50"><TableHead>When</TableHead><TableHead>By</TableHead><TableHead>Rows</TableHead><TableHead className="w-52" /></TableRow></TableHeader>
                      <TableBody>
                        {snapshots.map((s) => (
                          <React.Fragment key={s.id}>
                            <TableRow>
                              <TableCell className="text-xs tabular-nums whitespace-nowrap">{new Date(s.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</TableCell>
                              <TableCell className="text-xs text-muted-foreground truncate max-w-[160px]">{s.createdBy || "—"}</TableCell>
                              <TableCell className="text-xs tabular-nums">{snapTotal(s.rowCounts)}</TableCell>
                              <TableCell>
                                <div className="flex gap-1 justify-end">
                                  <Button size="sm" variant="ghost" className="h-7" onClick={() => exportSnapshot(s.id)}>Export</Button>
                                  <Button size="sm" variant="outline" className="h-7" onClick={() => { setRestoreId(restoreId === s.id ? null : s.id); setOtpSent(false); setOtpCode(""); }}>Restore</Button>
                                </div>
                              </TableCell>
                            </TableRow>
                            {restoreId === s.id && (
                              <TableRow><TableCell colSpan={4} className="bg-red-50/50">
                                <div className="space-y-2 py-1">
                                  <p className="text-xs text-red-700 font-medium">Restore everything to this backup ({new Date(s.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })})? Current data will be replaced (a safety backup is taken first).</p>
                                  {!otpSent ? (
                                    <Button size="sm" variant="outline" className="h-8" onClick={sendRestoreOtp}>Email me a confirmation code</Button>
                                  ) : (
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <Input value={otpCode} onChange={(e) => setOtpCode(e.target.value)} placeholder="6-digit code" className="h-8 w-32" />
                                      <Button size="sm" variant="destructive" className="h-8" disabled={backupBusy || otpCode.trim().length < 6} onClick={confirmRestore}>{backupBusy && <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />} Confirm restore</Button>
                                      <Button size="sm" variant="ghost" className="h-8" onClick={sendRestoreOtp}>Resend code</Button>
                                    </div>
                                  )}
                                </div>
                              </TableCell></TableRow>
                            )}
                          </React.Fragment>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    );
  }

  function DashboardView() {
    const curYear = new Date().getFullYear();
    const isAll = dashPeriod === "all";
    const month = isAll ? "all" : dashMonth;
    const periodPred = isAll ? (() => true) : month === "all" ? ((d) => inYear(d, dashPeriod)) : ((d) => typeof d === "string" && d.startsWith(`${dashPeriod}-${month}`));
    const periodLabel = isAll ? "All time" : month === "all" ? String(dashPeriod) : `${MONTH_NAMES[+month - 1]} ${dashPeriod}`;
    const payoutsIn = (pred) => sumBy(partnerWithdrawals, (x) => x.date, pred) + sumBy(partnerDividends, (x) => x.date, pred);
    // Breakdown rows: the 12 months of the picked year, or one row per year for All time.
    const years = [...new Set([...allContractPayments.map((x) => x.date), ...recurringRevenuePayments.map((x) => x.periodDate), ...allProjectExpenses.map((x) => x.date), ...bankSpending.map((x) => x.date)]
      .filter((d) => typeof d === "string").map((d) => +d.slice(0, 4)))].sort();
    const breakdown = (isAll ? years.map((y) => ({ key: String(y), label: String(y), pred: (d) => inYear(d, y), pick: () => setDashPeriod(y) }))
      : MONTH_NAMES.map((n, i) => { const mm = String(i + 1).padStart(2, "0"); const pre = `${dashPeriod}-${mm}`;
        return { key: mm, label: n, pred: (d) => typeof d === "string" && d.startsWith(pre), pick: () => setDashMonth(month === mm ? "all" : mm) }; }))
      .map((r) => { const rev = incomeReceived(r.pred), out = expensesPaid(r.pred); return { ...r, rev, out, net: rev - out, payouts: payoutsIn(r.pred) }; });
    const maxBar = Math.max(1, ...breakdown.map((r) => Math.max(r.rev, r.out)));
    const tot = breakdown.reduce((a, r) => ({ rev: a.rev + r.rev, out: a.out + r.out, net: a.net + r.net, payouts: a.payouts + r.payouts }), { rev: 0, out: 0, net: 0, payouts: 0 });

    // Cash actually received / paid in the selected period (contract + recurring folded in).
    const revenue = incomeReceived(periodPred);
    const contractRev = allContractPayments.reduce((a, x) => a + (periodPred(x.date) ? x.amount : 0), 0);
    const recurringRev = recurringRevenuePayments.reduce((a, x) => a + (periodPred(x.periodDate) ? x.amount : 0), 0);
    const expenses = expensesPaid(periodPred);
    const recurringExp = recurringExpensePayments.reduce((a, x) => a + (periodPred(x.periodDate) ? x.amount : 0), 0);
    const netBefore = revenue - expenses; // net profit BEFORE we pay ourselves
    const margin = revenue > 0 ? (netBefore / revenue) * 100 : 0;

    return (
      <div className="animate-fade-in-up space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-sm text-muted-foreground">{isAll ? "All-time overview" : `${periodLabel} overview`}</p>
          </div>
          {/* Period selector: step through years, pick a month, or show all-time */}
          <div className="flex flex-wrap items-center gap-1.5">
            <select aria-label="Month" value={month} disabled={isAll} onChange={(e) => setDashMonth(e.target.value)} className="h-8 rounded-md border bg-card px-2 text-sm disabled:opacity-50">
              <option value="all">All months</option>
              {MONTH_NAMES.map((n, i) => <option key={n} value={String(i + 1).padStart(2, "0")}>{n}</option>)}
            </select>
            <Button variant="outline" size="icon" className="h-8 w-8" disabled={isAll} onClick={() => setDashPeriod((y) => (y === "all" ? curYear : y - 1))} title="Previous year">
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <span className="min-w-[56px] text-center text-sm font-bold tabular-nums">{isAll ? "All time" : dashPeriod}</span>
            <Button variant="outline" size="icon" className="h-8 w-8" disabled={isAll || dashPeriod >= curYear + 1} onClick={() => setDashPeriod((y) => (y === "all" ? curYear : y + 1))} title="Next year">
              <ArrowLeft className="h-4 w-4 rotate-180" />
            </Button>
            <Button variant={isAll ? "default" : "outline"} size="sm" className="ml-1 h-8" onClick={() => setDashPeriod(isAll ? curYear : "all")}>All time</Button>
          </div>
        </div>

        {expiryAlerts.length > 0 && <ExpiryAlertsBanner alerts={expiryAlerts} />}

        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={DollarSign} label="Total Revenue" value={currency(revenue)} variant="income" sub={`Contract ${currency(contractRev)} · Recurring ${currency(recurringRev)}`} />
          <StatCard icon={ArrowUpRight} label="Outgoing" value={currency(expenses)} variant="expense" sub={`Incl. recurring ${currency(recurringExp)}`} />
          <StatCard icon={TrendingUp} label="Net Profit" value={currency(netBefore)} variant={netBefore >= 0 ? "income" : "expense"} sub="Before we pay ourselves" />
          <StatCard icon={Percent} label="Margin" value={`${margin.toFixed(1)}%`} variant={margin >= 25 ? "income" : margin >= 0 ? "highlight" : "expense"} sub={`Net ${currency(netBefore)} of ${currency(revenue)}`} />
        </div>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">{isAll ? "Yearly Breakdown" : `Monthly Breakdown: ${dashPeriod}`}</CardTitle>
            <CardDescription>Cash actually received and paid out. {isAll ? "Click a year to open it." : "Click a month to filter the cards above (click again for the full year)."}</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead><tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="py-2 pr-3 font-semibold">{isAll ? "Year" : "Month"}</th>
                <th className="py-2 pr-3 font-semibold text-right">Revenue</th>
                <th className="py-2 pr-3 font-semibold text-right">Outgoing</th>
                <th className="py-2 pr-3 font-semibold text-right">Net profit</th>
                <th className="py-2 pr-3 font-semibold text-right">Margin</th>
                <th className="py-2 pr-3 font-semibold text-right">Paid to founders</th>
                <th className="py-2 font-semibold hidden md:table-cell w-[22%]">In vs out</th>
              </tr></thead>
              <tbody>
                {breakdown.map((r) => {
                  const on = !isAll && month === r.key; const empty = !r.rev && !r.out && !r.payouts;
                  return (
                    <tr key={r.key} onClick={r.pick} className={cn("border-b cursor-pointer hover:bg-muted/40", on && "bg-primary/5 font-semibold", empty && "text-muted-foreground")}>
                      <td className="py-2 pr-3">{r.label}</td>
                      <td className="py-2 pr-3 text-right text-emerald-700">{currency(r.rev)}</td>
                      <td className="py-2 pr-3 text-right text-red-600">{currency(r.out)}</td>
                      <td className={cn("py-2 pr-3 text-right font-semibold", r.net < 0 ? "text-red-600" : "text-emerald-700")}>{currency(r.net)}</td>
                      <td className="py-2 pr-3 text-right">{r.rev > 0 ? `${((r.net / r.rev) * 100).toFixed(1)}%` : "-"}</td>
                      <td className="py-2 pr-3 text-right">{currency(r.payouts)}</td>
                      <td className="py-2 hidden md:table-cell"><div className="space-y-1">
                        <div className="h-1.5 rounded-full bg-emerald-500" style={{ width: `${(r.rev / maxBar) * 100}%` }} />
                        <div className="h-1.5 rounded-full bg-red-400" style={{ width: `${(r.out / maxBar) * 100}%` }} />
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot><tr className="font-bold">
                <td className="py-2 pr-3">Total</td>
                <td className="py-2 pr-3 text-right text-emerald-700">{currency(tot.rev)}</td>
                <td className="py-2 pr-3 text-right text-red-600">{currency(tot.out)}</td>
                <td className={cn("py-2 pr-3 text-right", tot.net < 0 ? "text-red-600" : "text-emerald-700")}>{currency(tot.net)}</td>
                <td className="py-2 pr-3 text-right">{tot.rev > 0 ? `${((tot.net / tot.rev) * 100).toFixed(1)}%` : "-"}</td>
                <td className="py-2 pr-3 text-right">{currency(tot.payouts)}</td>
                <td className="hidden md:table-cell" />
              </tr></tfoot>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Profit Split</CardTitle>
            <CardDescription>
              Founders Agreement, from {formatDate(AGREEMENT_DATE)}: 30% of company net profit (all income minus ALL spending) is split by shares, the rest stays in the bank.
              Before that date Suhaib and Mohammed earned 10% each, kept as is.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {founderSplit.map((f) => (
                <div key={f.key} className={cn("rounded-xl p-4 space-y-2", f.active ? f.tile : "border border-dashed bg-muted/20")}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className={cn("h-2 w-2 rounded-full", f.dot)} />
                      <span className="text-sm font-semibold">{f.label}</span>
                    </div>
                    <span className="text-xs font-semibold tabular-nums">{pctLabel(f.rate)} of profit</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground tabular-nums">{f.shares.toLocaleString()} shares · {pctLabel(equityOf(f.key))} equity</p>
                  {f.active ? (
                    <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Earning since {formatDate(f.since)}</Badge>
                  ) : f.earningStart ? (
                    <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">Starts {formatDate(f.earningStart)}</Badge>
                  ) : (
                    <Badge variant="outline" className="text-muted-foreground">Not started: stays in the bank</Badge>
                  )}
                  <p className="text-lg font-bold tabular-nums">{currency(f.earned)}</p>
                  <div className="text-[11px] text-muted-foreground space-y-0.5 tabular-nums">
                    {f.legacy > 0 && <p>Before {formatDate(AGREEMENT_DATE)} (10%): {currency(f.legacy)}</p>}
                    {(f.active || f.legacy > 0) && <p>Since {formatDate(f.since)} ({pctLabel(f.rate)}): {currency(f.current)}</p>}
                  </div>
                  {f.key === "hisham" && (!f.earningStart ? (
                    <Button size="sm" className="w-full h-8 text-xs" onClick={() => startEarningModal(f)}>
                      <Hourglass className="mr-1.5 h-3 w-3" /> Start Hisham earning
                    </Button>
                  ) : (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="flex-1 h-7 text-xs" onClick={() => startEarningModal(f)}><Pencil className="mr-1 h-3 w-3" /> Change</Button>
                      <Button size="sm" variant="ghost" className="h-7 text-xs text-muted-foreground hover:text-red-600" onClick={() => stopEarning(f)}>Stop</Button>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div className="rounded-lg border bg-muted/30 p-3 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span><span className="font-semibold">Stays in the company: {pctLabel(companyKeepRate)}</span> of net profit
                {founderSplit.some((f) => !f.active) && <span className="text-muted-foreground"> (70% + {founderSplit.filter((f) => !f.active).map((f) => `${f.label}'s ${pctLabel(f.rate)}`).join(", ")} until started)</span>}
              </span>
              <span className="text-muted-foreground tabular-nums">Net profit since {formatDate(AGREEMENT_DATE)}: {currency(splitNet)}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Partner Balances</CardTitle>
            <CardDescription>Each partner has two pots: their profit share (see Profit Split) and bank-funded dividend payouts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className={cn("grid gap-4", partnerFin.length > 2 ? "sm:grid-cols-2 xl:grid-cols-3" : "sm:grid-cols-2")}>
              {partnerFin.map((p) => (
                <Card key={p.key} className={cn(p.cardBorder)}>
                  <CardContent className="p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", p.iconCls)}>
                          <Users className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-semibold">{p.label}</p>
                          <p className="text-xs text-muted-foreground">Total received: {currency(p.withdrawn + p.dividends)}</p>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-lg border p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Profit Share ({pctLabel(p.rate)})</p>
                        <p className="text-base font-bold tabular-nums">{currency(p.available)}</p>
                        <p className="text-[11px] text-muted-foreground">Earned {currency(p.earned)} · Withdrawn {currency(p.withdrawn)}</p>
                        <Button size="sm" variant="outline" className="mt-2 w-full h-7 text-xs" disabled={p.available <= 0} onClick={() => setModal({
                          title: `Withdraw Share — ${p.label}`,
                          fields: [
                            { name: "amount", label: "Amount (BHD)", type: "number", placeholder: "0.000", required: true },
                            { name: "date", label: "Date", type: "date", default: new Date().toISOString().split("T")[0], required: true },
                            { name: "note", label: "Note", placeholder: "Withdrawal note (optional)" },
                          ],
                          onSubmit: (v) => addPartnerWithdrawal(p.key, parseFloat(v.amount), v.date, v.note),
                        })}>
                          <Wallet className="mr-1.5 h-3 w-3" /> Withdraw Share
                        </Button>
                      </div>
                      <div className="rounded-lg border p-3 bg-emerald-50/40 border-emerald-200/60">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 mb-1">Bank Dividend</p>
                        <p className="text-base font-bold tabular-nums text-emerald-700">{currency(p.dividends)}</p>
                        <p className="text-[11px] text-muted-foreground">Paid from the bank</p>
                        <Button size="sm" className="mt-2 w-full h-7 text-xs bg-emerald-600 hover:bg-emerald-700" disabled={bankBalance <= 0} onClick={() => setModal({
                          title: `Pay Dividend — ${p.label}`,
                          fields: [
                            { name: "amount", label: "Amount (BHD)", type: "number", placeholder: "0.000", required: true },
                            { name: "date", label: "Date", type: "date", default: new Date().toISOString().split("T")[0], required: true },
                            { name: "note", label: "Note", placeholder: "Dividend note (optional)" },
                          ],
                          onSubmit: (v) => addPartnerDividend(p.key, parseFloat(v.amount), v.date, v.note),
                        })}>
                          <BadgeDollarSign className="mr-1.5 h-3 w-3" /> Pay Dividend
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            {(partnerWithdrawals.length > 0 || partnerDividends.length > 0) && (
              <div>
                <p className="text-sm font-semibold mb-3">Recent Activity</p>
                <div className="rounded-lg border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead>Type</TableHead>
                        <TableHead>Partner</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Note</TableHead>
                        <TableHead className="w-10" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {[
                        ...partnerWithdrawals.map((w) => ({ ...w, kind: "withdrawal" })),
                        ...partnerDividends.map((d) => ({ ...d, kind: "dividend" })),
                      ]
                        .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
                        .slice(0, 8)
                        .map((row) => (
                          <TableRow key={`${row.kind}-${row.id}`}>
                            <TableCell>
                              <Badge variant={row.kind === "dividend" ? "default" : "secondary"} className={cn(row.kind === "dividend" ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100" : "bg-amber-100 text-amber-700 hover:bg-amber-100")}>
                                {row.kind === "dividend" ? "Dividend" : "Share"}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-medium">{partnerLabel(row.partnerName)}</TableCell>
                            <TableCell className="text-muted-foreground">{formatDate(row.date)}</TableCell>
                            <TableCell><Badge variant="destructive" className="tabular-nums font-semibold">{currency(row.amount)}</Badge></TableCell>
                            <TableCell className="text-muted-foreground">{row.note || "-"}</TableCell>
                            <TableCell>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-600" onClick={() => row.kind === "dividend" ? deletePartnerDividend(row.id, row.amount) : deletePartnerWithdrawal(row.id, row.amount)}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {(budgets.length > 0 || recurringRevenue.length > 0 || recurringExpenses.length > 0) && (
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Quick Overview</CardTitle>
              <CardDescription>Budgets and recurring items at a glance</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {budgets.length > 0 && (
                  <>
                    <StatCard label="Budget Allocated" value={currency(totalBudgetAllocated)} sub={`${budgets.length} budget${budgets.length !== 1 ? "s" : ""}`} onClick={() => setView("budgets")} />
                    <StatCard label="Budget Spent" value={currency(totalBudgetSpent)} variant="expense" sub={totalBudgetAllocated > 0 ? `${Math.round((totalBudgetSpent / totalBudgetAllocated) * 100)}% used` : "0% used"} onClick={() => setView("budgets")} />
                  </>
                )}
                {(recurringRevenue.length > 0 || recurringExpenses.length > 0) && (
                  <>
                    <StatCard label="Recurring Revenue" value={currency(recurringRevenue.filter((r) => r.active).reduce((a, r) => a + getYearPotentialCount(r.startDate, r.frequency) * r.amount, 0))} variant="income" sub={`${recurringRevenue.filter((r) => r.active).length} active · year potential`} onClick={() => setView("recurring")} />
                    <StatCard label="Recurring Expenses" value={currency(recurringExpenses.filter((r) => r.active).reduce((a, r) => a + getYearPotentialCount(r.startDate, r.frequency) * r.amount, 0))} variant="expense" sub={`${recurringExpenses.filter((r) => r.active).length} active · year potential`} onClick={() => setView("recurring")} />
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">Projects Overview</CardTitle>
                <CardDescription>All projects at a glance</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => setView("projects")}>
                <Eye className="mr-1.5 h-3.5 w-3.5" /> View All
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {projectStats.length === 0 ? (
              <EmptyState icon={FolderKanban} title="No projects yet" description="Create your first project to start tracking finances." action={
                <Button onClick={() => { setView("projects"); setModal({ title: "New Project", fields: [{ name: "name", label: "Project Name", placeholder: "e.g. Website Redesign", required: true }, { name: "totalValue", label: "Total Project Value (BHD)", type: "number", placeholder: "0.000 (use 0 for free + recurring upsell)", required: true, allowZero: true, default: "0" }], onSubmit: (v) => addProject(v.name, parseFloat(v.totalValue)) }); }}>
                  <Plus className="mr-1.5 h-4 w-4" /> New Project
                </Button>
              } />
            ) : (
              <div className="rounded-lg border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Project</TableHead>
                      <TableHead>Value</TableHead>
                      <TableHead>Paid</TableHead>
                      <TableHead>Expenses</TableHead>
                      <TableHead>Profit</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-10" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {projectStats.slice().reverse().map((p) => (
                      <TableRow key={p.id} className="cursor-pointer hover:bg-muted/50" onClick={() => openProject(p.id)}>
                        <TableCell className="font-semibold">{p.name}{p.totalValue === 0 && <Badge className="ml-2 bg-emerald-100 text-emerald-700 hover:bg-emerald-100 text-[10px]">Free</Badge>}</TableCell>
                        <TableCell className="tabular-nums">{p.totalValue === 0 ? "Free" : currency(p.totalValue)}</TableCell>
                        <TableCell className="tabular-nums text-emerald-600">
                          <div>{currency(p.totalPaid)}</div>
                          {p.projRecurringPaid > 0 && (
                            <div className="text-[10px] font-normal text-muted-foreground">
                              Contract {currency(p.contractPayments)} + Recurring {currency(p.projRecurringPaid)}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="tabular-nums">{currency(p.totalExpenses)}</TableCell>
                        <TableCell className={cn("font-semibold tabular-nums", p.profit >= 0 ? "text-emerald-600" : "text-red-600")}>{currency(p.profit)}</TableCell>
                        <TableCell>
                          <Badge variant={p.unpaid <= 0 ? "default" : p.contractPayments > 0 ? "secondary" : "outline"} className={cn(p.unpaid <= 0 && "bg-emerald-100 text-emerald-700 hover:bg-emerald-100", p.contractPayments > 0 && p.unpaid > 0 && "bg-amber-100 text-amber-700 hover:bg-amber-100")}>
                            {p.unpaid <= 0 ? "Paid" : p.contractPayments > 0 ? "Partial" : "Unpaid"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" className="h-8 w-8"><ChevronRight className="h-4 w-4" /></Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // --- Projects List ---
  function ProjectsView() {
    const totContractPaid = projectStats.reduce((a, p) => a + p.contractPayments, 0);
    const totRecurringPaid = projectStats.reduce((a, p) => a + p.projRecurringPaid, 0);
    const totPaid = totContractPaid + totRecurringPaid;
    const totUnpaid = projectStats.reduce((a, p) => a + p.unpaid, 0);
    const totExp = projectStats.reduce((a, p) => a + p.totalExpenses, 0);
    const totProfit = projectStats.reduce((a, p) => a + p.profit, 0);
    const margin = globalMargin;
    const marginColor = margin >= 50 ? "text-emerald-600" : margin >= 25 ? "text-amber-600" : margin >= 0 ? "text-orange-500" : "text-red-500";
    const marginBg = margin >= 50 ? "bg-emerald-50" : margin >= 25 ? "bg-amber-50" : margin >= 0 ? "bg-orange-50" : "bg-red-50";
    const summaryStats = [
      { label: "Total Paid", value: currency(totPaid), icon: ArrowUpRight, color: "text-emerald-600", bg: "bg-emerald-50", sub: totRecurringPaid > 0 ? `Contract ${currency(totContractPaid)} + Recurring ${currency(totRecurringPaid)}` : null },
      { label: "Total Unpaid", value: currency(totUnpaid), icon: ArrowDownRight, color: "text-red-500", bg: "bg-red-50" },
      { label: "Total Expenses", value: currency(totExp), icon: TrendingDown, color: "text-orange-500", bg: "bg-orange-50" },
      { label: "Project Profit", value: currency(totProfit), icon: TrendingUp, color: totProfit >= 0 ? "text-emerald-600" : "text-red-500", bg: totProfit >= 0 ? "bg-emerald-50" : "bg-red-50" },
      { label: "Operating Margin", value: `${margin.toFixed(1)}%`, icon: Percent, color: marginColor, bg: marginBg },
      { label: "In Bank", value: currency(bankBalance), icon: Landmark, color: bankBalance >= 0 ? "text-indigo-600" : "text-red-500", bg: bankBalance >= 0 ? "bg-indigo-50" : "bg-red-50" },
    ];

    return (
      <div className="animate-fade-in-up space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
            <p className="text-sm text-muted-foreground">{projects.length} project{projects.length !== 1 ? "s" : ""} total</p>
          </div>
          <Button onClick={() => setModal({ title: "New Project", fields: [{ name: "name", label: "Project Name", placeholder: "e.g. Website Redesign", required: true }, { name: "totalValue", label: "Total Project Value (BHD)", type: "number", placeholder: "0.000 (use 0 for free + recurring upsell)", required: true, allowZero: true, default: "0" }], onSubmit: (v) => addProject(v.name, parseFloat(v.totalValue)) })}>
            <Plus className="mr-1.5 h-4 w-4" /> New Project
          </Button>
        </div>

        {projectStats.length > 0 && (
          <Card className="overflow-hidden">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px bg-border">
              {summaryStats.map((s) => (
                <div key={s.label} className="bg-card p-4 flex items-center gap-3">
                  <div className={cn("rounded-lg p-2 shrink-0", s.bg)}>
                    <s.icon className={cn("h-4 w-4", s.color)} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground leading-tight mb-0.5">{s.label}</p>
                    <p className={cn("text-sm font-bold tabular-nums truncate", s.color)}>{s.value}</p>
                    {s.sub && <p className="text-[10px] text-muted-foreground truncate">{s.sub}</p>}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {projectStats.length === 0 ? (
          <Card><CardContent className="p-0">
            <EmptyState icon={FolderKanban} title="No projects yet" description='Click "New Project" above to create your first one.' />
          </CardContent></Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {projectStats.slice().reverse().map((p) => {
              const isFree = p.totalValue === 0;
              // Progress bar tracks contract completion (recurring is ongoing/extra)
              const paidPct = isFree ? 100 : p.totalValue > 0 ? Math.min(100, (p.contractPayments / p.totalValue) * 100) : 0;
              return (
                <Card key={p.id} className="cursor-pointer transition-all hover:shadow-lg hover:-translate-y-1" onClick={() => openProject(p.id)}>
                  <CardContent className="p-0">
                    <div className="p-5 pb-4">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="font-semibold text-base">{p.name}</h3>
                        <Badge variant={p.unpaid <= 0 ? "default" : p.contractPayments > 0 ? "secondary" : "outline"} className={cn("shrink-0", p.unpaid <= 0 && "bg-emerald-100 text-emerald-700 hover:bg-emerald-100", p.contractPayments > 0 && p.unpaid > 0 && "bg-amber-100 text-amber-700 hover:bg-amber-100")}>
                          {isFree ? "Free" : p.unpaid <= 0 ? "Paid" : p.contractPayments > 0 ? "Partial" : "Unpaid"}
                        </Badge>
                      </div>
                      <p className="text-2xl font-bold tabular-nums tracking-tight">{isFree ? "Free" : currency(p.totalValue)}</p>
                      {p.projRecurringPaid > 0 && (
                        <p className="text-xs text-emerald-600 mt-1">+ {currency(p.projRecurringPaid)} from recurring</p>
                      )}
                    </div>
                    <div className="px-5 pb-4">
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                        <span>Contract Progress</span>
                        <span className="font-semibold">{Math.round(paidPct)}%</span>
                      </div>
                      <Progress value={paidPct} className="h-2" />
                    </div>
                    <div className="grid grid-cols-2 border-t">
                      {[
                        { label: "Paid", value: currency(p.totalPaid), color: "text-emerald-600", sub: p.projRecurringPaid > 0 ? `incl. ${currency(p.projRecurringPaid)} recurring` : null },
                        { label: "Unpaid", value: currency(p.unpaid), color: "text-red-500" },
                        { label: "Expenses", value: currency(p.totalExpenses), color: "" },
                        { label: "Profit", value: currency(p.profit), color: p.profit >= 0 ? "text-emerald-600" : "text-red-500" },
                      ].map((s) => (
                        <div key={s.label} className="border-b border-r last:border-r-0 [&:nth-child(2)]:border-r-0 p-3">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{s.label}</p>
                          <p className={cn("text-sm font-semibold tabular-nums", s.color)}>{s.value}</p>
                          {s.sub && <p className="text-[10px] text-muted-foreground mt-0.5">{s.sub}</p>}
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between p-3">
                      <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); openProject(p.id); }}>
                        <Eye className="mr-1.5 h-3.5 w-3.5" /> View
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-600" onClick={(e) => { e.stopPropagation(); deleteProject(p.id, p.name); }}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // --- Project Detail ---
  function ProjectDetailView() {
    if (!selectedProject) return <EmptyState icon={FolderKanban} title="Project not found" description="The selected project could not be found." />;
    const p = selectedProject;
    const isFree = p.totalValue === 0;
    const paidPct = isFree ? 100 : p.totalValue > 0 ? Math.min(100, (p.contractPayments / p.totalValue) * 100) : 0;
    const projLinkedRev = recurringRevenue.filter((r) => r.active && r.projectId === p.id);
    const projLinkedExp = recurringExpenses.filter((r) => r.active && r.projectId === p.id);
    return (
      <div className="animate-fade-in-up space-y-6">
        <Button variant="ghost" size="sm" onClick={() => setView("projects")} className="mb-2">
          <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to Projects
        </Button>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              {p.name}
              {isFree && <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Free + Recurring</Badge>}
            </h1>
            <p className="text-sm text-muted-foreground">
              Contract: {isFree ? "Free" : currency(p.totalValue)}
              {projLinkedRev.length > 0 ? ` · ${projLinkedRev.length} recurring stream${projLinkedRev.length !== 1 ? "s" : ""}` : ""}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setModal({ title: "Edit Project", fields: [{ name: "name", label: "Project Name", default: p.name, required: true }, { name: "totalValue", label: "Total Value (BHD)", type: "number", default: String(p.totalValue), required: true, allowZero: true }], onSubmit: (v) => editProject(p.id, v.name, parseFloat(v.totalValue)) })}>
              <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit
            </Button>
            <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => deleteProject(p.id, p.name)}>
              <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Delete
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={CircleDollarSign} label="Contract Value" value={isFree ? "Free" : currency(p.totalValue)} variant="highlight" sub={projLinkedRev.length > 0 ? `+ ${currency(p.projRecurringPaid)} earned from recurring` : "No recurring streams"} />
          <StatCard icon={ArrowUpRight} label="Total Paid" value={currency(p.totalPaid)} variant="income" sub={p.projRecurringPaid > 0 ? `Contract ${currency(p.contractPayments)} + Recurring ${currency(p.projRecurringPaid)}` : `${Math.round(paidPct)}% of contract`} />
          <StatCard icon={ArrowDownRight} label="Unpaid" value={currency(p.unpaid)} variant={p.unpaid > 0 ? "expense" : "default"} sub={isFree ? "No contract value" : "Contract only"} />
          <StatCard icon={TrendingUp} label="Net Profit" value={currency(p.profit)} variant={p.profit >= 0 ? "income" : "expense"} sub="Revenue (incl. recurring) − costs" />
        </div>

        {p.profit > 0 && (
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Founder Shares</CardTitle>
              <CardDescription>Informational: each earning founder's current split (30% by shares) of this project's own profit. Withdrawable balances use company-wide net profit (see Dashboard).</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {founderSplit.filter((f) => f.active).map((f) => ({
                  label: `${f.label} (${pctLabel(f.rate)})`, value: p.profit * f.rate, icon: Users, bg: f.iconCls,
                })).map((s) => (
                  <div key={s.label} className={cn("rounded-xl p-4 text-center", s.bg.split(" ")[0])}>
                    <s.icon className={cn("h-5 w-5 mx-auto mb-2", s.bg.split(" ")[1])} />
                    <p className="text-[11px] font-semibold uppercase tracking-wider opacity-70">{s.label}</p>
                    <p className="text-lg font-bold tabular-nums mt-1">{currency(s.value)}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Payments */}
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">Payments</CardTitle>
                <CardDescription>{(p.payments || []).length} payment{(p.payments || []).length !== 1 ? "s" : ""} recorded</CardDescription>
              </div>
              <Button size="sm" onClick={() => setModal({ title: "Add Payment", fields: [{ name: "amount", label: "Amount (BHD)", type: "number", placeholder: "0.000", required: true }, { name: "date", label: "Date", type: "date", default: new Date().toISOString().split("T")[0], required: true }, { name: "note", label: "Note", placeholder: "Payment note (optional)" }], onSubmit: (v) => addPayment(p.id, parseFloat(v.amount), v.date, v.note) })}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Payment
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {(p.payments || []).length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">No payments recorded yet.</p>
            ) : (
              <div className="rounded-lg border overflow-x-auto">
                <Table>
                  <TableHeader><TableRow className="bg-muted/50"><TableHead>Date</TableHead><TableHead>Amount</TableHead><TableHead>Note</TableHead><TableHead className="w-10" /></TableRow></TableHeader>
                  <TableBody>
                    {[...(p.payments || [])].reverse().map((pay) => (
                      <TableRow key={pay.id}>
                        <TableCell className="text-muted-foreground">{formatDate(pay.date)}</TableCell>
                        <TableCell><Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 tabular-nums font-semibold">{currency(pay.amount)}</Badge></TableCell>
                        <TableCell className="text-muted-foreground">{pay.note || "-"}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-600" onClick={() => deletePayment(p.id, pay.id, pay.amount)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Expenses */}
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">Expenses</CardTitle>
                <CardDescription>{(p.expenses || []).length} expense{(p.expenses || []).length !== 1 ? "s" : ""} recorded</CardDescription>
              </div>
              <Button size="sm" onClick={() => setModal({ title: "Add Expense", fields: [{ name: "amount", label: "Amount (BHD)", type: "number", placeholder: "0.000", required: true }, { name: "date", label: "Date", type: "date", default: new Date().toISOString().split("T")[0], required: true }, { name: "description", label: "Description", placeholder: "What was this expense for?", required: true }], onSubmit: (v) => addExpense(p.id, parseFloat(v.amount), v.date, v.description) })}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Expense
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {(p.expenses || []).length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">No expenses recorded yet.</p>
            ) : (
              <div className="rounded-lg border overflow-x-auto">
                <Table>
                  <TableHeader><TableRow className="bg-muted/50"><TableHead>Date</TableHead><TableHead>Amount</TableHead><TableHead>Description</TableHead><TableHead className="w-10" /></TableRow></TableHeader>
                  <TableBody>
                    {[...(p.expenses || [])].reverse().map((exp) => (
                      <TableRow key={exp.id}>
                        <TableCell className="text-muted-foreground">{formatDate(exp.date)}</TableCell>
                        <TableCell><Badge variant="destructive" className="tabular-nums font-semibold">{currency(exp.amount)}</Badge></TableCell>
                        <TableCell>{exp.description}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-600" onClick={() => deleteExpense(p.id, exp.id, exp.amount)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recurring Revenue */}
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2"><Repeat className="h-4 w-4 text-emerald-600" /> Recurring Revenue</CardTitle>
                <CardDescription>{projLinkedRev.length > 0 ? `${projLinkedRev.length} stream${projLinkedRev.length !== 1 ? "s" : ""} · mark each period as received` : "Add recurring revenue streams for this project"}</CardDescription>
              </div>
              <Button size="sm" onClick={() => setModal({
                title: "Add Recurring Revenue",
                fields: [
                  { name: "description", label: "Description", placeholder: "e.g. Monthly retainer", required: true },
                  { name: "amount", label: "Amount (BHD)", type: "number", placeholder: "0.000", required: true },
                  { name: "frequency", label: "Frequency", type: "select", options: ["monthly", "yearly"], default: "monthly", required: true },
                  { name: "startDate", label: "Start Date (optional)", type: "date" },
                  { name: "endDate", label: "End Date (optional, triggers expiry alert)", type: "date" },
                  { name: "domainName", label: "Add Domain? (optional)", placeholder: "e.g. example.com" },
                  { name: "domainExpiry", label: "Domain Expiry Date", type: "date" },
                ],
                onSubmit: (v) => addRecurringRevenue(p.id, parseFloat(v.amount), v.frequency, v.description, v.startDate || null, v.endDate || null, v.domainName || null, v.domainExpiry || null),
              })}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Add
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {projLinkedRev.length === 0 ? (
              <p className="text-sm text-muted-foreground py-2">No recurring revenue streams yet. Add one to track monthly or yearly income for this project.</p>
            ) : (
              <div className="space-y-5">
                {projLinkedRev.map((r) => {
                  const periods = generateRecurringPeriods(r.startDate, r.frequency);
                  const paidItems = recurringRevenuePayments.filter((rp) => rp.recurringRevenueId === r.id);
                  const paidAmount = paidItems.reduce((a, rp) => a + rp.amount, 0);
                  const yearCount = getYearPotentialCount(r.startDate, r.frequency);
                  const yearPotential = yearCount * r.amount;
                  return (
                    <div key={r.id} className="rounded-lg border overflow-x-auto">
                      <div className="flex items-center justify-between px-4 py-3 bg-muted/40 border-b gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-sm">{r.description}</p>
                            {!r.startDate && <Badge className="bg-violet-100 text-violet-700 hover:bg-violet-100 text-[10px]">Potential</Badge>}
                          </div>
                          <p className="text-xs text-muted-foreground capitalize mt-0.5">
                            {currency(r.amount)} / {r.frequency}
                            {r.startDate ? ` · started ${formatDate(r.startDate)} · ${periods.length} period${periods.length !== 1 ? "s" : ""} to date` : " · start date not set"}
                            {" · "}<span className="text-indigo-600 font-medium">{currency(yearPotential)} year potential</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {r.startDate && <div className="text-right mr-2">
                            <p className="text-sm font-bold tabular-nums text-emerald-600">{currency(paidAmount)}</p>
                            <p className="text-xs text-muted-foreground">{paidItems.length}/{periods.length} paid</p>
                          </div>}
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setModal({
                            title: "Edit Recurring Revenue",
                            fields: [
                              { name: "description", label: "Description", default: r.description, required: true },
                              { name: "amount", label: "Amount (BHD)", type: "number", default: String(r.amount), required: true },
                              { name: "frequency", label: "Frequency", type: "select", options: ["monthly", "yearly"], default: r.frequency, required: true },
                              { name: "startDate", label: "Start Date (optional)", type: "date", default: r.startDate || "" },
                              { name: "endDate", label: "End Date (optional)", type: "date", default: r.endDate || "" },
                            ],
                            onSubmit: (v) => editRecurringRevenue(r.id, parseFloat(v.amount), v.frequency, v.description, v.startDate || null, v.endDate || null),
                          })}>
                            <Pencil className="h-3 w-3" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-red-600" onClick={() => deleteRecurringRevenue(r.id, r.description)}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      {!r.startDate ? (
                        <div className="px-4 py-3 text-sm text-muted-foreground flex items-center justify-between">
                          <span>Set a start date to begin tracking payments per period.</span>
                          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => setModal({ title: "Set Start Date", fields: [{ name: "startDate", label: "Start Date", type: "date", required: true }], onSubmit: (v) => editRecurringRevenue(r.id, r.amount, r.frequency, r.description, v.startDate) })}>
                            Set Start Date
                          </Button>
                        </div>
                      ) : (
                        <Table>
                          <TableHeader><TableRow className="bg-muted/20"><TableHead>Period</TableHead><TableHead>Amount</TableHead><TableHead>Status</TableHead><TableHead className="w-32 text-right">Action</TableHead></TableRow></TableHeader>
                          <TableBody>
                            {[...periods].reverse().map((periodDate) => {
                              const payment = paidItems.find((rp) => rp.periodDate === periodDate);
                              const isPaid = !!payment;
                              return (
                                <TableRow key={periodDate} className={cn(isPaid && "bg-emerald-50/30")}>
                                  <TableCell className="font-medium">{formatPeriodLabel(periodDate, r.frequency)}</TableCell>
                                  <TableCell className="tabular-nums text-muted-foreground">{currency(r.amount)}</TableCell>
                                  <TableCell><Badge className={cn("font-medium", isPaid ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100" : "bg-amber-100 text-amber-700 hover:bg-amber-100")}>{isPaid ? "Received" : "Pending"}</Badge></TableCell>
                                  <TableCell className="text-right">
                                    <Button variant="ghost" size="sm" className={cn("h-7 text-xs gap-1", isPaid ? "text-muted-foreground hover:text-red-600" : "text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50")} onClick={() => toggleRecurringRevPayment(r, periodDate, payment)}>
                                      {isPaid ? <><X className="h-3 w-3" />Unmark</> : <><CheckCircle2 className="h-3 w-3" />Mark Paid</>}
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recurring Expenses */}
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2"><Repeat className="h-4 w-4 text-orange-500" /> Recurring Expenses</CardTitle>
                <CardDescription>{projLinkedExp.length > 0 ? `${projLinkedExp.length} stream${projLinkedExp.length !== 1 ? "s" : ""} · track which periods have been paid out` : "Add recurring expense streams for this project"}</CardDescription>
              </div>
              <Button size="sm" variant="outline" onClick={() => setModal({
                title: "Add Recurring Expense",
                fields: [
                  { name: "description", label: "Description", placeholder: "e.g. Monthly hosting", required: true },
                  { name: "amount", label: "Amount (BHD)", type: "number", placeholder: "0.000", required: true },
                  { name: "frequency", label: "Frequency", type: "select", options: ["monthly", "yearly"], default: "monthly", required: true },
                  { name: "startDate", label: "Start Date (optional)", type: "date" },
                  { name: "endDate", label: "End Date (optional)", type: "date" },
                ],
                onSubmit: (v) => addRecurringExpense(p.id, parseFloat(v.amount), v.frequency, v.description, v.startDate || null, v.endDate || null),
              })}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Add
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {projLinkedExp.length === 0 ? (
              <p className="text-sm text-muted-foreground py-2">No recurring expenses yet. Add one to track monthly or yearly costs for this project.</p>
            ) : (
              <div className="space-y-5">
                {projLinkedExp.map((r) => {
                  const periods = generateRecurringPeriods(r.startDate, r.frequency);
                  const paidItems = recurringExpensePayments.filter((ep) => ep.recurringExpenseId === r.id);
                  const paidAmount = paidItems.reduce((a, ep) => a + ep.amount, 0);
                  const yearCount = getYearPotentialCount(r.startDate, r.frequency);
                  const yearCost = yearCount * r.amount;
                  return (
                    <div key={r.id} className="rounded-lg border overflow-x-auto">
                      <div className="flex items-center justify-between px-4 py-3 bg-muted/40 border-b gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold text-sm">{r.description}</p>
                            {!r.startDate && <Badge className="bg-violet-100 text-violet-700 hover:bg-violet-100 text-[10px]">Potential</Badge>}
                          </div>
                          <p className="text-xs text-muted-foreground capitalize mt-0.5">
                            {currency(r.amount)} / {r.frequency}
                            {r.startDate ? ` · started ${formatDate(r.startDate)} · ${periods.length} period${periods.length !== 1 ? "s" : ""} to date` : " · start date not set"}
                            {" · "}<span className="text-orange-600 font-medium">{currency(yearCost)} year cost</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {r.startDate && <div className="text-right mr-2">
                            <p className="text-sm font-bold tabular-nums text-orange-500">{currency(paidAmount)}</p>
                            <p className="text-xs text-muted-foreground">{paidItems.length}/{periods.length} paid</p>
                          </div>}
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setModal({
                            title: "Edit Recurring Expense",
                            fields: [
                              { name: "description", label: "Description", default: r.description, required: true },
                              { name: "amount", label: "Amount (BHD)", type: "number", default: String(r.amount), required: true },
                              { name: "frequency", label: "Frequency", type: "select", options: ["monthly", "yearly"], default: r.frequency, required: true },
                              { name: "startDate", label: "Start Date (optional)", type: "date", default: r.startDate || "" },
                              { name: "endDate", label: "End Date (optional)", type: "date", default: r.endDate || "" },
                            ],
                            onSubmit: (v) => editRecurringExpense(r.id, parseFloat(v.amount), v.frequency, v.description, v.startDate || null, v.endDate || null),
                          })}>
                            <Pencil className="h-3 w-3" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-red-600" onClick={() => deleteRecurringExpense(r.id, r.description)}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      {!r.startDate ? (
                        <div className="px-4 py-3 text-sm text-muted-foreground flex items-center justify-between">
                          <span>Set a start date to begin tracking payments per period.</span>
                          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => setModal({ title: "Set Start Date", fields: [{ name: "startDate", label: "Start Date", type: "date", required: true }], onSubmit: (v) => editRecurringExpense(r.id, r.amount, r.frequency, r.description, v.startDate) })}>
                            Set Start Date
                          </Button>
                        </div>
                      ) : (
                        <Table>
                          <TableHeader><TableRow className="bg-muted/20"><TableHead>Period</TableHead><TableHead>Amount</TableHead><TableHead>Status</TableHead><TableHead className="w-32 text-right">Action</TableHead></TableRow></TableHeader>
                          <TableBody>
                            {[...periods].reverse().map((periodDate) => {
                              const payment = paidItems.find((ep) => ep.periodDate === periodDate);
                              const isPaid = !!payment;
                              return (
                                <TableRow key={periodDate} className={cn(isPaid && "bg-orange-50/30")}>
                                  <TableCell className="font-medium">{formatPeriodLabel(periodDate, r.frequency)}</TableCell>
                                  <TableCell className="tabular-nums text-muted-foreground">{currency(r.amount)}</TableCell>
                                  <TableCell><Badge className={cn("font-medium", isPaid ? "bg-orange-100 text-orange-700 hover:bg-orange-100" : "bg-muted text-muted-foreground")}>{isPaid ? "Paid Out" : "Unpaid"}</Badge></TableCell>
                                  <TableCell className="text-right">
                                    <Button variant="ghost" size="sm" className={cn("h-7 text-xs gap-1", isPaid ? "text-muted-foreground hover:text-red-600" : "text-orange-600 hover:text-orange-700 hover:bg-orange-50")} onClick={() => toggleRecurringExpPayment(r, periodDate, payment)}>
                                      {isPaid ? <><X className="h-3 w-3" />Unmark</> : <><CheckCircle2 className="h-3 w-3" />Mark Paid</>}
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // --- Bank View ---
  function BankView() {
    return (
      <div className="animate-fade-in-up space-y-6">
        <div><h1 className="text-2xl font-bold tracking-tight">Bank</h1><p className="text-sm text-muted-foreground">All our money — every dinar received, minus everything spent, paid to partners, and moved to secret investment.</p></div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={Landmark} label="Total in Bank" value={currency(bankBalance)} variant="highlight" sub="Real cash on hand" />
          <StatCard icon={ArrowUpRight} label="Money Received" value={currency(globalRevenue)} variant="income" sub={`Contract ${currency(globalContractRevenue)} + recurring ${currency(recurringRevenueIncome.total)}`} />
          <StatCard icon={ArrowDownRight} label="Money Spent" value={currency(operatingOutflow)} variant="expense" sub="All expenses paid (project, recurring, bank, budgets)" />
          <StatCard icon={Wallet} label="Paid Out" value={currency(totalDistributions + secretMovedTotal)} variant="expense" sub={`Partners ${currency(totalDistributions)} + secret ${currency(secretMovedTotal)}`} />
        </div>

        <Card>
          <CardHeader className="pb-4"><CardTitle className="text-base">Where the money went</CardTitle><CardDescription>Received cash minus every outflow = what's in the bank</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {[
              { label: "Contract payments received", value: globalContractRevenue, color: "bg-emerald-500", isInflow: true },
              { label: "Recurring revenue received", value: recurringRevenueIncome.total, color: "bg-emerald-400", isInflow: true },
              { label: "Project & recurring expenses", value: -globalExpenses, color: "bg-amber-400" },
              { label: "Bank spending", value: -bankSpending.reduce((a, x) => a + x.amount, 0), color: "bg-red-400" },
              { label: "Budget spending", value: -totalBudgetSpent, color: "bg-orange-400" },
              { label: "Partner withdrawals & dividends", value: -totalDistributions, color: "bg-rose-400" },
              { label: "Secret investment moved out", value: -secretMovedTotal, color: "bg-pink-400" },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between py-2">
                <div className="flex items-center gap-3">
                  <div className={cn("h-3 w-3 rounded-full", item.color)} />
                  <span className="text-sm">{item.label}</span>
                </div>
                <span className={cn("text-sm font-semibold tabular-nums", item.value < 0 ? "text-red-600" : item.isInflow ? "text-emerald-600" : "")}>{currency(item.value)}</span>
              </div>
            ))}
            <Separator />
            <div className="flex items-center justify-between pt-1">
              <span className="text-sm font-bold text-primary">Total in Bank</span>
              <span className={cn("text-sm font-bold tabular-nums", bankBalance >= 0 ? "text-primary" : "text-red-600")}>{currency(bankBalance)}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div><CardTitle className="text-base">Partner Dividends</CardTitle><CardDescription>Bank-funded payouts to the partners (the salary mechanism)</CardDescription></div>
              <div className="flex gap-2 flex-wrap">
                {partnerFin.map((p) => (
                  <Button key={p.key} size="sm" variant="outline" disabled={bankBalance <= 0} onClick={() => setModal({
                    title: `Pay Dividend — ${p.label}`,
                    fields: [
                      { name: "amount", label: "Amount (BHD)", type: "number", placeholder: "0.000", required: true },
                      { name: "date", label: "Date", type: "date", default: new Date().toISOString().split("T")[0], required: true },
                      { name: "note", label: "Note", placeholder: "Dividend note (optional)" },
                    ],
                    onSubmit: (v) => addPartnerDividend(p.key, parseFloat(v.amount), v.date, v.note),
                  })}>
                    <BadgeDollarSign className="mr-1.5 h-3.5 w-3.5" /> Pay {p.label}
                  </Button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className={cn("grid gap-3 mb-4", partnerFin.length > 2 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
              {partnerFin.map((p) => (
                <div key={p.key} className="rounded-lg border p-3"><p className="text-[11px] uppercase font-semibold text-muted-foreground">{p.label} total dividends</p><p className="text-base font-bold tabular-nums">{currency(p.dividends)}</p><p className="text-xs text-muted-foreground">{p.dividendCount} payment{p.dividendCount !== 1 ? "s" : ""}</p></div>
              ))}
            </div>
            {partnerDividends.length === 0 ? (
              <p className="text-sm text-muted-foreground py-2">No dividends paid yet. Use the buttons above to record one.</p>
            ) : (
              <div className="rounded-lg border overflow-x-auto">
                <Table>
                  <TableHeader><TableRow className="bg-muted/50"><TableHead>Partner</TableHead><TableHead>Date</TableHead><TableHead>Amount</TableHead><TableHead>Note</TableHead><TableHead className="w-10" /></TableRow></TableHeader>
                  <TableBody>
                    {[...partnerDividends].sort((a, b) => (b.date || "").localeCompare(a.date || "")).map((d) => (
                      <TableRow key={d.id}>
                        <TableCell className="font-medium">{partnerLabel(d.partnerName)}</TableCell>
                        <TableCell className="text-muted-foreground">{formatDate(d.date)}</TableCell>
                        <TableCell><Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 tabular-nums font-semibold">{currency(d.amount)}</Badge></TableCell>
                        <TableCell className="text-muted-foreground">{d.note || "-"}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-600" onClick={() => deletePartnerDividend(d.id, d.amount)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div><CardTitle className="text-base">Spending History</CardTitle><CardDescription>Independent of project expenses</CardDescription></div>
              <Button size="sm" onClick={() => setModal({ title: "Spend from Bank", fields: [{ name: "amount", label: "Amount (BHD)", type: "number", placeholder: "0.000", required: true }, { name: "date", label: "Date", type: "date", default: new Date().toISOString().split("T")[0], required: true }, { name: "description", label: "Description", placeholder: "What was this for?", required: true }], onSubmit: (v) => addBankSpending(parseFloat(v.amount), v.date, v.description) })}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Record Spending
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {bankSpending.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">No spending recorded from bank savings yet.</p>
            ) : (
              <div className="rounded-lg border overflow-x-auto">
                <Table>
                  <TableHeader><TableRow className="bg-muted/50"><TableHead>Date</TableHead><TableHead>Amount</TableHead><TableHead>Description</TableHead><TableHead className="w-10" /></TableRow></TableHeader>
                  <TableBody>
                    {[...bankSpending].reverse().map((s) => (
                      <TableRow key={s.id}>
                        <TableCell className="text-muted-foreground">{formatDate(s.date)}</TableCell>
                        <TableCell><Badge variant="destructive" className="tabular-nums font-semibold">{currency(s.amount)}</Badge></TableCell>
                        <TableCell>{s.description}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-600" onClick={() => deleteBankSpending(s.id, s.amount)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4"><CardTitle className="text-base">Contributions by Project</CardTitle><CardDescription>Each project's profit (all of it feeds the bank)</CardDescription></CardHeader>
          <CardContent>
            {projectStats.filter((p) => p.profit > 0).length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">No contributions yet.</p>
            ) : (
              <div className="space-y-1">
                {projectStats.filter((p) => p.profit > 0).map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-lg px-3 py-2.5 cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => openProject(p.id)}>
                    <span className="text-sm font-medium">{p.name}</span>
                    <span className="text-sm font-semibold text-emerald-600 tabular-nums">{currency(p.profit)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {(recurringRevenue.length > 0 || recurringExpenses.length > 0) && (() => {
          const monthlyRev = recurringRevenue.filter((r) => r.active && r.frequency === "monthly").reduce((a, r) => a + r.amount, 0);
          const monthlyExp = recurringExpenses.filter((r) => r.active && r.frequency === "monthly").reduce((a, r) => a + r.amount, 0);
          const netMonthly = monthlyRev - monthlyExp;
          return (
            <Card>
              <CardHeader className="pb-4"><CardTitle className="text-base">Recurring Impact</CardTitle><CardDescription>Projected monthly cash flow from recurring items</CardDescription></CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-3">
                  <StatCard label="Monthly Revenue" value={currency(monthlyRev)} variant="income" />
                  <StatCard label="Monthly Expenses" value={currency(monthlyExp)} variant="expense" />
                  <StatCard label="Net Monthly" value={currency(netMonthly)} variant={netMonthly >= 0 ? "income" : "expense"} />
                </div>
              </CardContent>
            </Card>
          );
        })()}
      </div>
    );
  }

  // --- Budgets View ---
  function BudgetsView() {
    return (
      <div className="animate-fade-in-up space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div><h1 className="text-2xl font-bold tracking-tight">Budgets</h1><p className="text-sm text-muted-foreground">{budgets.length} budget{budgets.length !== 1 ? "s" : ""} total</p></div>
          <Button onClick={() => setModal({ title: "New Budget", fields: [{ name: "name", label: "Budget Name", placeholder: "e.g. Marketing", required: true }, { name: "allocatedAmount", label: "Allocated Amount (BHD)", type: "number", placeholder: "0.000", required: true }, { name: "description", label: "Description", placeholder: "Budget description" }], onSubmit: (v) => addBudget(v.name, parseFloat(v.allocatedAmount), v.description) })}>
            <Plus className="mr-1.5 h-4 w-4" /> New Budget
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard icon={Target} label="Total Allocated" value={currency(totalBudgetAllocated)} variant="income" sub={`${budgets.length} budget${budgets.length !== 1 ? "s" : ""}`} />
          <StatCard icon={ArrowDownRight} label="Total Spent" value={currency(totalBudgetSpent)} variant="expense" />
          <StatCard icon={Wallet} label="Total Remaining" value={currency(totalBudgetAllocated - totalBudgetSpent)} variant={(totalBudgetAllocated - totalBudgetSpent) >= 0 ? "income" : "expense"} />
        </div>

        {budgetStats.length === 0 ? (
          <Card><CardContent className="p-0">
            <EmptyState icon={Target} title="No budgets yet" description='Click "New Budget" above to create your first one.' />
          </CardContent></Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {budgetStats.map((b) => {
              const pct = b.allocatedAmount > 0 ? Math.min(100, (b.spent / b.allocatedAmount) * 100) : 0;
              return (
                <Card key={b.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-base">{b.name}</CardTitle>
                        {b.description && <CardDescription>{b.description}</CardDescription>}
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setModal({ title: "Edit Budget", fields: [{ name: "name", label: "Budget Name", default: b.name, required: true }, { name: "allocatedAmount", label: "Allocated Amount (BHD)", type: "number", default: String(b.allocatedAmount), required: true }, { name: "description", label: "Description", default: b.description || "", placeholder: "Budget description" }], onSubmit: (v) => editBudget(b.id, v.name, parseFloat(v.allocatedAmount), v.description) })}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-600" onClick={() => deleteBudget(b.id, b.name)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                        <span>Usage</span>
                        <span className={cn("font-semibold", pct > 90 && "text-red-500")}>{Math.round(pct)}%</span>
                      </div>
                      <Progress value={pct} className={cn("h-2", pct > 90 && "[&>div]:bg-red-500")} />
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div><p className="text-[11px] font-semibold text-muted-foreground uppercase">Allocated</p><p className="text-sm font-bold tabular-nums">{currency(b.allocatedAmount)}</p></div>
                      <div><p className="text-[11px] font-semibold text-muted-foreground uppercase">Spent</p><p className="text-sm font-bold tabular-nums text-red-600">{currency(b.spent)}</p></div>
                      <div><p className="text-[11px] font-semibold text-muted-foreground uppercase">Left</p><p className={cn("text-sm font-bold tabular-nums", b.remaining >= 0 ? "text-emerald-600" : "text-red-600")}>{currency(b.remaining)}</p></div>
                    </div>
                    <Button size="sm" className="w-full" onClick={() => setModal({ title: "Add Spending — " + b.name, fields: [{ name: "amount", label: "Amount (BHD)", type: "number", placeholder: "0.000", required: true }, { name: "date", label: "Date", type: "date", default: new Date().toISOString().split("T")[0], required: true }, { name: "description", label: "Description", placeholder: "What was this for?", required: true }], onSubmit: (v) => addBudgetSpending(b.id, parseFloat(v.amount), v.date, v.description) })}>
                      <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Spending
                    </Button>
                    {(b.spending || []).length > 0 && (
                      <div className="rounded-lg border overflow-x-auto">
                        <Table>
                          <TableHeader><TableRow className="bg-muted/50"><TableHead>Date</TableHead><TableHead>Amount</TableHead><TableHead>Description</TableHead><TableHead className="w-10" /></TableRow></TableHeader>
                          <TableBody>
                            {[...(b.spending || [])].reverse().map((s) => (
                              <TableRow key={s.id}>
                                <TableCell className="text-muted-foreground text-xs">{formatDate(s.date)}</TableCell>
                                <TableCell><Badge variant="destructive" className="tabular-nums text-xs">{currency(s.amount)}</Badge></TableCell>
                                <TableCell className="text-xs">{s.description}</TableCell>
                                <TableCell>
                                  <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-red-600" onClick={() => deleteBudgetSpending(s.id, s.amount)}>
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // --- Recurring View ---
  function RecurringView() {
    const activeRev = recurringRevenue.filter((r) => r.active);
    const activeExp = recurringExpenses.filter((r) => r.active);

    // Revenue counts only what we're actually collecting.
    // - General (untagged) active items: flow direct to bank, no payment tracking — count if active.
    // - Project-linked items: only count if at least one period has been paid (validated as flowing).
    const validatedRev = activeRev.filter((r) => {
      if (!r.projectId) return true;
      return recurringRevenuePayments.some((rp) => rp.recurringRevenueId === r.id);
    });
    const unvalidatedCount = activeRev.length - validatedRev.length;

    // Monthly run-rate: yearly items / 12, monthly items as-is. Revenue uses validated-only.
    const monthlyRevRate = validatedRev.reduce((a, r) => a + (r.frequency === "yearly" ? r.amount / 12 : r.amount), 0);
    const monthlyExpRate = activeExp.reduce((a, r) => a + (r.frequency === "yearly" ? r.amount / 12 : r.amount), 0);
    const netMonthlyRate = monthlyRevRate - monthlyExpRate;

    // Year potential / cost (capped to current year). Revenue uses validated-only.
    const yearRevPotential = validatedRev.reduce((a, r) => a + getYearPotentialCount(r.startDate, r.frequency) * r.amount, 0);
    const yearExpCost = activeExp.reduce((a, r) => a + getYearPotentialCount(r.startDate, r.frequency) * r.amount, 0);

    // Cash actually collected from project-linked recurring revenue
    const totalRevCollected = recurringRevenuePayments.reduce((a, rp) => a + rp.amount, 0);
    // Cash actually paid out on project-linked recurring expenses (period-tracked subset)
    const totalExpPaidOut = recurringExpensePayments.reduce((a, ep) => a + ep.amount, 0);

    // Accrual cost across all generated periods (matches profit calculation)
    const accrualExpTotal = recurringExpenses.reduce(
      (a, r) => a + (r.active ? generateRecurringPeriods(r.startDate, r.frequency).length * r.amount : 0),
      0,
    );

    // Pending revenue: sum of active project-linked unpaid periods × amount
    const pendingProjectRev = recurringRevenue
      .filter((r) => r.active && r.projectId && r.startDate)
      .reduce((a, r) => {
        const periods = generateRecurringPeriods(r.startDate, r.frequency);
        const paid = recurringRevenuePayments.filter((rp) => rp.recurringRevenueId === r.id).length;
        return a + Math.max(0, periods.length - paid) * r.amount;
      }, 0);

    return (
      <div className="animate-fade-in-up space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Recurring</h1>
            <p className="text-sm text-muted-foreground">{recurringRevenue.length} revenue &middot; {recurringExpenses.length} expense items &middot; {activeRev.length + activeExp.length} active</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={ArrowUpRight} label="Revenue Collected" value={currency(totalRevCollected)} variant="income" sub={pendingProjectRev > 0 ? `+ ${currency(pendingProjectRev)} pending` : "All paid"} />
          <StatCard icon={ArrowDownRight} label="Expense Cost (accrual)" value={currency(accrualExpTotal)} variant="expense" sub={totalExpPaidOut > 0 ? `${currency(totalExpPaidOut)} paid out` : "All periods counted as cost"} />
          <StatCard icon={Repeat} label="Net Monthly Run-rate" value={currency(netMonthlyRate)} variant={netMonthlyRate >= 0 ? "income" : "expense"} sub={`${currency(monthlyRevRate)} in / ${currency(monthlyExpRate)} out${unvalidatedCount > 0 ? ` · ${unvalidatedCount} unpaid excluded` : ""}`} />
          <StatCard icon={CircleDollarSign} label="Year Potential" value={currency(yearRevPotential)} variant="highlight" sub={`Net ${currency(yearRevPotential - yearExpCost)} · only validated streams`} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Active Revenue Streams" value={String(activeRev.length)} variant={activeRev.length > 0 ? "income" : "default"} sub={`${activeRev.filter((r) => r.frequency === "monthly").length} monthly · ${activeRev.filter((r) => r.frequency === "yearly").length} yearly`} />
          <StatCard label="Active Expense Streams" value={String(activeExp.length)} variant={activeExp.length > 0 ? "expense" : "default"} sub={`${activeExp.filter((r) => r.frequency === "monthly").length} monthly · ${activeExp.filter((r) => r.frequency === "yearly").length} yearly`} />
          <StatCard label="Tagged to Projects" value={String(recurringRevenue.filter((r) => r.projectId).length + recurringExpenses.filter((r) => r.projectId).length)} variant="default" sub="Credited to project profit" />
          <StatCard label="General (Untagged)" value={String(recurringRevenue.filter((r) => !r.projectId).length + recurringExpenses.filter((r) => !r.projectId).length)} variant="default" sub="Flow direct to bank" />
        </div>

        <Tabs defaultValue="revenue" className="w-full">
          <TabsList className="w-full sm:w-auto">
            <TabsTrigger value="revenue" className="flex-1 sm:flex-initial">Revenue ({recurringRevenue.length})</TabsTrigger>
            <TabsTrigger value="expenses" className="flex-1 sm:flex-initial">Expenses ({recurringExpenses.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="revenue" className="mt-4">
            <Card>
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Recurring Revenue</CardTitle>
                  <Button size="sm" onClick={() => setModal({
                    title: "Add Recurring Revenue",
                    fields: [
                      { name: "description", label: "Description", placeholder: "e.g. Monthly retainer", required: true },
                      { name: "amount", label: "Amount (BHD)", type: "number", placeholder: "0.000", required: true },
                      { name: "frequency", label: "Frequency", type: "select", options: ["monthly", "yearly"], default: "monthly", required: true },
                      { name: "projectId", label: "Project (optional)", type: "select", options: projects, placeholder: "General (no project)", default: "" },
                      { name: "startDate", label: "Start Date", type: "date", default: new Date().toISOString().split("T")[0], required: true },
                      { name: "endDate", label: "End Date (optional, triggers expiry alert)", type: "date" },
                      { name: "domainName", label: "Add Domain? (optional)", placeholder: "e.g. example.com — leave blank to skip" },
                      { name: "domainExpiry", label: "Domain Expiry Date (only if domain set)", type: "date" },
                    ],
                    onSubmit: (v) => addRecurringRevenue(v.projectId || null, parseFloat(v.amount), v.frequency, v.description, v.startDate, v.endDate || null, v.domainName || null, v.domainExpiry || null),
                  })}>
                    <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Revenue
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {recurringRevenue.length === 0 ? (
                  <EmptyState icon={Repeat} title="No recurring revenue" description="Add a recurring revenue stream to track projected income." />
                ) : (
                  <div className="rounded-lg border overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50"><TableHead>Description</TableHead><TableHead>Amount</TableHead><TableHead>Frequency</TableHead><TableHead>Project</TableHead><TableHead>Ends</TableHead><TableHead>Status</TableHead><TableHead className="w-10" /></TableRow>
                      </TableHeader>
                      <TableBody>
                        {recurringRevenue.map((item) => {
                          const days = item.endDate ? daysUntil(item.endDate) : null;
                          const threshold = reminderThresholdDays(item.frequency);
                          const flagged = item.active && days !== null && days <= threshold;
                          const hasPayments = recurringRevenuePayments.some((rp) => rp.recurringRevenueId === item.id);
                          // Status: Paused if inactive, Unpaid if project-linked active but no payments yet, Active otherwise
                          let statusLabel, statusClass;
                          if (!item.active) { statusLabel = "Paused"; statusClass = ""; }
                          else if (item.projectId && !hasPayments) { statusLabel = "Unpaid"; statusClass = "bg-amber-100 text-amber-700 hover:bg-amber-100"; }
                          else { statusLabel = "Active"; statusClass = "bg-emerald-100 text-emerald-700 hover:bg-emerald-100"; }
                          const expanded = recurringExpandedId === item.id;
                          const periods = item.startDate ? generateRecurringPeriods(item.startDate, item.frequency) : [];
                          const paidItems = recurringRevenuePayments.filter((rp) => rp.recurringRevenueId === item.id);
                          return (
                          <React.Fragment key={item.id}>
                          <TableRow>
                            <TableCell className="font-medium">{item.description}</TableCell>
                            <TableCell className="text-emerald-600 tabular-nums font-semibold">{currency(item.amount)}</TableCell>
                            <TableCell><Badge variant="outline">{item.frequency}</Badge></TableCell>
                            <TableCell className="text-muted-foreground">{projects.find((p) => p.id === item.projectId)?.name || "General"}</TableCell>
                            <TableCell>
                              {item.endDate ? (
                                <span className={cn("text-xs tabular-nums", flagged ? "text-red-600 font-semibold" : "text-muted-foreground")}>
                                  {formatDate(item.endDate)}{flagged ? ` · ${formatExpiryDistance(days)}` : ""}
                                </span>
                              ) : <span className="text-muted-foreground text-xs">—</span>}
                            </TableCell>
                            <TableCell>
                              <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => toggleRecurringRevenue(item.id, item.active)}>
                                <Badge variant={item.active ? "default" : "secondary"} className={cn(statusClass)}>
                                  {statusLabel}
                                </Badge>
                              </Button>
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                <Button variant="ghost" size="sm" className={cn("h-8 px-2 text-xs gap-1", expanded && "bg-muted")} title="Mark periods received" onClick={() => setRecurringExpandedId(expanded ? null : item.id)}>
                                  <CheckCircle2 className="h-3.5 w-3.5" />{paidItems.length > 0 ? `${paidItems.length}` : ""}
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8" title="Edit" onClick={() => setModal({
                                  title: "Edit Recurring Revenue",
                                  fields: [
                                    { name: "description", label: "Description", required: true, default: item.description },
                                    { name: "amount", label: "Amount (BHD)", type: "number", placeholder: "0.000", required: true, default: String(item.amount) },
                                    { name: "frequency", label: "Frequency", type: "select", options: ["monthly", "yearly"], default: item.frequency, required: true },
                                    { name: "projectId", label: "Project (optional)", type: "select", options: projects, placeholder: "General (no project)", default: item.projectId || "" },
                                    { name: "startDate", label: "Start Date", type: "date", default: item.startDate || "", required: true },
                                    { name: "endDate", label: "End Date (optional)", type: "date", default: item.endDate || "" },
                                  ],
                                  onSubmit: (v) => editRecurringRevenue(item.id, parseFloat(v.amount), v.frequency, v.description, v.startDate || null, v.endDate || null, v.projectId || null),
                                })}>
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-600" onClick={() => deleteRecurringRevenue(item.id, item.description)}>
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                          {expanded && (
                            <TableRow>
                              <TableCell colSpan={7} className="bg-muted/20 p-0">
                                {!item.startDate ? (
                                  <p className="text-sm text-muted-foreground p-4">Set a start date to track received payments per period.</p>
                                ) : (
                                  <div className="overflow-x-auto">
                                    <Table>
                                      <TableHeader><TableRow className="bg-muted/30"><TableHead>Period</TableHead><TableHead>Amount</TableHead><TableHead>Status</TableHead><TableHead className="w-32 text-right">Action</TableHead></TableRow></TableHeader>
                                      <TableBody>
                                        {[...periods].reverse().map((periodDate) => {
                                          const payment = paidItems.find((rp) => rp.periodDate === periodDate);
                                          const isPaid = !!payment;
                                          return (
                                            <TableRow key={periodDate} className={cn(isPaid && "bg-emerald-50/30")}>
                                              <TableCell className="font-medium">{formatPeriodLabel(periodDate, item.frequency)}</TableCell>
                                              <TableCell className="tabular-nums text-muted-foreground">{currency(item.amount)}</TableCell>
                                              <TableCell><Badge className={cn("font-medium", isPaid ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-100" : "bg-amber-100 text-amber-700 hover:bg-amber-100")}>{isPaid ? "Received" : "Pending"}</Badge></TableCell>
                                              <TableCell className="text-right">
                                                <Button variant="ghost" size="sm" className={cn("h-7 text-xs gap-1", isPaid ? "text-muted-foreground hover:text-red-600" : "text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50")} onClick={() => toggleRecurringRevPayment(item, periodDate, payment)}>
                                                  {isPaid ? <><X className="h-3 w-3" />Unmark</> : <><CheckCircle2 className="h-3 w-3" />Mark Received</>}
                                                </Button>
                                              </TableCell>
                                            </TableRow>
                                          );
                                        })}
                                      </TableBody>
                                    </Table>
                                  </div>
                                )}
                              </TableCell>
                            </TableRow>
                          )}
                          </React.Fragment>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="expenses" className="mt-4">
            <Card>
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Recurring Expenses</CardTitle>
                  <Button size="sm" onClick={() => setModal({
                    title: "Add Recurring Expense",
                    fields: [
                      { name: "description", label: "Description", placeholder: "e.g. Office rent", required: true },
                      { name: "amount", label: "Amount (BHD)", type: "number", placeholder: "0.000", required: true },
                      { name: "frequency", label: "Frequency", type: "select", options: ["monthly", "yearly"], default: "monthly", required: true },
                      { name: "projectId", label: "Project (optional)", type: "select", options: projects, placeholder: "General (no project)", default: "" },
                      { name: "startDate", label: "Start Date", type: "date", default: new Date().toISOString().split("T")[0], required: true },
                      { name: "endDate", label: "End Date (optional)", type: "date" },
                    ],
                    onSubmit: (v) => addRecurringExpense(v.projectId || null, parseFloat(v.amount), v.frequency, v.description, v.startDate, v.endDate || null),
                  })}>
                    <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Expense
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {recurringExpenses.length === 0 ? (
                  <EmptyState icon={Repeat} title="No recurring expenses" description="Add recurring expenses to track projected costs." />
                ) : (
                  <div className="rounded-lg border overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50"><TableHead>Description</TableHead><TableHead>Amount</TableHead><TableHead>Frequency</TableHead><TableHead>Project</TableHead><TableHead>Ends</TableHead><TableHead>Status</TableHead><TableHead className="w-10" /></TableRow>
                      </TableHeader>
                      <TableBody>
                        {recurringExpenses.map((item) => {
                          const expanded = recurringExpandedId === `exp-${item.id}`;
                          const periods = item.startDate ? generateRecurringPeriods(item.startDate, item.frequency) : [];
                          const paidItems = recurringExpensePayments.filter((ep) => ep.recurringExpenseId === item.id);
                          return (
                          <React.Fragment key={item.id}>
                          <TableRow>
                            <TableCell className="font-medium">{item.description}</TableCell>
                            <TableCell className="text-red-600 tabular-nums font-semibold">{currency(item.amount)}</TableCell>
                            <TableCell><Badge variant="outline">{item.frequency}</Badge></TableCell>
                            <TableCell className="text-muted-foreground">{projects.find((p) => p.id === item.projectId)?.name || "General"}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{item.endDate ? formatDate(item.endDate) : "—"}</TableCell>
                            <TableCell>
                              <Button variant="ghost" size="sm" onClick={() => toggleRecurringExpense(item.id, item.active)}>
                                <Badge variant={item.active ? "default" : "secondary"} className={cn(item.active && "bg-emerald-100 text-emerald-700 hover:bg-emerald-100")}>
                                  {item.active ? "Active" : "Paused"}
                                </Badge>
                              </Button>
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                <Button variant="ghost" size="sm" className={cn("h-8 px-2 text-xs gap-1", expanded && "bg-muted")} title="Mark periods paid" onClick={() => setRecurringExpandedId(expanded ? null : `exp-${item.id}`)}>
                                  <CheckCircle2 className="h-3.5 w-3.5" />{paidItems.length > 0 ? `${paidItems.length}` : ""}
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8" title="Edit" onClick={() => setModal({
                                  title: "Edit Recurring Expense",
                                  fields: [
                                    { name: "description", label: "Description", required: true, default: item.description },
                                    { name: "amount", label: "Amount (BHD)", type: "number", placeholder: "0.000", required: true, default: String(item.amount) },
                                    { name: "frequency", label: "Frequency", type: "select", options: ["monthly", "yearly"], default: item.frequency, required: true },
                                    { name: "projectId", label: "Project (optional)", type: "select", options: projects, placeholder: "General (no project)", default: item.projectId || "" },
                                    { name: "startDate", label: "Start Date", type: "date", default: item.startDate || "", required: true },
                                    { name: "endDate", label: "End Date (optional)", type: "date", default: item.endDate || "" },
                                  ],
                                  onSubmit: (v) => editRecurringExpense(item.id, parseFloat(v.amount), v.frequency, v.description, v.startDate || null, v.endDate || null, v.projectId || null),
                                })}>
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-600" onClick={() => deleteRecurringExpense(item.id, item.description)}>
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                          {expanded && (
                            <TableRow>
                              <TableCell colSpan={7} className="bg-muted/20 p-0">
                                {!item.startDate ? (
                                  <p className="text-sm text-muted-foreground p-4">Set a start date to track paid periods.</p>
                                ) : (
                                  <div className="overflow-x-auto">
                                    <Table>
                                      <TableHeader><TableRow className="bg-muted/30"><TableHead>Period</TableHead><TableHead>Amount</TableHead><TableHead>Status</TableHead><TableHead className="w-32 text-right">Action</TableHead></TableRow></TableHeader>
                                      <TableBody>
                                        {[...periods].reverse().map((periodDate) => {
                                          const payment = paidItems.find((ep) => ep.periodDate === periodDate);
                                          const isPaid = !!payment;
                                          return (
                                            <TableRow key={periodDate} className={cn(isPaid && "bg-orange-50/30")}>
                                              <TableCell className="font-medium">{formatPeriodLabel(periodDate, item.frequency)}</TableCell>
                                              <TableCell className="tabular-nums text-muted-foreground">{currency(item.amount)}</TableCell>
                                              <TableCell><Badge className={cn("font-medium", isPaid ? "bg-orange-100 text-orange-700 hover:bg-orange-100" : "bg-amber-100 text-amber-700 hover:bg-amber-100")}>{isPaid ? "Paid" : "Pending"}</Badge></TableCell>
                                              <TableCell className="text-right">
                                                <Button variant="ghost" size="sm" className={cn("h-7 text-xs gap-1", isPaid ? "text-muted-foreground hover:text-red-600" : "text-orange-600 hover:text-orange-700 hover:bg-orange-50")} onClick={() => toggleRecurringExpPayment(item, periodDate, payment)}>
                                                  {isPaid ? <><X className="h-3 w-3" />Unmark</> : <><CheckCircle2 className="h-3 w-3" />Mark Paid</>}
                                                </Button>
                                              </TableCell>
                                            </TableRow>
                                          );
                                        })}
                                      </TableBody>
                                    </Table>
                                  </div>
                                )}
                              </TableCell>
                            </TableRow>
                          )}
                          </React.Fragment>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    );
  }

  // --- Domains View ---
  // Color for a due-date badge by urgency, relative to the item's own reminder lead time.
  const dueBadgeClass = (days, lead = 30) =>
    days === null ? "bg-muted text-muted-foreground hover:bg-muted"
      : days < 0 ? "bg-red-100 text-red-700 hover:bg-red-100"
      : days <= Math.max(3, Math.round(lead / 3)) ? "bg-orange-100 text-orange-700 hover:bg-orange-100"
      : days <= lead ? "bg-amber-100 text-amber-700 hover:bg-amber-100"
      : "bg-emerald-100 text-emerald-700 hover:bg-emerald-100";
  // Reminder lead for a timeline entry (domains renew yearly → 3 months).
  const entryLead = (e) => (e.kind === "domain" ? 90 : paymentLeadDays(e.item.frequency));

  function PaymentsView() {
    const paymentFields = (defaults = {}) => [
      { name: "direction", label: "Direction", type: "select", options: [{ id: "outgoing", name: "Outgoing (we pay)" }, { id: "incoming", name: "Incoming (we receive)" }], default: defaults.direction || "outgoing", required: true },
      { name: "name", label: "Name / Description", placeholder: "e.g. Apple Developer Program", required: true, default: defaults.name || "" },
      { name: "amount", label: "Amount (BHD)", type: "number", placeholder: "0.000", required: true, allowZero: true, default: defaults.amount !== undefined && defaults.amount !== null ? String(defaults.amount) : "" },
      { name: "frequency", label: "Frequency", type: "select", options: PAYMENT_FREQUENCIES, default: defaults.frequency || "yearly", required: true },
      { name: "startDate", label: "First due / start date", type: "date", required: true, default: defaults.startDate || "" },
      { name: "endDate", label: "End date (optional — blank = recurs until you close it)", type: "date", default: defaults.endDate || "" },
      { name: "projectId", label: "Link to project (optional)", type: "select", options: projects, placeholder: "No project link", default: defaults.projectId || "" },
      { name: "notes", label: "Notes (optional)", placeholder: "Anything else", default: defaults.notes || "" },
    ];

    const openAdd = (direction = "outgoing") => setModal({
      title: "Add Payment",
      fields: paymentFields({ direction }),
      onSubmit: (v) => addPaymentItem(v.direction, "other", v.name, parseFloat(v.amount), v.frequency, v.startDate, v.endDate || null, v.projectId || null, v.notes || null),
    });
    const openEdit = (item) => setModal({
      title: "Edit Payment",
      fields: paymentFields(item),
      onSubmit: (v) => editPaymentItem(item.id, v.direction, item.category || "other", v.name, parseFloat(v.amount), v.frequency, v.startDate, v.endDate || null, v.projectId || null, item.active, v.notes || null),
    });

    // "Due soon" = within the item's own reminder lead (monthly 2wk, yearly 3mo, one-time 30d).
    const inWindow = (e) => e.days !== null && e.days >= 0 && e.days <= entryLead(e);
    const dueSoonCount = paymentTimeline.filter(inWindow).length;
    const overdueCount = paymentTimeline.filter((e) => e.days !== null && e.days < 0).length;
    const outSoon = paymentTimeline.filter((e) => (inWindow(e) || e.days < 0) && (e.kind === "domain" || e.item.direction === "outgoing")).reduce((a, e) => a + (e.kind === "domain" ? (e.domain.renewalCost || 0) : e.item.amount), 0);
    const inSoon = paymentTimeline.filter((e) => e.kind === "schedule" && e.item.direction === "incoming" && (inWindow(e) || e.days < 0)).reduce((a, e) => a + e.item.amount, 0);

    // Annualized totals (run-rate): monthly ×12, yearly ×1; one-time excluded (not recurring).
    const activeSched = paymentSchedule.filter((i) => i.active);
    const annualize = (i) => i.frequency === "monthly" ? i.amount * 12 : i.frequency === "yearly" ? i.amount : 0;
    const domainAnnual = domains.reduce((a, d) => a + (d.renewalCost || 0), 0); // domains renew yearly
    const yearOutgoing = activeSched.filter((i) => i.direction === "outgoing").reduce((a, i) => a + annualize(i), 0) + domainAnnual;
    const yearIncoming = activeSched.filter((i) => i.direction === "incoming").reduce((a, i) => a + annualize(i), 0);
    const yearNet = yearIncoming - yearOutgoing;

    // Frequency-aware groups: an item only enters "Due soon" once inside its lead window.
    const buckets = [
      { key: "overdue", label: "Overdue", test: (e) => e.days !== null && e.days < 0 },
      { key: "soon", label: "Due soon", test: (e) => inWindow(e) },
      { key: "scheduled", label: "Scheduled (not due yet)", test: (e) => e.days === null || e.days > entryLead(e) },
    ];

    const DirectionIcon = ({ entry, className }) => {
      if (entry.kind === "domain") return <Globe className={cn("h-4 w-4 text-indigo-500", className)} />;
      return entry.item.direction === "incoming"
        ? <ArrowDownRight className={cn("h-4 w-4 text-emerald-600", className)} />
        : <ArrowUpRight className={cn("h-4 w-4 text-red-500", className)} />;
    };

    const TimelineRow = ({ entry }) => {
      const project = entry.kind === "schedule" ? projects.find((p) => p.id === entry.item.projectId) : projects.find((p) => p.id === entry.domain.projectId);
      const title = entry.kind === "domain" ? entry.domain.name : entry.item.name;
      const meta = entry.kind === "domain"
        ? `Domain renewal${entry.domain.registrar ? ` · ${entry.domain.registrar}` : ""}`
        : frequencyLabel(entry.item.frequency);
      return (
        <div className="flex flex-col gap-2 rounded-lg border bg-card px-4 py-3 sm:flex-row sm:items-center sm:gap-3">
          <div className="flex min-w-0 items-center gap-3 sm:flex-1">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted/60">
              <DirectionIcon entry={entry} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium truncate">{title}</span>
                {entry.kind === "schedule" && <Badge variant="outline" className="text-[10px] capitalize">{entry.item.direction}</Badge>}
              </div>
              <p className="text-xs text-muted-foreground truncate">
                {meta}{project ? ` · ${project.name}` : ""}
              </p>
            </div>
            <div className="text-right shrink-0 sm:hidden">
              {entry.kind === "schedule"
                ? <p className={cn("font-semibold tabular-nums text-sm", entry.item.direction === "incoming" ? "text-emerald-700" : "text-red-600")}>{currency(entry.item.amount)}</p>
                : <p className="font-semibold tabular-nums text-sm text-red-600">{entry.domain.renewalCost > 0 ? currency(entry.domain.renewalCost) : "renewal"}</p>}
              <p className="text-[11px] text-muted-foreground tabular-nums">{formatDate(entry.dueDate)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:shrink-0">
            <div className="hidden text-right sm:block">
              {entry.kind === "schedule"
                ? <p className={cn("font-semibold tabular-nums text-sm", entry.item.direction === "incoming" ? "text-emerald-700" : "text-red-600")}>{currency(entry.item.amount)}</p>
                : <p className="font-semibold tabular-nums text-sm text-red-600">{entry.domain.renewalCost > 0 ? currency(entry.domain.renewalCost) : "renewal"}</p>}
              <p className="text-[11px] text-muted-foreground tabular-nums">{formatDate(entry.dueDate)}</p>
            </div>
            <Badge className={cn("tabular-nums shrink-0", dueBadgeClass(entry.days, entryLead(entry)))}>{formatExpiryDistance(entry.days)}</Badge>
            <div className="ml-auto flex items-center gap-1 sm:ml-0">
              {entry.kind === "schedule" ? (
                <>
                  <Button size="sm" variant="ghost" className="h-8 w-8 p-0 shrink-0" title="Edit this payment's amount (won't change already-paid periods)" disabled={loading} onClick={() => setModal({
                    title: `Edit amount — ${entry.item.name}`,
                    fields: [{ name: "amount", label: "Amount (BHD)", type: "number", placeholder: "0.000", required: true, allowZero: true, default: String(entry.item.amount) }],
                    onSubmit: (v) => setPaymentItemAmount(entry.item.id, parseFloat(v.amount)),
                  })}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="sm" variant="outline" className="h-8 shrink-0" disabled={loading} onClick={() => togglePaymentPaid(entry.item, entry.dueDate, null)}>
                    <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Mark paid
                  </Button>
                </>
              ) : (
                <Button size="sm" variant="outline" className="h-8 shrink-0" disabled={loading} onClick={() => renewDomain(entry.domain)}>
                  <RotateCcw className="mr-1 h-3.5 w-3.5" /> Renew
                </Button>
              )}
            </div>
          </div>
        </div>
      );
    };

    // Management table for a given direction (schedule items only; domains live in the Domains tab).
    const ManageList = ({ direction }) => {
      const items = paymentSchedule
        .filter((i) => i.direction === direction)
        .sort((a, b) => Number(b.active) - Number(a.active) || (a.name || "").localeCompare(b.name || ""));
      if (items.length === 0) {
        return <EmptyState icon={direction === "incoming" ? ArrowDownRight : ArrowUpRight} title={`No ${direction} items`} description={`Add an ${direction} payment to start tracking it.`} action={<Button onClick={() => openAdd(direction)}><Plus className="mr-1.5 h-4 w-4" /> Add {direction === "incoming" ? "Incoming" : "Outgoing"}</Button>} />;
      }
      return (
        <div className="space-y-2">
          {items.map((item) => {
            const paid = paidPeriodsByScheduleItem[item.id] || new Set();
            const { overdueCount, paidCount, occurrences, currentPeriod, currentPaid, nextPeriod } = paymentItemStatus(item, paid);
            const project = projects.find((p) => p.id === item.projectId);
            const expanded = paymentsExpandedId === item.id;
            const lead = paymentLeadDays(item.frequency);
            const currentDays = currentPeriod ? daysUntil(currentPeriod) : null;
            // the saved payment for the current period (lets us toggle it back to unpaid)
            const currentPayment = paymentSchedulePayments.find((pp) => pp.paymentScheduleId === item.id && pp.periodDate === currentPeriod);
            return (
              <div key={item.id} className={cn("rounded-lg border", !item.active && "opacity-60")}>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
                  <button className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md hover:bg-muted" onClick={() => setPaymentsExpandedId(expanded ? null : item.id)} title="Show payment history">
                    <ChevronDown className={cn("h-4 w-4 transition-transform", expanded && "rotate-180")} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium truncate">{item.name}</span>
                      <Badge variant="outline" className="text-[10px]">{frequencyLabel(item.frequency)}</Badge>
                      {!item.active && <Badge className="bg-muted text-muted-foreground text-[10px] hover:bg-muted">Closed</Badge>}
                      {overdueCount > 0 && item.active && <Badge className="bg-red-100 text-red-700 text-[10px] hover:bg-red-100">{overdueCount} overdue</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {currency(item.amount)}
                      {project ? ` · ${project.name}` : ""}
                      {item.endDate ? ` · ends ${formatDate(item.endDate)}` : ""}
                      {` · ✓ ${paidCount} paid`}
                    </p>
                  </div>
                  <div className="text-right shrink-0 hidden sm:block min-w-[92px]">
                    {currentPaid ? (
                      <>
                        <p className="text-[11px] uppercase tracking-wide text-emerald-600">Paid this period</p>
                        <p className="text-xs tabular-nums text-muted-foreground flex items-center gap-1 justify-end">
                          <Clock className="h-3 w-3" />{nextPeriod ? `Next ${formatDate(nextPeriod)}` : "No further dues"}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{currentDays !== null && currentDays < 0 ? "Overdue" : "Due"}</p>
                        <p className="text-xs tabular-nums">{currentPeriod ? formatDate(currentPeriod) : "—"}</p>
                      </>
                    )}
                  </div>
                  {item.active && currentPeriod && !currentPaid && (
                    <Badge className={cn("tabular-nums shrink-0", dueBadgeClass(currentDays, lead))}>{formatExpiryDistance(currentDays)}</Badge>
                  )}
                  {item.active && currentPaid && (
                    <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 shrink-0 gap-1" title={nextPeriod ? "Next available to pay" : undefined}>
                      <Clock className="h-3 w-3" />{nextPeriod ? formatDate(nextPeriod) : "done"}
                    </Badge>
                  )}
                  <div className="flex w-full items-center justify-end gap-1 shrink-0 sm:w-auto">
                    {item.active && currentPeriod && (
                      currentPaid ? (
                        <Button size="sm" variant="ghost" className="h-8 text-muted-foreground" disabled={loading} onClick={() => togglePaymentPaid(item, currentPeriod, currentPayment)} title={`Mark ${formatPeriodLabel(currentPeriod, item.frequency)} unpaid`}>
                          <RotateCcw className="mr-1 h-3.5 w-3.5" /> Mark unpaid
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" className="h-8" disabled={loading} onClick={() => togglePaymentPaid(item, currentPeriod, null)}>
                          <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Mark paid
                        </Button>
                      )
                    )}
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(item)} title="Edit"><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setPaymentItemActive(item)} title={item.active ? "Close / end" : "Reopen"}>
                      {item.active ? <Ban className="h-3.5 w-3.5" /> : <RotateCcw className="h-3.5 w-3.5" />}
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-600" onClick={() => deletePaymentItem(item.id, item.name)} title="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>
                {expanded && (() => {
                  const todayISO = toISODate(new Date());
                  const upcoming = occurrences.filter((o) => o > todayISO).slice(0, 3);   // next few (pre-pay)
                  const history = occurrences.filter((o) => o <= todayISO).reverse();     // all past + current, newest first
                  const occSet = new Set(occurrences);
                  // Paid records that don't line up with the current occurrence grid (e.g. after a start-date edit).
                  const orphanRows = paymentSchedulePayments.filter((pp) => pp.paymentScheduleId === item.id && !occSet.has(pp.periodDate));
                  const allRows = paymentSchedulePayments.filter((pp) => pp.paymentScheduleId === item.id);
                  const chip = (occ, isFuture) => {
                    const existing = paymentSchedulePayments.find((pp) => pp.paymentScheduleId === item.id && pp.periodDate === occ);
                    const overdue = !existing && !isFuture;
                    return (
                      <button
                        key={occ}
                        disabled={loading}
                        onClick={() => togglePaymentPaid(item, occ, existing)}
                        className={cn(
                          "rounded-md border px-2 py-1 text-[11px] tabular-nums transition-colors",
                          existing ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : overdue ? "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                            : "border-input bg-card text-muted-foreground hover:bg-muted",
                        )}
                        title={existing ? `Paid ${currency(existing.amount ?? item.amount)} — click to mark unpaid` : (overdue ? "Overdue — click to mark paid" : "Upcoming — click to mark paid early")}
                      >
                        {existing ? <CheckCircle2 className="mr-1 inline h-3 w-3" /> : null}
                        {formatDate(occ)}
                        {existing ? <span className="ml-1 opacity-70">{currency(existing.amount ?? item.amount)}</span> : null}
                      </button>
                    );
                  };
                  return (
                    <div className="border-t bg-muted/30 px-4 py-3 space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <p className="text-[11px] text-muted-foreground">
                          Starts {item.startDate ? formatDate(item.startDate) : "—"} · {frequencyLabel(item.frequency)} · click any period to toggle. Wrong start date? Edit (pencil).
                        </p>
                        <div className="flex gap-1.5">
                          <Button size="sm" variant="outline" className="h-7 text-xs" disabled={loading || occurrences.length === 0} onClick={() => markPaidThrough(item, occurrences, todayISO)} title="Mark every period up to today as paid">
                            <CheckCircle2 className="mr-1 h-3 w-3" /> Catch up to today
                          </Button>
                          <Button size="sm" variant="ghost" className="h-7 text-xs text-muted-foreground hover:text-red-600" disabled={loading || allRows.length === 0} onClick={() => clearPayments(item, allRows, "Clear all payments")}>
                            Clear all
                          </Button>
                        </div>
                      </div>
                      {occurrences.length === 0 ? (
                        <p className="text-xs text-muted-foreground">No occurrences yet — set a start date.</p>
                      ) : (
                        <>
                          {upcoming.length > 0 && (
                            <div>
                              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Upcoming</p>
                              <div className="flex flex-wrap gap-1.5">{upcoming.map((o) => chip(o, true))}</div>
                            </div>
                          )}
                          <div>
                            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">History ({history.length})</p>
                            <div className="flex flex-wrap gap-1.5">{history.map((o) => chip(o, false))}</div>
                          </div>
                        </>
                      )}
                      {orphanRows.length > 0 && (
                        <div className="rounded-md border border-amber-200 bg-amber-50/60 p-2">
                          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-amber-700">Unmatched paid records ({orphanRows.length})</p>
                          <p className="mb-1.5 text-[11px] text-amber-700/80">Paid for dates that don't match the current schedule (start date or frequency changed since). Click to remove.</p>
                          <div className="flex flex-wrap gap-1.5">
                            {[...orphanRows].sort((a, b) => (b.periodDate || "").localeCompare(a.periodDate || "")).map((pp) => (
                              <button key={pp.id} disabled={loading} onClick={() => togglePaymentPaid(item, pp.periodDate, pp)} className="rounded-md border border-amber-300 bg-amber-100 px-2 py-1 text-[11px] tabular-nums text-amber-800 hover:bg-amber-200" title={`Paid ${currency(pp.amount ?? item.amount)} for ${formatDate(pp.periodDate)} — click to remove`}>
                                <X className="mr-1 inline h-3 w-3" />{formatDate(pp.periodDate)}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            );
          })}
        </div>
      );
    };

    return (
      <div className="animate-fade-in-up space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Payments</h1>
            <p className="text-sm text-muted-foreground">Track incoming &amp; outgoing payments, renewals and domains.</p>
            <p className="mt-1 inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-[11px] font-medium text-muted-foreground">
              <ListChecks className="h-3.5 w-3.5" /> Tracking &amp; reminders only — does not affect bank balances, profit or margins.
            </p>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              <Clock className="mr-1 inline h-3 w-3" /> Reminder lead time: <b>monthly</b> shows 2 weeks before · <b>yearly</b> shows 3 months before · <b>one-time</b> 30 days before. Items leave “Due soon” once you mark the current period paid.
            </p>
          </div>
          <Button onClick={() => openAdd("outgoing")}>
            <Plus className="mr-1.5 h-4 w-4" /> Add Payment
          </Button>
        </div>

        {/* Annualized totals across all active obligations */}
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          <StatCard icon={ArrowDownRight} label="Incoming / year" value={currency(yearIncoming)} variant="income" sub="All active incoming, annualized" />
          <StatCard icon={ArrowUpRight} label="Outgoing / year" value={currency(yearOutgoing)} variant="expense" sub="Recurring + domains, annualized" />
          <StatCard icon={Wallet} label="Net / year" value={currency(yearNet)} variant={yearNet >= 0 ? "bank" : "expense"} sub="Incoming − outgoing" />
          <StatCard icon={CalendarClock} label="Outgoing / month" value={currency(yearOutgoing / 12)} variant="expense" sub="Monthly run-rate" />
        </div>

        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          <StatCard icon={CalendarClock} label="Due Soon" value={String(dueSoonCount)} variant={dueSoonCount > 0 ? "highlight" : "default"} sub="Within reminder window" />
          <StatCard icon={AlertTriangle} label="Overdue" value={String(overdueCount)} variant={overdueCount > 0 ? "expense" : "default"} />
          <StatCard icon={ArrowUpRight} label="Outgoing due soon" value={currency(outSoon)} variant="expense" />
          <StatCard icon={ArrowDownRight} label="Incoming due soon" value={currency(inSoon)} variant="income" />
        </div>

        <Tabs value={paymentsTab} onValueChange={setPaymentsTab}>
          <TabsList className="flex w-full max-w-full justify-start overflow-x-auto">
            <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
            <TabsTrigger value="outgoing">Outgoing</TabsTrigger>
            <TabsTrigger value="incoming">Incoming</TabsTrigger>
            <TabsTrigger value="domains">Domains</TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming" className="mt-4">
            {paymentTimeline.length === 0 ? (
              <Card><CardContent className="p-0">
                <EmptyState icon={CalendarClock} title="Nothing scheduled" description='Add an incoming or outgoing payment, or a domain, to see it here.' action={<Button onClick={() => openAdd("outgoing")}><Plus className="mr-1.5 h-4 w-4" /> Add Payment</Button>} />
              </CardContent></Card>
            ) : (
              <div className="space-y-5">
                {buckets.map((bucket) => {
                  const entries = paymentTimeline.filter((e) => bucket.test(e));
                  if (entries.length === 0) return null;
                  return (
                    <div key={bucket.key}>
                      <div className="mb-2 flex items-center gap-2">
                        <h3 className="text-sm font-semibold">{bucket.label}</h3>
                        <Badge variant="outline" className="text-[10px]">{entries.length}</Badge>
                      </div>
                      <div className="space-y-2">
                        {entries.map((entry) => <TimelineRow key={entry.id} entry={entry} />)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="outgoing" className="mt-4">
            <Card>
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-4">
                <div><CardTitle className="text-base">Outgoing payments</CardTitle><CardDescription>What we owe — expand a row for its full history</CardDescription></div>
                <Button size="sm" onClick={() => openAdd("outgoing")}><Plus className="mr-1.5 h-4 w-4" /> Add</Button>
              </CardHeader>
              <CardContent><ManageList direction="outgoing" /></CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="incoming" className="mt-4">
            <Card>
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-4">
                <div><CardTitle className="text-base">Incoming payments</CardTitle><CardDescription>What clients owe us (AMC, etc.) — expand a row for its full history</CardDescription></div>
                <Button size="sm" onClick={() => openAdd("incoming")}><Plus className="mr-1.5 h-4 w-4" /> Add</Button>
              </CardHeader>
              <CardContent><ManageList direction="incoming" /></CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="domains" className="mt-4">
            <DomainsView embedded />
          </TabsContent>
        </Tabs>
      </div>
    );
  }

  function DomainsView({ embedded = false } = {}) {
    const sorted = [...domains].sort((a, b) => (a.expiryDate || "").localeCompare(b.expiryDate || ""));
    const expiringSoon = sorted.filter((d) => {
      const days = daysUntil(d.expiryDate);
      return days !== null && days <= 90;
    });
    const upcomingCount = expiringSoon.length;

    const domainFields = (defaults = {}) => [
      { name: "name", label: "Domain Name", placeholder: "e.g. example.com", required: true, default: defaults.name || "" },
      { name: "expiryDate", label: "Expiry Date", type: "date", required: true, default: defaults.expiryDate || "" },
      { name: "renewalCost", label: "Renewal cost (BHD)", type: "number", placeholder: "0.000", allowZero: true, default: defaults.renewalCost !== undefined && defaults.renewalCost !== null ? String(defaults.renewalCost) : "" },
      { name: "registrar", label: "Registrar (optional)", placeholder: "e.g. Cloudflare, Namecheap", default: defaults.registrar || "" },
      { name: "projectId", label: "Project (optional)", type: "select", options: projects, placeholder: "No project link", default: defaults.projectId || "" },
      { name: "recurringRevenueId", label: "Linked Recurring Revenue (optional)", type: "select", options: recurringRevenue.map((r) => ({ id: r.id, name: `${r.description} (${r.frequency})` })), placeholder: "No recurring link", default: defaults.recurringRevenueId || "" },
      { name: "autoRenew", label: "Auto-renew", type: "checkbox", checkboxLabel: "Domain renews automatically", default: defaults.autoRenew || false },
      { name: "notes", label: "Notes (optional)", placeholder: "Anything else", default: defaults.notes || "" },
    ];

    return (
      <div className={cn(!embedded && "animate-fade-in-up", "space-y-6")}>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            {embedded
              ? <h2 className="text-lg font-semibold tracking-tight">Domains</h2>
              : <h1 className="text-2xl font-bold tracking-tight">Domains</h1>}
            <p className="text-sm text-muted-foreground">{domains.length} domain{domains.length !== 1 ? "s" : ""} tracked · {upcomingCount} expiring within 90 days</p>
          </div>
          <Button onClick={() => setModal({
            title: "Add Domain",
            fields: domainFields(),
            onSubmit: (v) => addDomain(v.name, v.expiryDate, v.projectId || null, v.recurringRevenueId || null, v.registrar || null, v.autoRenew === true || v.autoRenew === "true", v.notes || null, parseFloat(v.renewalCost) || 0),
          })}>
            <Plus className="mr-1.5 h-4 w-4" /> Add Domain
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard icon={Globe} label="Total Domains" value={String(domains.length)} variant="default" />
          <StatCard icon={Clock} label="Expiring ≤ 90 days" value={String(upcomingCount)} variant={upcomingCount > 0 ? "expense" : "default"} />
          <StatCard icon={CheckCircle2} label="Auto-renew" value={String(domains.filter((d) => d.autoRenew).length)} variant="income" />
        </div>

        {domains.length === 0 ? (
          <Card><CardContent className="p-0">
            <EmptyState icon={Globe} title="No domains tracked" description='Click "Add Domain" above to start tracking expiry dates.' />
          </CardContent></Card>
        ) : (
          <Card>
            <CardHeader className="pb-4"><CardTitle className="text-base">All Domains</CardTitle><CardDescription>Sorted by expiry · countdown alerts fire 90 days out</CardDescription></CardHeader>
            <CardContent>
              <div className="rounded-lg border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Domain</TableHead>
                      <TableHead>Expiry</TableHead>
                      <TableHead>Days</TableHead>
                      <TableHead>Cost</TableHead>
                      <TableHead>Project</TableHead>
                      <TableHead>Recurring</TableHead>
                      <TableHead>Registrar</TableHead>
                      <TableHead>Auto</TableHead>
                      <TableHead className="w-20" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sorted.map((d) => {
                      const days = daysUntil(d.expiryDate);
                      const flagged = days !== null && days <= 90;
                      const overdue = days !== null && days < 0;
                      const project = projects.find((p) => p.id === d.projectId);
                      const recurring = recurringRevenue.find((r) => r.id === d.recurringRevenueId);
                      return (
                        <TableRow key={d.id}>
                          <TableCell className="font-medium flex items-center gap-2"><Globe className="h-3.5 w-3.5 text-muted-foreground shrink-0" />{d.name}</TableCell>
                          <TableCell className="text-muted-foreground tabular-nums">{formatDate(d.expiryDate)}</TableCell>
                          <TableCell>
                            <Badge className={cn(
                              "tabular-nums",
                              overdue ? "bg-red-100 text-red-700 hover:bg-red-100" :
                              flagged && days <= 30 ? "bg-orange-100 text-orange-700 hover:bg-orange-100" :
                              flagged ? "bg-amber-100 text-amber-700 hover:bg-amber-100" :
                              "bg-emerald-100 text-emerald-700 hover:bg-emerald-100",
                            )}>
                              {formatExpiryDistance(days)}
                            </Badge>
                          </TableCell>
                          <TableCell className="tabular-nums text-muted-foreground">{d.renewalCost > 0 ? currency(d.renewalCost) : "—"}</TableCell>
                          <TableCell className="text-muted-foreground">{project?.name || "—"}</TableCell>
                          <TableCell className="text-muted-foreground">{recurring?.description || "—"}</TableCell>
                          <TableCell className="text-muted-foreground">{d.registrar || "—"}</TableCell>
                          <TableCell>{d.autoRenew ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <span className="text-muted-foreground">—</span>}</TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setModal({
                                title: "Edit Domain",
                                fields: domainFields(d),
                                onSubmit: (v) => editDomain(d.id, v.name, v.expiryDate, v.projectId || null, v.recurringRevenueId || null, v.registrar || null, v.autoRenew === true || v.autoRenew === "true", v.notes || null, parseFloat(v.renewalCost) || 0),
                              })}>
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-600" onClick={() => deleteDomain(d.id, d.name)}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  // --- Secret Investment View (yearly) ---
  // Each year, 25% of that year's net profit (all revenue − all expenses incl. bank expenses)
  // is set aside. At year-end we physically move it out and "mark as moved" — that reduces the
  // bank and freezes the year. Browse previous / future years.
  function SecretInvestmentView() {
    const thisYear = new Date().getFullYear();
    const [selectedYear, setSelectedYear] = useState(thisYear);
    const income = incomeReceived((d) => inYear(d, selectedYear));
    const expenses = expensesPaid((d) => inYear(d, selectedYear));
    const netBefore = income - expenses; // before we pay ourselves
    const payouts = distributions((d) => inYear(d, selectedYear)); // withdrawals + dividends
    const finalNet = netBefore - payouts; // the final amount after we've paid ourselves
    const due = Math.max(0, finalNet) * 0.25;
    const transfer = secretInvestmentTransfers.find((t) => Number(t.year) === selectedYear) || null;
    const moved = transfer ? transfer.amount : 0;
    const minYear = secretInvestmentTransfers.reduce((m, t) => Math.min(m, Number(t.year)), thisYear) - 1;
    const allProjectPayments = projects.flatMap((p) => (p.payments || []));
    const dataMinYear = [...allProjectPayments.map((x) => x.date), ...recurringRevenuePayments.map((x) => x.periodDate)]
      .filter(Boolean).reduce((m, d) => Math.min(m, Number(d.slice(0, 4))), thisYear);
    const floorYear = Math.min(minYear, dataMinYear);

    return (
      <div className="animate-fade-in-up space-y-6">
        <div><h1 className="text-2xl font-bold tracking-tight">Secret Investment</h1><p className="text-sm text-muted-foreground">25% of each year's final net profit (after we pay ourselves), set aside at year-end and moved out of the bank.</p></div>

        {/* Year selector */}
        <div className="flex items-center justify-center gap-4">
          <Button variant="outline" size="sm" disabled={selectedYear <= floorYear} onClick={() => setSelectedYear((y) => y - 1)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="text-xl font-bold tabular-nums w-20 text-center">{selectedYear}</span>
          <Button variant="outline" size="sm" disabled={selectedYear >= thisYear + 1} onClick={() => setSelectedYear((y) => y + 1)}>
            <ArrowLeft className="h-4 w-4 rotate-180" />
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard icon={TrendingUp} label={`${selectedYear} Final Net Profit`} value={currency(finalNet)} variant={finalNet >= 0 ? "income" : "expense"} sub={`After ${currency(payouts)} paid to partners`} />
          <StatCard icon={PiggyBank} label="Secret Investment (25%)" value={currency(due)} variant="secret" sub="Of the final net profit" />
          <StatCard icon={moved > 0 ? Landmark : Wallet} label="Status" value={moved > 0 ? "Moved" : "Pending"} variant={moved > 0 ? "highlight" : "default"} sub={moved > 0 ? `${currency(moved)} on ${formatDate(transfer.movedDate)}` : "Not yet moved out"} />
        </div>

        {/* How the 25% is calculated */}
        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-base">How {selectedYear} is calculated</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {[
              { label: "Revenue received", value: income, tone: "text-emerald-600" },
              { label: "− Expenses paid (incl. bank & budgets)", value: -expenses, tone: "text-red-600" },
              { label: "= Net profit (before we pay ourselves)", value: netBefore, tone: "", strong: true },
              { label: "− Partner withdrawals & dividends", value: -payouts, tone: "text-red-600" },
              { label: "= Final net profit (after we pay ourselves)", value: finalNet, tone: "", strong: true },
            ].map((r) => (
              <div key={r.label} className={cn("flex items-center justify-between", r.strong && "border-t pt-2")}>
                <span className={cn("text-sm", r.strong ? "font-semibold" : "text-muted-foreground")}>{r.label}</span>
                <span className={cn("text-sm tabular-nums", r.strong ? "font-bold" : r.tone)}>{currency(r.value)}</span>
              </div>
            ))}
            <div className="flex items-center justify-between border-t pt-2">
              <span className="text-sm font-semibold text-pink-700">× 25% = Secret investment</span>
              <span className="text-sm font-bold tabular-nums text-pink-700">{currency(due)}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div><CardTitle className="text-base">{selectedYear} Set-aside</CardTitle><CardDescription>{moved > 0 ? "This year has been moved out of the bank." : "Move the 25% out of the bank and mark it as set aside."}</CardDescription></div>
              {moved > 0 ? (
                <Button size="sm" variant="outline" className="text-red-600" onClick={() => deleteSecretInvestmentTransfer(transfer.id, transfer.year, transfer.amount)}>
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Undo transfer
                </Button>
              ) : (
                <Button size="sm" disabled={due <= 0} onClick={() => setModal({
                  title: `Move Secret Investment — ${selectedYear}`,
                  fields: [
                    { name: "amount", label: "Amount to move (BHD)", type: "number", placeholder: "0.000", required: true, default: due.toFixed(3) },
                    { name: "movedDate", label: "Date moved", type: "date", default: new Date().toISOString().split("T")[0], required: true },
                    { name: "note", label: "Note", placeholder: "Reference (optional)" },
                  ],
                  onSubmit: (v) => addSecretInvestmentTransfer(selectedYear, parseFloat(v.amount), v.movedDate, v.note),
                })}>
                  <PiggyBank className="mr-1.5 h-3.5 w-3.5" /> Mark as moved
                </Button>
              )}
            </div>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader className="pb-4"><CardTitle className="text-base">Transfer History</CardTitle><CardDescription>Money set aside for secret investment, by year</CardDescription></CardHeader>
          <CardContent>
            {secretInvestmentTransfers.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">No transfers yet.</p>
            ) : (
              <div className="rounded-lg border overflow-x-auto">
                <Table>
                  <TableHeader><TableRow className="bg-muted/50"><TableHead>Year</TableHead><TableHead>Amount</TableHead><TableHead>Date Moved</TableHead><TableHead>Note</TableHead><TableHead className="w-10" /></TableRow></TableHeader>
                  <TableBody>
                    {[...secretInvestmentTransfers].sort((a, b) => Number(b.year) - Number(a.year)).map((t) => (
                      <TableRow key={t.id}>
                        <TableCell className="font-semibold tabular-nums">{t.year}</TableCell>
                        <TableCell><Badge className="bg-pink-100 text-pink-700 hover:bg-pink-100 tabular-nums font-semibold">{currency(t.amount)}</Badge></TableCell>
                        <TableCell className="text-muted-foreground">{formatDate(t.movedDate)}</TableCell>
                        <TableCell className="text-muted-foreground">{t.note || "-"}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-600" onClick={() => deleteSecretInvestmentTransfer(t.id, t.year, t.amount)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // --- Vesting View ---
  // 1/3 equity each, 4-year monthly vesting, 1-year cliff (25% at the cliff).
  // Recomputed from today's date on every render, so progress updates daily.
  function VestingView() {
    const stateBadge = (vs) => {
      if (vs.state === "unset") return { text: "Not started", cls: "bg-muted text-muted-foreground hover:bg-muted" };
      if (vs.state === "future") return { text: "Starts soon", cls: "bg-indigo-100 text-indigo-700 hover:bg-indigo-100" };
      if (vs.state === "cliff") return { text: "Cliff period", cls: "bg-amber-100 text-amber-700 hover:bg-amber-100" };
      if (vs.state === "done") return { text: "Fully vested", cls: "bg-emerald-100 text-emerald-700 hover:bg-emerald-100" };
      return { text: "Vesting", cls: "bg-emerald-100 text-emerald-700 hover:bg-emerald-100" };
    };
    const startModal = (m, existing) => setModal({
      title: `${existing ? "Change" : "Set"} Start Date — ${m.label}`,
      fields: [{ name: "startDate", label: "Vesting start date", type: "date", default: existing || new Date().toISOString().split("T")[0], required: true }],
      onSubmit: (v) => setVestingStart(m.key, v.startDate),
    });

    return (
      <div className="animate-fade-in-up space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Vesting</h1>
          <p className="text-sm text-muted-foreground">Each founder vests their shares (Suhaib, Mohammed, Hisham 85,000 each; Husain 45,000 of 300,000) over 4 years, month by month, with a 1-year cliff: nothing until 12 months, then 25% unlocks at once and the rest vests monthly. Updates daily.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {PARTNER_META.map((m) => {
            const start = partnerStartOf(m.key);
            const vs = vestingStatus(start);
            const badge = stateBadge(vs);
            const vestedPct = vs.fraction * 100;
            const vestedEquityPct = vs.fraction * equityOf(m.key) * 100;
            const inProgressEquityPct = (1 - vs.fraction) * equityOf(m.key) * 100;
            return (
              <Card key={m.key} className={cn(m.cardBorder)}>
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", m.iconCls)}>
                        <Users className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-semibold">{m.label}</p>
                        <p className="text-xs text-muted-foreground">{(equityOf(m.key) * 100).toFixed(2)}% equity</p>
                      </div>
                    </div>
                    <Badge className={cn(badge.cls)}>{badge.text}</Badge>
                  </div>

                  {!start ? (
                    <div className="rounded-lg border border-dashed p-4 text-center space-y-2">
                      <p className="text-sm text-muted-foreground">
                        Vesting hasn't started yet.
                      </p>
                      <Button size="sm" onClick={() => startModal(m, null)}>
                        <Hourglass className="mr-1.5 h-3.5 w-3.5" /> Start Vesting
                      </Button>
                    </div>
                  ) : (
                    <>
                      <div>
                        <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                          <span>Vested</span>
                          <span className="font-semibold">{vestedPct.toFixed(1)}% · {vs.months}/{VEST_TOTAL_MONTHS} mo</span>
                        </div>
                        <Progress value={vestedPct} className="h-2" />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-lg border p-3 bg-emerald-50/40 border-emerald-200/60">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">Done vesting</p>
                          <p className="text-base font-bold tabular-nums text-emerald-700">{vestedEquityPct.toFixed(2)}%</p>
                          <p className="text-[11px] text-muted-foreground">of the company</p>
                        </div>
                        <div className="rounded-lg border p-3">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">In progress</p>
                          <p className="text-base font-bold tabular-nums">{inProgressEquityPct.toFixed(2)}%</p>
                          <p className="text-[11px] text-muted-foreground">still to vest</p>
                        </div>
                      </div>
                      <div className="space-y-1.5 text-xs">
                        {[
                          { label: "Started", value: formatDate(start) },
                          { label: "Cliff (25% unlocks)", value: formatDate(vs.cliffDate) },
                          { label: "Next vest", value: vs.nextVestDate ? formatDate(vs.nextVestDate) : "Complete" },
                          { label: "Fully vested", value: formatDate(vs.fullDate) },
                        ].map((r) => (
                          <div key={r.label} className="flex items-center justify-between">
                            <span className="text-muted-foreground">{r.label}</span>
                            <span className="font-medium tabular-nums">{r.value}</span>
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" className="flex-1 h-8" onClick={() => startModal(m, start)}>
                          <Pencil className="mr-1.5 h-3 w-3" /> Change date
                        </Button>
                        <Button size="sm" variant="ghost" className="h-8 text-muted-foreground hover:text-red-600" onClick={() => clearVestingStart(m.key)}>
                          <Trash2 className="mr-1.5 h-3 w-3" /> Clear
                        </Button>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-base">How the schedule works</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>Months 0-11: cliff period, nothing is vested yet.</p>
            <p>Month 12 (cliff complete): 25% of the partner's equity vests at once.</p>
            <p>Months 13-48: 1/48 of the equity vests each month until fully vested at 4 years.</p>
            <p>Per the Founders Agreement, vesting starts on the Effective Date ({formatDate(AGREEMENT_DATE)}) for all four founders. Earning a profit share is separate: Hisham starts only when "Start Hisham earning" is pressed on the Dashboard.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // --- Net Worth View ---
  // Company valuation = revenue of the last 365 days x 10. If we have less than a year of
  // history, annualize first (e.g. 3 months of revenue x4), per the agreed method.
  function NetWorthView() {
    const now = new Date();
    const cutoff = toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 365));
    const revLast365 = incomeReceived((d) => typeof d === "string" && d >= cutoff);
    // Business age anchors on the FIRST money activity of any kind (income or spending),
    // e.g. first payment 27 Feb 2026 -> 145 days -> x2.5 to fill the year.
    const activityDates = [
      ...allContractPayments.map((x) => x.date),
      ...recurringRevenuePayments.map((x) => x.periodDate),
      ...allProjectExpenses.map((x) => x.date),
      ...recurringExpensePayments.map((x) => x.periodDate),
      ...bankSpending.map((x) => x.date),
      ...allBudgetSpending.map((x) => x.date),
    ].filter(Boolean).sort();
    const firstActivity = activityDates[0] || null;
    const daysOfData = firstActivity && firstActivity > cutoff ? Math.max(1, -daysUntil(firstActivity) + 1) : 365;
    const annualized = revLast365 * (365 / daysOfData);
    const valuation = annualized * 10;

    return (
      <div className="animate-fade-in-up space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Net Worth</h1>
          <p className="text-sm text-muted-foreground">Company valuation = last 365 days of revenue (annualized while we're younger than a year) x 10. Each partner's net worth = their vested share of that valuation.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Revenue (last 365d)" value={currency(revLast365)} variant="income" sub={daysOfData < 365 ? `${daysOfData} days since ${formatDate(firstActivity)}` : "Full year of history"} />
          <StatCard label="Annualized Revenue" value={currency(annualized)} variant="highlight" sub={daysOfData < 365 ? `x ${(365 / daysOfData).toFixed(1)} to fill the year` : "No scaling needed"} />
          <StatCard label="Company Valuation" value={currency(valuation)} variant="bank" sub="10x annualized revenue" />
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {PARTNER_META.map((m) => {
            const start = partnerStartOf(m.key);
            const vs = vestingStatus(start);
            const maxPerPartner = valuation * equityOf(m.key);
            const current = maxPerPartner * vs.fraction;
            return (
              <Card key={m.key} className={cn(m.cardBorder)}>
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", m.iconCls)}>
                      <Users className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-semibold">{m.label}</p>
                      <p className="text-xs text-muted-foreground">{(equityOf(m.key) * 100).toFixed(2)}% equity · {(vs.fraction * 100).toFixed(1)}% vested</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Current net worth (vested)</p>
                    <p className="text-2xl font-bold tabular-nums tracking-tight">{currency(current)}</p>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                      <span>Toward maximum</span>
                      <span className="font-semibold">{(vs.fraction * 100).toFixed(1)}%</span>
                    </div>
                    <Progress value={vs.fraction * 100} className="h-2" />
                  </div>
                  <div className="flex items-center justify-between rounded-lg border p-3">
                    <span className="text-xs text-muted-foreground">Maximum (fully vested)</span>
                    <span className="text-sm font-bold tabular-nums">{currency(maxPerPartner)}</span>
                  </div>
                  {!start && <p className="text-xs text-muted-foreground">Vesting not started: set a start date on the Vesting page.</p>}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-base">How this is calculated</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>1. Take all revenue received in the last 365 days: {currency(revLast365)}.</p>
            <p>2. The business clock starts at the first recorded money activity{firstActivity ? ` (${formatDate(firstActivity)})` : ""}. While younger than a year, scale to a full year ({daysOfData} days x {(365 / daysOfData).toFixed(2)}): {currency(annualized)}.</p>
            <p>3. Multiply by 10 for the company valuation: {currency(valuation)}.</p>
            <p>4. Each partner's maximum is 1/3 of that; their current net worth is the vested portion (see Vesting page).</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // --- Reports View ---
  function ReportsView() {
    const filterByMonth = (dateStr) => dateStr && dateStr.startsWith(reportMonth);
    const monthlyPayments = projectStats.flatMap((p) => (p.payments || []).filter((pay) => filterByMonth(pay.date)));
    const monthlyContractRevenue = monthlyPayments.reduce((a, p) => a + p.amount, 0);
    const monthlyRecurringPaid = recurringRevenuePayments.filter((rp) => filterByMonth(rp.periodDate)).reduce((a, rp) => a + rp.amount, 0);
    const monthlyRevenue = monthlyContractRevenue + monthlyRecurringPaid;
    const monthlyProjectExpenses = projectStats.flatMap((p) => (p.expenses || []).filter((exp) => filterByMonth(exp.date)));
    const monthlyExpenses = monthlyProjectExpenses.reduce((a, e) => a + e.amount, 0);
    const monthlyBankSpent = bankSpending.filter((s) => filterByMonth(s.date)).reduce((a, s) => a + s.amount, 0);
    const monthlySecretSpent = secretInvestmentSpending.filter((s) => filterByMonth(s.date)).reduce((a, s) => a + s.amount, 0);
    const monthlyBudgetSpent = budgetStats.flatMap((b) => (b.spending || []).filter((s) => filterByMonth(s.date))).reduce((a, s) => a + s.amount, 0);
    const monthlyProfit = monthlyRevenue - monthlyExpenses;
    const monthlyOperatingOutflow = monthlyExpenses + monthlyBankSpent + monthlySecretSpent + monthlyBudgetSpent;
    const monthlyDistributions = sumBy(partnerWithdrawals, (x) => x.date, filterByMonth) + sumBy(partnerDividends, (x) => x.date, filterByMonth);

    return (
      <div className="animate-fade-in-up space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div><h1 className="text-2xl font-bold tracking-tight">Reports</h1><p className="text-sm text-muted-foreground">Financial reports and analytics</p></div>
          <Input type="month" value={reportMonth} onChange={(e) => setReportMonth(e.target.value)} className="w-auto" />
        </div>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Profit & Loss — {new Date(reportMonth + "-01").toLocaleDateString("en-US", { month: "long", year: "numeric" })}</CardTitle>
            <CardDescription>Revenue vs expenses for the selected month</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Revenue" value={currency(monthlyRevenue)} variant="income" sub={`Contract ${currency(monthlyContractRevenue)} + Recurring ${currency(monthlyRecurringPaid)}`} />
              <StatCard label="Operating Outflow" value={currency(monthlyOperatingOutflow)} variant="expense" sub="Costs only (excl. partner payouts)" />
              <StatCard label="Net Profit" value={currency(monthlyProfit)} variant={monthlyProfit >= 0 ? "income" : "expense"} />
              <StatCard label="Owner Distributions" value={currency(monthlyDistributions)} variant="bank" sub="Withdrawals + dividends paid" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4"><CardTitle className="text-base">Partner Summary</CardTitle><CardDescription>All-time earnings, share withdrawals, and bank dividends</CardDescription></CardHeader>
          <CardContent>
            <div className={cn("grid gap-4", partnerFin.length > 2 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
              {partnerFin.map((p) => (
                <StatCard key={p.key} icon={Users} label={p.label} value={currency(p.available)} variant={p.statVariant} sub={`Earned ${currency(p.earned)} · Withdrawn ${currency(p.withdrawn)} · Dividends ${currency(p.dividends)}`} />
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4"><CardTitle className="text-base">Budget Utilization</CardTitle><CardDescription>How budgets are being used</CardDescription></CardHeader>
          <CardContent>
            {budgetStats.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">No budgets created yet.</p>
            ) : (
              <div className="space-y-4">
                {budgetStats.map((b) => {
                  const pct = b.allocatedAmount > 0 ? Math.min(100, (b.spent / b.allocatedAmount) * 100) : 0;
                  return (
                    <div key={b.id} className="rounded-lg bg-muted/30 p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{b.name}</span>
                        <span className="text-xs text-muted-foreground tabular-nums">{currency(b.spent)} / {currency(b.allocatedAmount)}</span>
                      </div>
                      <Progress value={pct} className={cn("h-2", pct > 90 && "[&>div]:bg-red-500", pct > 70 && pct <= 90 && "[&>div]:bg-amber-500")} />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>{Math.round(pct)}% used</span>
                        <span>{currency(b.remaining)} remaining</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {(recurringRevenue.length > 0 || recurringExpenses.length > 0) && (
          <Card>
            <CardHeader className="pb-4"><CardTitle className="text-base">Recurring Obligations</CardTitle><CardDescription>Active recurring revenue and expenses</CardDescription></CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-3">
                <StatCard label="Monthly Revenue" value={currency(recurringRevenue.filter((r) => r.active && r.frequency === "monthly").reduce((a, r) => a + r.amount, 0))} variant="income" sub={`${recurringRevenue.filter((r) => r.active && r.frequency === "monthly").length} active`} />
                <StatCard label="Monthly Expenses" value={currency(recurringExpenses.filter((r) => r.active && r.frequency === "monthly").reduce((a, r) => a + r.amount, 0))} variant="expense" sub={`${recurringExpenses.filter((r) => r.active && r.frequency === "monthly").length} active`} />
                <StatCard label="Net Monthly" value={currency(recurringRevenue.filter((r) => r.active && r.frequency === "monthly").reduce((a, r) => a + r.amount, 0) - recurringExpenses.filter((r) => r.active && r.frequency === "monthly").reduce((a, r) => a + r.amount, 0))} variant="bank" />
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="pb-4"><CardTitle className="text-base">Cash Flow Summary</CardTitle><CardDescription>All-time money movement</CardDescription></CardHeader>
          <CardContent>
            <div className="rounded-lg border overflow-x-auto">
              <Table>
                <TableHeader><TableRow className="bg-muted/50"><TableHead>Category</TableHead><TableHead>Inflow</TableHead><TableHead>Outflow</TableHead><TableHead>Net</TableHead></TableRow></TableHeader>
                <TableBody>
                  <TableRow className="bg-muted/30"><TableCell colSpan={4} className="text-[11px] font-semibold uppercase text-muted-foreground tracking-wider">Operating</TableCell></TableRow>
                  {[
                    { cat: "Contract Revenue", inflow: globalContractRevenue, outflow: 0 },
                    { cat: "Recurring Revenue (received)", inflow: recurringRevenueIncome.total, outflow: 0 },
                    { cat: "Project Expenses (incl. project recurring)", inflow: 0, outflow: projectStats.reduce((a, p) => a + p.totalExpenses, 0) },
                    { cat: "General Recurring Expenses (paid)", inflow: 0, outflow: recurringExpensePayments.filter((ep) => !ep.projectId).reduce((a, ep) => a + ep.amount, 0) },
                    { cat: "Bank Spending", inflow: 0, outflow: bankSpending.reduce((a, x) => a + x.amount, 0) },
                    { cat: "Budget Spending", inflow: 0, outflow: totalBudgetSpent },
                  ].map((r) => (
                    <TableRow key={r.cat}>
                      <TableCell className="font-medium">{r.cat}</TableCell>
                      <TableCell className={cn("tabular-nums", r.inflow > 0 && "text-emerald-600 font-semibold")}>{r.inflow > 0 ? currency(r.inflow) : "-"}</TableCell>
                      <TableCell className={cn("tabular-nums", r.outflow > 0 && "text-red-600 font-semibold")}>{r.outflow > 0 ? currency(r.outflow) : "-"}</TableCell>
                      <TableCell className={cn("tabular-nums font-semibold", (r.inflow - r.outflow) >= 0 ? "text-emerald-600" : "text-red-600")}>{currency(r.inflow - r.outflow)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="border-t font-bold bg-muted/20">
                    <TableCell>Operating Net</TableCell>
                    <TableCell className="text-emerald-600 tabular-nums">{currency(globalRevenue)}</TableCell>
                    <TableCell className="text-red-600 tabular-nums">{currency(operatingOutflow)}</TableCell>
                    <TableCell className={cn("tabular-nums", operatingNet >= 0 ? "text-emerald-600" : "text-red-600")}>{currency(operatingNet)}</TableCell>
                  </TableRow>
                  <TableRow className="bg-muted/30"><TableCell colSpan={4} className="text-[11px] font-semibold uppercase text-muted-foreground tracking-wider">Distributions & set-asides (out of the bank)</TableCell></TableRow>
                  {[
                    { cat: "Partner Share Withdrawals", inflow: 0, outflow: totalWithdrawn },
                    { cat: "Partner Bank Dividends", inflow: 0, outflow: totalDividendsPaid },
                    { cat: "Secret Investment Moved", inflow: 0, outflow: secretMovedTotal },
                  ].map((r) => (
                    <TableRow key={r.cat}>
                      <TableCell className="font-medium">{r.cat}</TableCell>
                      <TableCell className="tabular-nums">-</TableCell>
                      <TableCell className={cn("tabular-nums", r.outflow > 0 && "text-red-600 font-semibold")}>{r.outflow > 0 ? currency(r.outflow) : "-"}</TableCell>
                      <TableCell className={cn("tabular-nums font-semibold", -r.outflow >= 0 ? "text-emerald-600" : "text-red-600")}>{currency(-r.outflow)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="border-t-2 font-bold">
                    <TableCell>Net Cash Position (in bank)</TableCell>
                    <TableCell className="text-emerald-600 tabular-nums">{currency(globalRevenue)}</TableCell>
                    <TableCell className="text-red-600 tabular-nums">{currency(operatingOutflow + totalDistributions + secretMovedTotal)}</TableCell>
                    <TableCell className={cn("tabular-nums", bankBalance >= 0 ? "text-emerald-600" : "text-red-600")}>{currency(bankBalance)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4"><CardTitle className="text-base">Project Performance</CardTitle><CardDescription>Profitability breakdown by project</CardDescription></CardHeader>
          <CardContent>
            {projectStats.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">No projects yet.</p>
            ) : (
              <div className="rounded-lg border overflow-x-auto">
                <Table>
                  <TableHeader><TableRow className="bg-muted/50"><TableHead>Project</TableHead><TableHead>Value</TableHead><TableHead>Revenue</TableHead><TableHead>Expenses</TableHead><TableHead>Profit</TableHead><TableHead>Margin</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {projectStats.slice().reverse().map((p) => {
                      const margin = p.totalPaid > 0 ? ((p.profit / p.totalPaid) * 100).toFixed(1) : p.totalValue === 0 ? "—" : "0.0";
                      return (
                        <TableRow key={p.id} className="cursor-pointer hover:bg-muted/50" onClick={() => openProject(p.id)}>
                          <TableCell className="font-semibold">{p.name}{p.totalValue === 0 && <Badge className="ml-2 bg-emerald-100 text-emerald-700 hover:bg-emerald-100 text-[10px]">Free</Badge>}</TableCell>
                          <TableCell className="tabular-nums">{p.totalValue === 0 ? "Free" : currency(p.totalValue)}</TableCell>
                          <TableCell className="tabular-nums text-emerald-600">{currency(p.totalPaid)}</TableCell>
                          <TableCell className="tabular-nums text-red-600">{currency(p.totalExpenses)}</TableCell>
                          <TableCell className={cn("tabular-nums font-semibold", p.profit >= 0 ? "text-emerald-600" : "text-red-600")}>{currency(p.profit)}</TableCell>
                          <TableCell>
                            <Badge variant={margin === "—" ? "outline" : parseFloat(margin) >= 50 ? "default" : "secondary"} className={cn(margin !== "—" && parseFloat(margin) >= 50 && "bg-emerald-100 text-emerald-700 hover:bg-emerald-100", margin !== "—" && parseFloat(margin) < 0 && "bg-red-100 text-red-700 hover:bg-red-100")}>
                              {margin === "—" ? "—" : `${margin}%`}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // ==================== RENDER ====================
  if (!loaded) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-violet-500 text-xl font-extrabold text-white">
            R
          </div>
          <h2 className="text-lg font-bold tracking-tight">RAL Finance</h2>
        </div>
        <div className="h-1 w-48 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-2/5 animate-pulse rounded-full bg-primary" style={{ animation: "loading-slide 1s ease infinite" }} />
        </div>
        <style>{`@keyframes loading-slide { 0% { transform: translateX(-100%); } 100% { transform: translateX(400%); } }`}</style>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[272px] shrink-0 border-r border-sidebar-border md:block">
        <div className="fixed top-0 left-0 bottom-0 w-[272px] overflow-y-auto">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Sidebar */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-[280px] p-0">
          <SidebarContent />
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        {/* Mobile Header */}
        <div className="sticky top-0 z-40 flex items-center gap-3 border-b bg-background/95 backdrop-blur px-4 py-3 md:hidden">
          <Button variant="outline" size="icon" className="h-9 w-9 shrink-0" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-violet-500 text-xs font-bold text-white">R</div>
            <span className="text-sm font-bold">RAL Finance</span>
          </div>
        </div>

        <div className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">
          {!canWrite && (
            <div className="mb-5 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
              <Lock className="h-4 w-4 shrink-0" /> <span><b>Read-only access.</b> You can view everything but can't add, edit or delete. Ask the admin for full access.</span>
            </div>
          )}
          {view === "admin" && !isAdmin && <div className="text-sm text-muted-foreground">Not authorized.</div>}
          {view === "admin" && isAdmin && <AdminView />}
          {view === "dashboard" && <DashboardView />}
          {view === "projects" && <ProjectsView />}
          {view === "project" && <ProjectDetailView />}
          {view === "bank" && <BankView />}
          {view === "budgets" && <BudgetsView />}
          {view === "recurring" && <RecurringView />}
          {view === "payments" && <PaymentsView />}
          {view === "reports" && <ReportsView />}
          {view === "vesting" && <VestingView />}
          {view === "networth" && <NetWorthView />}
          {view === "secretInvestment" && <SecretInvestmentView />}
        </div>
      </main>

      {/* Modal */}
      {modal && <ModalForm {...modal} onClose={() => setModal(null)} />}

      {/* Confirm Dialog */}
      <Dialog open={!!confirm} onOpenChange={(open) => { if (!open && !loading) setConfirm(null); }}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {confirm?.isDangerous && <AlertTriangle className="h-5 w-5 text-red-500" />}
              {confirm?.title}
            </DialogTitle>
            <DialogDescription>{confirm?.message}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(null)} disabled={loading}>Cancel</Button>
            <Button variant={confirm?.isDangerous ? "destructive" : "default"} onClick={async () => { if (!guardWrite()) return; await confirm?.onConfirm(); }} disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {loading ? "Processing..." : confirm?.action}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
