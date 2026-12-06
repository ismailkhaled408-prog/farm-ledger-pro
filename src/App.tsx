import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import AppLayout from "./components/AppLayout";
import Dashboard from "./pages/Dashboard";
import AccountStatement from "./pages/AccountStatement";
import Partners from "./pages/Partners";
import NewTransaction from "./pages/NewTransaction";
import Statistics from "./pages/Statistics";
import Settings from "./pages/Settings";
import Visitors from "./pages/Visitors";
import NotFound from "./pages/NotFound";
import Hub from "./pages/Index";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Hub />} />
          <Route path="/:section" element={<AppLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="statement" element={<AccountStatement />} />
            <Route path="partners" element={<Partners />} />
            <Route path="transactions/new" element={<NewTransaction />} />
            <Route path="statistics" element={<Statistics />} />
            <Route path="settings" element={<Settings />} />
            <Route path="visitors-log" element={<Visitors />} />
          </Route>
          <Route path="/statement" element={<Navigate to="/poultry/statement" replace />} />
          <Route path="/partners" element={<Navigate to="/poultry/partners" replace />} />
          <Route path="/transactions/new" element={<Navigate to="/poultry/transactions/new" replace />} />
          <Route path="/statistics" element={<Navigate to="/poultry/statistics" replace />} />
          <Route path="/settings" element={<Navigate to="/poultry/settings" replace />} />
          <Route path="/visitors-log" element={<Navigate to="/poultry/visitors-log" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
