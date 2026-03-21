import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, TrendingUp, ShoppingCart, DollarSign } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

type FilterType = "all" | "client" | "supplier";

const Statistics = () => {
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();

  const { data: transactions } = useQuery({
    queryKey: ["transactions-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("transactions")
        .select("*, partners(name, type)")
        .order("date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = (transactions ?? []).filter((t) => {
    const p = t.partners as any;
    if (filterType !== "all" && p?.type !== filterType) return false;
    if (dateFrom && t.date < format(dateFrom, "yyyy-MM-dd")) return false;
    if (dateTo && t.date > format(dateTo, "yyyy-MM-dd")) return false;
    return true;
  });

  // حسابات الإجماليات المفصلة للمبيعات والمشتريات
  let totalSales = 0;
  let totalCollected = 0;
  let totalPurchases = 0;
  let totalPaid = 0;

  const statsMap = new Map<string, { name: string; type: string; totalDebit: number; totalCredit: number; transactionCount: number }>();
  
  filtered.forEach((t) => {
    const p = t.partners as any;
    const type = p?.type ?? "client";
    
    // تجميع الحسابات للكروت اللي فوق
    if (type === "supplier") {
      totalPurchases += Number(t.debit);
      totalPaid += Number(t.credit);
    } else {
      totalSales += Number(t.debit);
      totalCollected += Number(t.credit);
    }

    // تجميع الحسابات لكل شريك عشان القائمة اللي تحت
    const existing = statsMap.get(t.partner_id) ?? { name: p?.name ?? "غير معروف", type, totalDebit: 0, totalCredit: 0, transactionCount: 0 };
    existing.totalDebit += Number(t.debit);
    existing.totalCredit += Number(t.credit);
    existing.transactionCount += 1;
    statsMap.set(t.partner_id, existing);
  });

  // حساب المتبقي والأرباح
  const clientDebts = totalSales - totalCollected; // المديونيات اللي بره
  const supplierRemaining = totalPurchases - totalPaid; // المتبقي علينا
  const netProfit = totalSales - totalPurchases; // أرباح المبيعات (المبيعات - المشتريات)

  const stats = Array.from(statsMap.values()).sort((a, b) => (b.totalDebit - b.totalCredit) - (a.totalDebit - a.totalCredit));

  return (
    <div className="p-3 md:p-6 space-y-4">
      <h1 className="text-base md:text-2xl font-bold">الإحصائيات</h1>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-end">
        <Select value={filterType} onValueChange={(v) => setFilterType(v as FilterType)}>
          <SelectTrigger className="w-24 h-8 text-[11px] rounded-lg"><SelectValue /></SelectTrigger>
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

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* كارت إجمالي المبيعات */}
        <Card className="border border-border/30 bg-card/60">
          <CardContent className="p-3 text-center flex flex-col justify-between h-full">
            <div>
              <div className="w-8 h-8 rounded-lg bg-success/10 flex items-center justify-center mx-auto mb-2">
                <TrendingUp className="h-4 w-4 text-success" />
              </div>
              <p className="text-xs text-muted-foreground font-bold">إجمالي المبيعات</p>
              <p className="text-lg md:text-xl font-extrabold text-success my-1">{totalSales.toLocaleString("ar-EG")}</p>
            </div>
            <div className="flex justify-between items-center text-[10px] md:text-xs text-muted-foreground bg-muted/40 p-2 rounded-lg mt-2 font-semibold">
              <span className="flex-1 border-l border-border/50">المحصل: {totalCollected.toLocaleString("ar-EG")}</span>
              <span className="flex-1">المديونيات: {clientDebts.toLocaleString("ar-EG")}</span>
            </div>
          </CardContent>
        </Card>

        {/* كارت إجمالي المشتريات */}
        <Card className="border border-border/30 bg-card/60">
          <CardContent className="p-3 text-center flex flex-col justify-between h-full">
            <div>
              <div className="w-8 h-8 rounded-lg bg-destructive/10 flex items-center justify-center mx-auto mb-2">
                <ShoppingCart className="h-4 w-4 text-destructive" />
              </div>
              <p className="text-xs text-muted-foreground font-bold">إجمالي المشتريات</p>
              <p className="text-lg md:text-xl font-extrabold text-destructive my-1">{totalPurchases.toLocaleString("ar-EG")}</p>
            </div>
            <div className="flex justify-between items-center text-[10px] md:text-xs text-muted-foreground bg-muted/40 p-2 rounded-lg mt-2 font-semibold">
              <span className="flex-1 border-l border-border/50">المدفوع: {totalPaid.toLocaleString("ar-EG")}</span>
              <span className="flex-1">المتبقي: {supplierRemaining.toLocaleString("ar-EG")}</span>
            </div>
          </CardContent>
        </Card>

        {/* كارت أرباح المبيعات */}
        <Card className="border border-border/30 bg-card/60">
          <CardContent className="p-3 text-center flex flex-col justify-between h-full">
            <div>
              <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center mx-auto mb-2", netProfit >= 0 ? "bg-primary/10" : "bg-destructive/10")}>
                <DollarSign className={cn("h-4 w-4", netProfit >= 0 ? "text-primary" : "text-destructive")} />
              </div>
              <p className="text-xs text-muted-foreground font-bold">أرباح المبيعات</p>
              <p className={cn("text-lg md:text-xl font-extrabold my-1", netProfit >= 0 ? "text-primary" : "text-destructive")}>
                {netProfit.toLocaleString("ar-EG")}
              </p>
            </div>
            <div className="text-[10px] md:text-xs text-muted-foreground bg-muted/40 p-2 rounded-lg mt-2 font-semibold">
              الفرق بين المبيعات والمشتريات
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Per-partner stats as cards */}
      <div className="space-y-2 mt-4">
        <h2 className="text-xs font-bold text-muted-foreground">تفاصيل حسب الشريك</h2>
        {stats.length === 0 ? (
          <p className="text-muted-foreground text-[11px] text-center py-4">لا توجد بيانات</p>
        ) : (
          stats.map((s, i) => {
            const balance = s.totalDebit - s.totalCredit;
            return (
              <Card key={i} className="border border-border/30 bg-card/60">
                <CardContent className="p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold">{s.name}</span>
                      <span className={cn(
                        "text-[8px] px-1.5 py-0.5 rounded-full font-bold",
                        s.type === "supplier" ? "bg-accent/15 text-accent" : "bg-primary/15 text-primary"
                      )}>
                        {s.type === "supplier" ? "مورد" : "عميل"}
                      </span>
                    </div>
                    <span className="text-[10px] text-muted-foreground">{s.transactionCount} عملية</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-[9px] text-muted-foreground">{s.type === "supplier" ? "له (مشتريات)" : "عليه (مسحوبات)"}</p>
                      <p className="text-xs font-bold text-destructive">{s.totalDebit.toLocaleString("ar-EG")}</p>
                    </div>
                    <div>
                      <p className="text-[9px] text-muted-foreground">{s.type === "supplier" ? "دفعنا له" : "دفع"}</p>
                      <p className="text-xs font-bold text-success">{s.totalCredit.toLocaleString("ar-EG")}</p>
                    </div>
                    <div>
                      <p className="text-[9px] text-muted-foreground">الرصيد</p>
                      <p className={cn("text-xs font-bold", balance > 0 ? "text-destructive" : "text-success")}>
                        {balance.toLocaleString("ar-EG")}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Statistics;
