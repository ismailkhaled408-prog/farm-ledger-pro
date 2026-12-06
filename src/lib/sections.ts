export type AppSection = "poultry" | "meds";

export const isAppSection = (value: string | undefined): value is AppSection =>
  value === "poultry" || value === "meds";

export const sectionPath = (section: AppSection, path = "") => {
  const cleanPath = path.replace(/^\/+|\/+$/g, "");
  return cleanPath ? `/${section}/${cleanPath}` : `/${section}`;
};

export const sectionName = (section: AppSection) =>
  section === "poultry" ? "الدواجن والأعلاف" : "الأدوية البيطرية";

export const sectionEmoji = (section: AppSection) =>
  section === "poultry" ? "🐔" : "💊";