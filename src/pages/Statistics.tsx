import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, TrendingDown, TrendingUp, Scale } from "lucide-react";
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

  const statsMap = new Map<string, { name: string; type: string; totalDebit: number; totalCredit: number; transactionCount: number }>();
  filtered.forEach((t) => {
    const p = t.partners as any;
    const existing = statsMap.get(t.partner_id) ?? { name: p?.name ?? "غير معروف", type: p?.type ?? "client", totalDebit: 0, totalCredit: 0, transactionCount: 0 };
    existing.totalDebit += Number(t.debit);
    existing.totalCredit += Number(t.credit);
    existing.transactionCount += 1;
    statsMap.set(t.partner_id, existing);
  });

  const stats = Array.from(statsMap.values()).sort((a, b) => (b.totalDebit - b.totalCredit) - (a.totalDebit - a.totalCredit));
  const grandDebit = stats.reduce((s, r) => s + r.totalDebit, 0);
  const grandCredit = stats.reduce((s, r) => s + r.totalCredit, 0);
  const grandBalance = grandDebit - grandCredit;

  return (
    <div className="p-3 md:p-6 space-y-3">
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

      {/* Summary */}
      <div className="grid grid-cols-3 gap-2">
        <Card className="border border-border/30 bg-card/60">
          <CardContent className="p-2.5 text-center">
            <div className="w-7 h-7 rounded-lg bg-destructive/10 flex items-center justify-center mx-auto mb-1">
              <TrendingDown className="h-3.5 w-3.5 text-destructive" />
            </div>
            <p className="text-[9px] text-muted-foreground">{filterType === "supplier" ? "مشتريات" : "مديونيات"}</p>
            <p className="text-sm font-extrabold text-destructive">{grandDebit.toLocaleString("ar-EG")}</p>
          </CardContent>
        </Card>
        <Card className="border border-border/30 bg-card/60">
          <CardContent className="p-2.5 text-center">
            <div className="w-7 h-7 rounded-lg bg-success/10 flex items-center justify-center mx-auto mb-1">
              <TrendingUp className="h-3.5 w-3.5 text-success" />
            </div>
            <p className="text-[9px] text-muted-foreground">مدفوعات</p>
            <p className="text-sm font-extrabold text-success">{grandCredit.toLocaleString("ar-EG")}</p>
          </CardContent>
        </Card>
        <Card className="border border-border/30 bg-card/60">
          <CardContent className="p-2.5 text-center">
            <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center mx-auto mb-1", grandBalance > 0 ? "bg-destructive/10" : "bg-success/10")}>
              <Scale className={cn("h-3.5 w-3.5", grandBalance > 0 ? "text-destructive" : "text-success")} />
            </div>
            <p className="text-[9px] text-muted-foreground">الصافي</p>
            <p className={cn("text-sm font-extrabold", grandBalance > 0 ? "text-destructive" : "text-success")}>
              {grandBalance.toLocaleString("ar-EG")}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Per-partner stats as cards */}
      <div className="space-y-2">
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
                      {/* هنا غيرنا الكلمة بناءً على نوع الشريك */}
                      <p className="text-[9px] text-muted-foreground">{s.type === "supplier" ? "له" : "عليه"}</p>
                      <p className="text-xs font-bold text-destructive">{s.totalDebit.toLocaleString("ar-EG")}</p>
                    </div>
                    <div>
                      {/* وهنا كمان */}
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
