import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { PlusCircle, Pencil, Trash2, Phone, User, Truck } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Database } from "@/integrations/supabase/types";

type Partner = Database["public"]["Tables"]["partners"]["Row"];
type PartnerInsert = Database["public"]["Tables"]["partners"]["Insert"];

const Partners = () => {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Partner | null>(null);
  const [form, setForm] = useState<PartnerInsert>({ name: "", type: "client", phone: "", notes: "" });

  const { data: partners, isLoading } = useQuery({
    queryKey: ["partners"],
    queryFn: async () => {
      const { data, error } = await supabase.from("partners").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: PartnerInsert & { id?: string }) => {
      if (data.id) {
        const { error } = await supabase.from("partners").update(data).eq("id", data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("partners").insert(data);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partners"] });
      setOpen(false);
      setEditing(null);
      setForm({ name: "", type: "client", phone: "", notes: "" });
      toast.success("تم الحفظ بنجاح");
    },
    onError: () => toast.error("حدث خطأ أثناء الحفظ"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("partners").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partners"] });
      toast.success("تم الحذف بنجاح");
    },
    onError: () => toast.error("لا يمكن حذف هذا الشريك (قد تكون هناك عمليات مرتبطة)"),
  });

  const openEdit = (p: Partner) => {
    setEditing(p);
    setForm({ name: p.name, type: p.type, phone: p.phone ?? "", notes: p.notes ?? "" });
    setOpen(true);
  };

  const openNew = () => {
    setEditing(null);
    setForm({ name: "", type: "client", phone: "", notes: "" });
    setOpen(true);
  };

  const clients = partners?.filter((p) => p.type === "client") ?? [];
  const suppliers = partners?.filter((p) => p.type === "supplier") ?? [];

  const PartnerCard = ({ p }: { p: Partner }) => (
    <Card className="border border-border/30 bg-card/60">
      <CardContent className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className={cn(
              "w-9 h-9 rounded-xl flex items-center justify-center shrink-0",
              p.type === "supplier" ? "bg-accent/15" : "bg-primary/15"
            )}>
              {p.type === "supplier"
                ? <Truck className="h-4 w-4 text-accent" />
                : <User className="h-4 w-4 text-primary" />
              }
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold truncate">{p.name}</p>
              {p.phone && (
                <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                  <Phone className="h-2.5 w-2.5" /> {p.phone}
                </p>
              )}
            </div>
          </div>
          <div className="flex gap-1 shrink-0">
            <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg" onClick={() => openEdit(p)}>
              <Pencil className="h-3 w-3 text-primary" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg" onClick={() => deleteMutation.mutate(p.id)}>
              <Trash2 className="h-3 w-3 text-destructive" />
            </Button>
          </div>
        </div>
        {p.notes && <p className="text-[10px] text-muted-foreground mt-2 truncate">{p.notes}</p>}
      </CardContent>
    </Card>
  );

  return (
    <div className="p-3 md:p-6 space-y-3">
      <div className="flex justify-between items-center gap-2">
        <h1 className="text-base md:text-2xl font-bold">العملاء والموردين</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openNew} size="sm" className="gap-1.5 text-xs h-8 rounded-lg">
              <PlusCircle className="h-3.5 w-3.5" />
              إضافة
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{editing ? "تعديل" : "إضافة"} شريك</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 mt-3">
              <div>
                <label className="text-xs font-medium mb-1 block">الاسم</label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="اسم العميل/المورد" className="h-9 text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">النوع</label>
                <Select value={form.type ?? "client"} onValueChange={(v) => setForm({ ...form, type: v as "client" | "supplier" })}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="client">عميل</SelectItem>
                    <SelectItem value="supplier">مورد</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">رقم التليفون</label>
                <Input value={form.phone ?? ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="01xxxxxxxxx" className="h-9 text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">ملاحظات</label>
                <Textarea value={form.notes ?? ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="ملاحظات..." className="text-sm min-h-[60px]" />
              </div>
              <Button
                className="w-full h-9 text-sm"
                disabled={!form.name || saveMutation.isPending}
                onClick={() => saveMutation.mutate(editing ? { ...form, id: editing.id } : form)}
              >
                {saveMutation.isPending ? "جاري الحفظ..." : "حفظ"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <p className="text-center text-muted-foreground text-sm py-8">جاري التحميل...</p>
      ) : (
        <div className="space-y-4">
          {clients.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-xs font-bold text-primary flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" /> العملاء ({clients.length})
              </h2>
              <div className="grid gap-2">
                {clients.map((p) => <PartnerCard key={p.id} p={p} />)}
              </div>
            </div>
          )}
          {suppliers.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-xs font-bold text-accent flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5" /> الموردين ({suppliers.length})
              </h2>
              <div className="grid gap-2">
                {suppliers.map((p) => <PartnerCard key={p.id} p={p} />)}
              </div>
            </div>
          )}
          {!partners?.length && (
            <p className="text-center text-muted-foreground text-sm py-8">لا يوجد شركاء بعد</p>
          )}
        </div>
      )}
    </div>
  );
};

export default Partners;
