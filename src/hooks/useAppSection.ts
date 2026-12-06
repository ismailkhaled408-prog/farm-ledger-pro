import { useParams } from "react-router-dom";
import { isAppSection } from "@/lib/sections";

export const useAppSection = () => {
  const { section: routeSection } = useParams<{ section: string }>();
  return isAppSection(routeSection) ? routeSection : "poultry";
};