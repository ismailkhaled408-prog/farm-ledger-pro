import { Link } from "react-router-dom";
import { ArrowLeft, Bird, Pill } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { sectionPath } from "@/lib/sections";

const sections = [
  {
    id: "poultry" as const,
    title: "دواجن",
    subtitle: "حسابات العملاء والموردين والأعلاف",
    icon: Bird,
    iconClass: "bg-primary/15 text-primary",
    accentClass: "group-hover:border-primary/60",
  },
  {
    id: "meds" as const,
    title: "أدوية",
    subtitle: "حسابات الأدوية والتحصينات البيطرية",
    icon: Pill,
    iconClass: "bg-accent/15 text-accent",
    accentClass: "group-hover:border-accent/60",
  },
];

const Index = () => (
  <main className="min-h-screen bg-background px-4 py-10 sm:px-8 sm:py-16" dir="rtl">
    <div className="mx-auto flex min-h-[70vh] max-w-4xl flex-col justify-center">
      <header className="mb-8 sm:mb-12">
        <p className="mb-3 text-xs font-bold tracking-wide text-primary">المتوكل على الله</p>
        <h1 className="text-3xl font-extrabold text-foreground sm:text-4xl">اختار النشاط</h1>
        <p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground">
          لكل نشاط حساباته وعملاؤه وبياناته المستقلة.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
        {sections.map((section) => (
          <Link
            key={section.id}
            to={sectionPath(section.id)}
            className="group rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Card className={`h-full border border-border/70 bg-card transition-colors ${section.accentClass}`}>
              <CardContent className="flex min-h-40 items-center gap-5 p-5 sm:min-h-48 sm:p-7">
                <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-xl ${section.iconClass}`}>
                  <section.icon className="h-8 w-8" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-2xl font-extrabold text-foreground">{section.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{section.subtitle}</p>
                </div>
                <ArrowLeft className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-1" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  </main>
);

export default Index;
