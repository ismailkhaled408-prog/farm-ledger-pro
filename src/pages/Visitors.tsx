import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, Monitor, Smartphone, Globe, Tablet } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { useEffect } from "react";

const Visitors = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: visitors, isLoading } = useQuery({
    queryKey: ["visitors"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("visitors")
        .select("*")
        .order("visited_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel("visitors-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "visitors" },
        () => {
          queryClient.invalidateQueries({ queryKey: ["visitors"] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const getDeviceIcon = (ua: string | null) => {
    if (!ua) return Globe;
    const lower = ua.toLowerCase();
    if (lower.includes("ipad") || lower.includes("tablet")) return Tablet;
    if (lower.includes("iphone") || lower.includes("android") || lower.includes("sm-") || lower.includes("pixel") || lower.includes("redmi") || lower.includes("samsung")) return Smartphone;
    if (lower.includes("windows") || lower.includes("mac") || lower.includes("linux")) return Monitor;
    return Smartphone;
  };

  return (
    <div className="p-3 md:p-6 space-y-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-base md:text-xl font-bold">سجل الزيارات</h1>
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowRight className="h-4 w-4" />
          رجوع
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        آخر 100 زيارة • تحديث تلقائي 🟢
      </p>

      {isLoading ? (
        <p className="text-center text-muted-foreground text-sm py-8">جاري التحميل...</p>
      ) : !visitors?.length ? (
        <p className="text-center text-muted-foreground text-sm py-8">لا توجد زيارات بعد</p>
      ) : (
        <div className="space-y-2">
          {visitors.map((v) => {
            const DeviceIcon = getDeviceIcon(v.user_agent);
            return (
              <Card key={v.id} className="border border-border/30 bg-card/60">
                <CardContent className="p-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <DeviceIcon className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold truncate">{v.user_agent || "غير معروف"}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-muted-foreground font-mono">{v.ip_address || "—"}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      {format(new Date(v.visited_at), "dd MMMM yyyy - hh:mm a", { locale: ar })}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Visitors;
