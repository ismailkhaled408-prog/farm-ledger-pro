import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAppSection } from "@/hooks/useAppSection";

export interface BusinessSettings {
  id: string;
  business_name: string;
  business_subtitle: string;
  business_name_en: string;
  business_subtitle_en: string;
  products: string[] | null;
}

export const useBusinessSettings = () => {
  const section = useAppSection();
  return useQuery({
    queryKey: ["business-settings", section],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("business_settings")
        .select("*")
        .eq("section", section)
        .limit(1)
        .single();
      if (error) throw error;
      return data as BusinessSettings;
    },
  });
};

export const useUpdateBusinessSettings = () => {
  const section = useAppSection();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (settings: Partial<Omit<BusinessSettings, "id">>) => {
      const { data: existing } = await supabase
        .from("business_settings")
        .select("id")
        .eq("section", section)
        .limit(1)
        .single();
      if (!existing) throw new Error("No settings found");
      const { error } = await supabase
        .from("business_settings")
        .update({ ...settings, updated_at: new Date().toISOString() })
        .eq("id", existing.id)
        .eq("section", section);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["business-settings", section] });
    },
  });
};
