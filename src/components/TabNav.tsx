"use client";

import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export type TabId = "profile" | "training" | "meals" | "weekly-ops";

const tabs: { id: TabId; label: string }[] = [
  { id: "profile", label: "Profile" },
  { id: "training", label: "Day in the Life" },
  { id: "meals", label: "Meals" },
  { id: "weekly-ops", label: "Weekly Ops Review" },
];

export function TabNav({
  value,
  onValueChange,
  children,
}: {
  value: TabId;
  onValueChange: (v: string) => void;
  children: React.ReactNode;
}) {
  return (
    <Tabs value={value} onValueChange={onValueChange} className="w-full">
      <TabsList className="mb-6 grid w-full grid-cols-4 rounded-full bg-muted/80 p-1">
        {tabs.map((tab) => (
          <TabsTrigger
            key={tab.id}
            value={tab.id}
            className={cn(
              "rounded-full data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm"
            )}
          >
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {children}
    </Tabs>
  );
}
