"use client";

import { useState } from "react";
import { TabNav, type TabId } from "@/components/TabNav";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { ProfileSummaryCards } from "@/components/profile/ProfileSummaryCards";
import { DayInTheLifeCard } from "@/components/day-in-the-life/DayInTheLifeCard";
import { MealsTab } from "@/components/meals/MealsTab";
import { WeeklyOpsReview } from "@/components/weekly-ops/WeeklyOpsReview";
import { SeedDataLoader } from "@/components/SeedDataLoader";
import { ErrorBoundary } from "@/components/ErrorBoundary";

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabId>("profile");

  const handleTabChange = (tab: TabId) => setActiveTab(tab);

  return (
    <div className="space-y-8">
      <SeedDataLoader />
      <header className="text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          BioLedger
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          FinOps for Nutrition
        </p>
      </header>

      <TabNav value={activeTab} onValueChange={(v) => setActiveTab(v as TabId)}>
        {activeTab === "profile" && (
          <ErrorBoundary>
            <div className="space-y-8">
              <ProfileForm />
              <ProfileSummaryCards />
            </div>
          </ErrorBoundary>
        )}
        {activeTab === "training" && (
          <ErrorBoundary>
            <DayInTheLifeCard setActiveTab={handleTabChange} />
          </ErrorBoundary>
        )}
        {activeTab === "meals" && (
          <ErrorBoundary>
            <MealsTab />
          </ErrorBoundary>
        )}
        {activeTab === "weekly-ops" && (
          <ErrorBoundary>
            <WeeklyOpsReview />
          </ErrorBoundary>
        )}
      </TabNav>
    </div>
  );
}
