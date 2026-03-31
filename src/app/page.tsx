"use client";

import { useState } from "react";
import { TabNav, type TabId } from "@/components/TabNav";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { ProfileSummaryCards } from "@/components/profile/ProfileSummaryCards";
import { DayInTheLifeCard } from "@/components/day-in-the-life/DayInTheLifeCard";
import { MealsTab } from "@/components/meals/MealsTab";
import { WeeklyOpsReview } from "@/components/weekly-ops/WeeklyOpsReview";
import { AppHeader } from "@/components/AppHeader";
import { ErrorBoundary } from "@/components/ErrorBoundary";

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabId>("profile");

  const handleTabChange = (tab: TabId) => setActiveTab(tab);

  return (
    <div className="space-y-8">
      <AppHeader />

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
