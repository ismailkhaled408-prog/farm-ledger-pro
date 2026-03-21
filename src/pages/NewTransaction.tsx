import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useBusinessSettings } from "@/hooks/useBusinessSettings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, Save, ShoppingCart, Wallet } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";

const NewTransaction = () => {
  const queryClient = useQueryClient();
  const { data: bizSettings } = useBusinessSettings();

  const [partnerId, setPartnerId] = useState("");
  const [date, setDate] = useState<Date>(new Date());
  const [type, setType] = useState<"debit" | "credit">("debit");
  const [productName, setProductName] = useState("فراخ");
  const [quantity, setQuantity] = useState("");
  const [unitPrice, setUnitPrice] = useState("");
  const [creditAmount, setCreditAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("نقدي");
  const [notes, setNotes] = useState("");

  const { data: partners } = useQuery({
    queryKey: ["partners"],
    queryFn: async () => {
      const { data, error } = await supabase.from("partners").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const selectedPartner = partners?.find((p) => p.id === partnerId);
  const isSupplier = selectedPartner?.type === "supplier";

  const calculatedAmount = type === "debit"
    ? (parseFloat(quantity) || 0) * (parseFloat(unitPrice) || 0)
    : parseFloat(creditAmount) || 0;

  const autoDescription = type === "debit"
    ? `${productName} - ${quantity || "0"} × ${unitPrice || "0"} ج.م${notes ? ` (${notes})` : ""}`
    : `دفع ${paymentMethod}${notes ? ` - ${notes}` : ""}`;

  const mutation = useMutation({
    mutationFn: async () => {
      if (!partnerId || calculatedAmount <= 0) throw new Error("بيانات غير صحيحة");
      const { error } = await supabase.from("transactions").insert({
        partner_id: partnerId,
        date: format(date, "yyyy-MM-dd"),
        description: autoDescription,
        debit: type === "debit" ? calculatedAmount : 0,
        credit: type === "credit" ? calculatedAmount : 0,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["transactions-all"] });
      setQuantity(""); setUnitPrice(""); setCreditAmount(""); setNotes("");
      toast.success("تمت إضافة العملية بنجاح");
    },
    onError: (e) => toast.error(e.message || "حدث خطأ"),
  });

  const productOptions = bizSettings?.products && Array.isArray(bizSettings.products) && bizSettings.products.length > 0
    ? bizSettings.products
    : ["فراخ", "علف", "بيض", "أخرى"];

  return (
    <div className="p-3 md:p-6 max-w-xl mx-auto space-y-3">
      <h1 className="text-base md:text-2xl font-bold">إضافة عملية جديدة</h1>

      <Card className="border border-border/30 bg-card/60">
        <CardContent className="p-3 space-y-3">
          {/* Partner */}
          <div>
            <label className="text-xs font-medium mb-1 block">العميل/المورد</label>
            <Select value={partnerId} onValueChange={setPartnerId}>
              <SelectTrigger className="h-9 text-sm" dir="rtl"><SelectValue placeholder="اختر..." /></SelectTrigger>
              <SelectContent dir="rtl">
                {partners?.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.name} ({p.type === "client" ? "عميل" : "مورد"})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedPartner && (
            <div className={cn(
              "rounded-lg p-2.5 text-center text-xs font-bold",
              isSupplier ? "bg-accent/15 text-accent" : "bg-primary/15 text-primary"
            )}>
              {isSupplier ? "🏭 مورد - أنت بتشتري منه" : "👤 عميل - بياخد منك بضاعة"}
            </div>
          )}

          {/* Date */}
          <div>
            <label className="text-xs font-medium mb-1 block">التاريخ</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full h-9 text-sm justify-start">
                  <CalendarIcon className="ml-2 h-3.5 w-3.5" />
                  {format(date, "yyyy/MM/dd")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={date} onSelect={(d) => d && setDate(d)} className="p-3 pointer-events-auto" />
              </PopoverContent>
            </Popover>
          </div>

          {/* Type */}
          <div>
            <label className="text-xs font-medium mb-1 block">النوع</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setType("debit")}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all border",
                  type === "debit"
                    ? "bg-destructive/15 text-destructive border-destructive/30"
                    : "bg-muted/30 text-muted-foreground border-border/30"
                )}
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                {isSupplier ? "شراء منه" : "عليه"}
              </button>
              <button
                onClick={() => setType("credit")}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all border",
                  type === "credit"
                    ? "bg-success/15 text-success border-success/30"
                    : "bg-muted/30 text-muted-foreground border-border/30"
                )}
              >
                <Wallet className="h-3.5 w-3.5" />
                {isSupplier ? "دفع له" : "دفع نقدي"}
              </button>
            </div>
          </div>

          {type === "debit" ? (
            <>
              <div>
                <label className="text-xs font-medium mb-1 block">المنتج</label>
                <Select value={productName} onValueChange={setProductName}>
                  <SelectTrigger className="h-9 text-sm" dir="rtl"><SelectValue /></SelectTrigger>
                  <SelectContent dir="rtl">
                    {productOptions.map((prod: string) => (
                      <SelectItem key={prod} value={prod}>{prod}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-medium mb-1 block">الكمية</label>
                  <Input type="number" min="0" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="50" className="h-9 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-medium mb-1 block">سعر الوحدة</label>
                  <Input type="number" min="0" step="0.5" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} placeholder="85" className="h-9 text-sm" />
                </div>
              </div>
              {calculatedAmount > 0 && (
                <div className="bg-destructive/10 rounded-lg p-2.5 text-center">
                  <span className="text-[10px] text-muted-foreground">الإجمالي: </span>
                  <span className="text-base font-extrabold text-destructive">{calculatedAmount.toLocaleString("ar-EG")} ج.م</span>
                </div>
              )}
            </>
          ) : (
            <>
              <div>
                <label className="text-xs font-medium mb-1 block">طريقة الدفع</label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger className="h-9 text-sm" dir="rtl"><SelectValue /></SelectTrigger>
                  <SelectContent dir="rtl">
                    <SelectItem value="نقدي">نقدي</SelectItem>
                    <SelectItem value="بريد">بريد</SelectItem>
                    <SelectItem value="تحويل بنكي">تحويل بنكي</SelectItem>
                    <SelectItem value="فودافون كاش">فودافون كاش</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">المبلغ</label>
                <Input type="number" min="0" step="0.01" value={creditAmount} onChange={(e) => setCreditAmount(e.target.value)} placeholder="0.00" className="h-9 text-sm" />
              </div>
            </>
          )}

          <div>
            <label className="text-xs font-medium mb-1 block">ملاحظات (اختياري)</label>
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="تفاصيل إضافية..." className="h-9 text-sm" />
          </div>

          {calculatedAmount > 0 && (
            <div className="bg-muted/40 rounded-lg p-2.5 border border-border/30">
              <span className="text-[10px] text-muted-foreground block mb-0.5">التفاصيل:</span>
              <span className="text-xs font-semibold">{autoDescription}</span>
            </div>
          )}

          <Button
            className="w-full h-10 text-sm gap-2 font-bold"
            disabled={!partnerId || calculatedAmount <= 0 || mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            <Save className="h-4 w-4" />
            {mutation.isPending ? "جاري الحفظ..." : "حفظ العملية"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default NewTransaction;
