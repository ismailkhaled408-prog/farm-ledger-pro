import { useState, useEffect } from "react";
import { useBusinessSettings, useUpdateBusinessSettings } from "@/hooks/useBusinessSettings";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Save, Plus, X, Store, Package } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const Settings = () => {
  const { data: settings, isLoading } = useBusinessSettings();
  const updateMutation = useUpdateBusinessSettings();

  const [name, setName] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [subtitleEn, setSubtitleEn] = useState("");
  const [products, setProducts] = useState<string[]>(["فراخ", "علف", "بيض", "أخرى"]);
  const [newProduct, setNewProduct] = useState("");

  useEffect(() => {
    if (settings) {
      setName(settings.business_name || "");
      setSubtitle(settings.business_subtitle || "");
      setNameEn(settings.business_name_en || "");
      setSubtitleEn(settings.business_subtitle_en || "");
      if (settings.products && Array.isArray(settings.products)) {
        setProducts(settings.products);
      }
    }
  }, [settings]);

  const handleAddProduct = () => {
    const trimmed = newProduct.trim();
    if (!trimmed) return;
    if (products.includes(trimmed)) { toast.error("موجود بالفعل"); return; }
    setProducts([...products, trimmed]);
    setNewProduct("");
  };

  const handleSave = () => {
    updateMutation.mutate(
      { business_name: name, business_subtitle: subtitle, business_name_en: nameEn, business_subtitle_en: subtitleEn, products },
      { onSuccess: () => toast.success("تم حفظ الإعدادات"), onError: () => toast.error("حدث خطأ") }
    );
  };

  if (isLoading) return <div className="p-6 text-center text-muted-foreground text-sm">جاري التحميل...</div>;

  return (
    <div className="p-3 md:p-6 max-w-xl mx-auto space-y-3">
      <h1 className="text-base md:text-2xl font-bold">الإعدادات</h1>

      {/* Store Info */}
      <Card className="border border-border/30 bg-card/60">
        <CardContent className="p-3 space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
              <Store className="h-3.5 w-3.5 text-primary" />
            </div>
            <span className="text-xs font-bold">بيانات المحل</span>
          </div>
          <div>
            <label className="text-xs font-medium mb-1 block">اسم المحل (عربي)</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="المتوكل على الله" dir="rtl" className="h-9 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium mb-1 block">الوصف (عربي)</label>
            <Input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="جميع أنواع الأعلاف والدواجن" dir="rtl" className="h-9 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium mb-1 block">اسم المحل (إنجليزي)</label>
            <Input value={nameEn} onChange={(e) => setNameEn(e.target.value)} placeholder="Al-Mutawakel" dir="ltr" className="h-9 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium mb-1 block">الوصف (إنجليزي)</label>
            <Input value={subtitleEn} onChange={(e) => setSubtitleEn(e.target.value)} placeholder="Poultry & Feed Trading" dir="ltr" className="h-9 text-sm" />
          </div>
        </CardContent>
      </Card>

      {/* Products */}
      <Card className="border border-border/30 bg-card/60">
        <CardContent className="p-3 space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-7 h-7 rounded-lg bg-accent/10 flex items-center justify-center">
              <Package className="h-3.5 w-3.5 text-accent" />
            </div>
            <span className="text-xs font-bold">قائمة المنتجات</span>
          </div>
          <div className="flex gap-2" dir="rtl">
            <Input
              value={newProduct}
              onChange={(e) => setNewProduct(e.target.value)}
              placeholder="منتج جديد..."
              onKeyDown={(e) => e.key === 'Enter' && handleAddProduct()}
              className="h-9 text-sm"
            />
            <Button onClick={handleAddProduct} variant="secondary" size="sm" className="gap-1 h-9 text-xs shrink-0">
              <Plus className="h-3 w-3" /> إضافة
            </Button>
          </div>
          <div className="flex flex-wrap gap-1.5 justify-end">
            {products.map((prod) => (
              <div key={prod} className="flex items-center gap-1.5 bg-muted/50 px-2.5 py-1 rounded-full border border-border/30 text-xs">
                <span className="font-medium">{prod}</span>
                <button onClick={() => setProducts(products.filter((p) => p !== prod))} className="text-muted-foreground hover:text-destructive">
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Button className="w-full h-10 text-sm gap-2 font-bold" onClick={handleSave} disabled={updateMutation.isPending}>
        <Save className="h-4 w-4" />
        {updateMutation.isPending ? "جاري الحفظ..." : "حفظ الإعدادات"}
      </Button>
    </div>
  );
};

export default Settings;
