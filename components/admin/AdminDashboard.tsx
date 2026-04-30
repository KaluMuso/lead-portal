"use client";

import { m } from "framer-motion";
import { LayoutDashboard, Table2, Wallet, LogOut } from "lucide-react";
import { Nav } from "@/components/ui/Nav";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";
import { OverviewTab } from "./OverviewTab";
import { LeadsTab } from "./LeadsTab";
import { CostTab } from "./CostTab";
import { pageContainer } from "@/lib/motion";

export function AdminDashboard({ onSignOut }: { onSignOut: () => void }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Nav
        homeHref="/admin"
        actions={
          <Button variant="ghost" size="sm" onClick={onSignOut} aria-label="Sign out">
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </Button>
        }
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        <m.div initial="hidden" animate="visible" variants={pageContainer}>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                Lead admin
              </h1>
              <p className="mt-1 text-sm text-muted">
                Convergeo Lead Intelligence Engine · live data
              </p>
            </div>
          </div>

          <Tabs defaultValue="overview" className="w-full">
            <TabsList>
              <TabsTrigger value="overview">
                <LayoutDashboard className="h-3.5 w-3.5 mr-1.5" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="leads">
                <Table2 className="h-3.5 w-3.5 mr-1.5" />
                Leads
              </TabsTrigger>
              <TabsTrigger value="cost">
                <Wallet className="h-3.5 w-3.5 mr-1.5" />
                Cost &amp; usage
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview">
              <OverviewTab />
            </TabsContent>
            <TabsContent value="leads">
              <LeadsTab />
            </TabsContent>
            <TabsContent value="cost">
              <CostTab />
            </TabsContent>
          </Tabs>
        </m.div>
      </main>
    </div>
  );
}
