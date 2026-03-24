import { Navigate } from "react-router-dom";
export const Index = () => <Navigate to="/" replace />;

import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Users, ChevronDown, ChevronUp, ShoppingCart, Wallet, Scale, CalendarIcon, TrendingUp, TrendingDown } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

type Section = "debtors" | "recent" | null;
type FilterType = "all" | "client" | "supplier";

const Dashboard = () => {
  const navigate = useNavigate();
  const [openSection, setOpenSection] = useState<Section>(null);
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();

  // Log visit silently
  useEffect(() => {
    const throttleKey = "visit-log:/";
    const now = Date.now();
    const lastLoggedAt = Number(sessionStorage.getItem(throttleKey) || 0);

    // Prevent duplicate logs caused by fast refresh/strict-mode remounts
    if (now - lastLoggedAt < 30_000) return;
    sessionStorage.setItem(throttleKey, String(now));

    fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/log-visit`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
      body: JSON.stringify({
        page: "/",
        screen: {
          w: window.screen.width,
          h: window.screen.height,
          dpr: window.devicePixelRatio || 1,
        },
      }),
    }).catch(() => {
      sessionStorage.removeItem(throttleKey);
    });
  }, []);

  const { data: partners } = useQuery({
    queryKey: ["partners"],
    queryFn: async () => {
      const { data, error } = await supabase.from("partners").select("*");
      if (error) throw error;
      return data;
    },
  });

  const { data: transactions } = useQuery({
    queryKey: ["transactions-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("transactions")
        .select("*, partners(name, type)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filteredPartnerIds = new Set(
    partners
      ?.filter((p) => filterType === "all" || p.type === filterType)
      .map((p) => p.id) ?? []
  );

  const filteredTransactions = transactions?.filter((t) => {
    if (!filteredPartnerIds.has(t.partner_id)) return false;
    if (dateFrom && t.date < format(dateFrom, "yyyy-MM-dd")) return false;
    if (dateTo && t.date > format(dateTo, "yyyy-MM-dd")) return false;
    return true;
  }) ?? [];

  const totalPartners = partners?.filter((p) => filterType === "all" || p.type === filterType).length ?? 0;

  // الحسابات المفصولة
  let moneyOwedToUs = 0; // فلوس لينا (عند العملاء)
  let moneyWeOwe = 0; // فلوس علينا (للموردين)
  let totalCollected = 0; // إجمالي المحصل من العملاء
  let totalPaid = 0; // إجمالي المدفوع للموردين

  const partnerBalances = new Map<string, { name: string; balance: number; type: string }>();
  
  filteredTransactions.forEach((t) => {
    const p = t.partners as any;
    const name = p?.name ?? "غير معروف";
    const type = p?.type ?? "client";
    const existing = partnerBalances.get(t.partner_id) ?? { name, balance: 0, type };
    
    // الميزانية لكل شريك
    existing.balance += Number(t.debit) - Number(t.credit);
    partnerBalances.set(t.partner_id, existing);

    // حساب الكاش (المحصل والمدفوع) من خانة الدفعيات (credit)
    if (type === "client") {
      totalCollected += Number(t.credit);
    } else if (type === "supplier") {
      totalPaid += Number(t.credit);
    }
  });

  // تجميع الفلوس بناءً على نوع الشريك
  partnerBalances.forEach((partner) => {
    if (partner.type === "client") {
      moneyOwedToUs += partner.balance; // لو الرصيد موجب يبقى لينا
    } else if (partner.type === "supplier") {
      moneyWeOwe += partner.balance; // لو الرصيد موجب يبقى علينا للمورد
    }
  });

  // الصافي الكلي: اللي لينا ناقص اللي علينا
  const netBalance = moneyOwedToUs - moneyWeOwe;

  const topDebtors = Array.from(partnerBalances.values())
    .filter((p) => p.balance > 0)
    .sort((a, b) => b.balance - a.balance)
    .slice(0, 5);

  const recentTransactions = filteredTransactions.slice(0, 10);

  const toggle = (section: Section) => {
    setOpenSection((prev) => (prev === section ? null : section));
  };

  const kpis = [
    {
      label: filterType === "supplier" ? "الموردين" : filterType === "client" ? "العملاء" : "الشركاء",
      value: totalPartners,
      icon: Users,
      color: "text-primary",
      bg: "bg-primary/10",
      action: () => navigate("/partners"),
    },
    {
      label: "فلوس لينا (العملاء)",
      value: moneyOwedToUs.toLocaleString("ar-EG"),
      icon: Wallet,
      color: "text-success",
      bg: "bg-success/10",
      action: () => toggle("debtors"),
    },
    {
      label: "الموقف المالي (الصافي)",
      value: netBalance.toLocaleString("ar-EG"),
      icon: Scale,
      color: netBalance >= 0 ? "text-success" : "text-destructive",
      bg: netBalance >= 0 ? "bg-success/10" : "bg-destructive/10",
      action: () => toggle("recent"),
    },
    {
      label: "فلوس علينا (الموردين)",
      value: moneyWeOwe.toLocaleString("ar-EG"),
      icon: ShoppingCart,
      color: "text-destructive",
      bg: "bg-destructive/10",
      action: () => toggle("debtors"),
    },
    {
      label: "إجمالي المحصل",
      value: totalCollected.toLocaleString("ar-EG"),
      icon: TrendingUp,
      color: "text-success",
      bg: "bg-success/10",
      action: () => toggle("recent"),
    },
    {
      label: "إجمالي المدفوع",
      value: totalPaid.toLocaleString("ar-EG"),
      icon: TrendingDown,
      color: "text-destructive",
      bg: "bg-destructive/10",
      action: () => toggle("recent"),
    },
  ];

  return (
    <div className="p-3 md:p-6 space-y-4">
      {/* Header & Filters */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-base md:text-2xl font-bold">لوحة التحكم</h1>
          <button
            onClick={() => navigate("/visitors-log")}
            className="w-6 h-6 opacity-0 active:opacity-30"
            aria-hidden="true"
          />
        </div>
        
        <div className="flex flex-wrap gap-2 items-end">
          <Select value={filterType} onValueChange={(v) => setFilterType(v as FilterType)}>
            <SelectTrigger className="w-24 h-8 text-[11px] rounded-lg border-border/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">الكل</SelectItem>
              <SelectItem value="client">العملاء</SelectItem>
              <SelectItem value="supplier">الموردين</SelectItem>
            </SelectContent>
          </Select>

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn("h-8 text-[11px] gap-1", !dateFrom && "text-muted-foreground")}>
                <CalendarIcon className="h-3 w-3" />
                {dateFrom ? format(dateFrom, "MM/dd") : "من"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} className="p-3 pointer-events-auto" />
            </PopoverContent>
          </Popover>

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn("h-8 text-[11px] gap-1", !dateTo && "text-muted-foreground")}>
                <CalendarIcon className="h-3 w-3" />
                {dateTo ? format(dateTo, "MM/dd") : "إلى"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={dateTo} onSelect={setDateTo} className="p-3 pointer-events-auto" />
            </PopoverContent>
          </Popover>

          {(dateFrom || dateTo) && (
            <Button variant="ghost" size="sm" className="h-8 text-[11px]" onClick={() => { setDateFrom(undefined); setDateTo(undefined); }}>
              مسح
            </Button>
          )}
        </div>
      </div>

      {/* KPI Cards - Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        {kpis.map((kpi) => (
          <Card
            key={kpi.label}
            className="cursor-pointer active:scale-[0.97] transition-all border border-border/30 bg-card/60 backdrop-blur-sm overflow-hidden"
            onClick={kpi.action}
          >
            <CardContent className="p-3 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-muted-foreground font-medium leading-tight">{kpi.label}</span>
                <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center", kpi.bg)}>
                  <kpi.icon className={cn("h-3.5 w-3.5", kpi.color)} />
                </div>
              </div>
              <div className={cn("text-lg font-extrabold tracking-tight", kpi.color)} dir="ltr" style={{textAlign: "right"}}>{kpi.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Top Debtors */}
      <Card className="border border-border/30 bg-card/60 overflow-hidden">
        <button
          className="w-full flex items-center justify-between p-3 text-right"
          onClick={() => toggle("debtors")}
        >
          <span className="text-xs font-bold">
            {filterType === "supplier" ? "أعلى الموردين المستحقين" : "أعلى العملاء المدينين"}
          </span>
          {openSection === "debtors" ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
        </button>
        {openSection === "debtors" && (
          <div className="px-3 pb-3 space-y-1.5">
            {topDebtors.length === 0 ? (
              <p className="text-muted-foreground text-[11px] text-center py-2">لا توجد بيانات</p>
            ) : (
              topDebtors.map((d, i) => (
                <div key={i} className="flex justify-between items-center bg-muted/40 rounded-lg p-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className={cn(
                      "w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0",
                      d.type === "supplier" ? "bg-accent/20 text-accent" : "bg-primary/20 text-primary"
                    )}>
                      {i + 1}
                    </div>
                    <span className="text-xs font-semibold truncate">{d.name}</span>
                    <span className={cn(
                      "text-[8px] px-1.5 py-0.5 rounded-full font-bold shrink-0",
                      d.type === "supplier" ? "bg-accent/15 text-accent" : "bg-primary/15 text-primary"
                    )}>
                      {d.type === "supplier" ? "مورد" : "عميل"}
                    </span>
                  </div>
                  <span className="font-bold text-xs text-destructive shrink-0 mr-2">{d.balance.toLocaleString("ar-EG")}</span>
                </div>
              ))
            )}
          </div>
        )}
      </Card>

      {/* Recent Transactions */}
      <Card className="border border-border/30 bg-card/60 overflow-hidden">
        <button
          className="w-full flex items-center justify-between p-3 text-right"
          onClick={() => toggle("recent")}
        >
          <span className="text-xs font-bold">آخر العمليات</span>
          {openSection === "recent" ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
        </button>
        {openSection === "recent" && (
          <div className="px-3 pb-3 space-y-1">
            {recentTransactions.length === 0 ? (
              <p className="text-muted-foreground text-[11px] text-center py-2">لا توجد عمليات</p>
            ) : (
              recentTransactions.map((t) => {
                const partnerType = (t.partners as any)?.type;
                return (
                  <div key={t.id} className="flex justify-between items-center text-[11px] bg-muted/40 rounded-lg p-2.5 gap-2">
                    <div className="min-w-0 flex-1 flex items-center gap-1.5">
                      <span className={cn(
                        "shrink-0 w-1.5 h-1.5 rounded-full",
                        partnerType === "supplier" ? "bg-accent" : "bg-primary"
                      )} />
                      <span className="font-semibold truncate">{(t.partners as any)?.name}</span>
                    </div>
                    <div className="shrink-0">
                      {Number(t.debit) > 0 && <span className="text-destructive font-bold">{Number(t.debit).toLocaleString("ar-EG")}</span>}
                      {Number(t.credit) > 0 && <span className="text-success font-bold">{Number(t.credit).toLocaleString("ar-EG")}</span>}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </Card>
    </div>
  );
};

export default Dashboard;
