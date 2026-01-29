import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, UserPlus, GitBranch, AlertTriangle } from "lucide-react";

async function getStats() {
  const [
    totalDrivers,
    activeDrivers,
    inactiveDrivers,
    totalLeads,
    interestedLeads,
    pipelineCount,
    pendingPipeline,
    openShortages,
    closedShortages,
  ] = await Promise.all([
    prisma.driver.count(),
    prisma.driver.count({ where: { status: "ACTIVE" } }),
    prisma.driver.count({ where: { status: "INACTIVE" } }),
    prisma.driverLead.count(),
    prisma.driverLead.count({ where: { status: "INTERESTED" } }),
    prisma.driverPipeline.count(),
    prisma.driverPipeline.count({ where: { onboardingStatus: "PENDING" } }),
    prisma.driverShortage.count({ where: { status: "OPEN" } }),
    prisma.driverShortage.count({ where: { status: "CLOSED" } }),
  ]);

  return {
    totalDrivers,
    activeDrivers,
    inactiveDrivers,
    totalLeads,
    interestedLeads,
    pipelineCount,
    pendingPipeline,
    openShortages,
    closedShortages,
  };
}

export default async function DashboardPage() {
  const stats = await getStats();

  const cards = [
    {
      title: "Total Drivers",
      value: stats.totalDrivers,
      subtitle: `${stats.activeDrivers} active, ${stats.inactiveDrivers} inactive`,
      icon: Users,
      color: "text-cityflo-blue-dark",
      bg: "bg-cityflo-blue/10",
    },
    {
      title: "Sourcing Leads",
      value: stats.totalLeads,
      subtitle: `${stats.interestedLeads} interested`,
      icon: UserPlus,
      color: "text-cityflo-gold-dark",
      bg: "bg-cityflo-gold/10",
    },
    {
      title: "Pipeline",
      value: stats.pipelineCount,
      subtitle: `${stats.pendingPipeline} pending onboarding`,
      icon: GitBranch,
      color: "text-cityflo-navy",
      bg: "bg-cityflo-navy/10",
    },
    {
      title: "Shortages",
      value: stats.openShortages,
      subtitle: `${stats.closedShortages} closed`,
      icon: AlertTriangle,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
  ];

  return (
    <div>
      <h1 className="text-3xl font-bold mb-8 text-cityflo-navy">Dashboard</h1>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
              <div className={`rounded-lg p-2 ${card.bg}`}>
                <card.icon className={`h-4 w-4 ${card.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-cityflo-navy">{card.value}</div>
              <p className="text-xs text-muted-foreground">{card.subtitle}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-cityflo-navy">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <a
              href="/drivers"
              className="block rounded-lg border p-4 hover:bg-cityflo-gold/5 hover:border-cityflo-gold/30 transition-colors"
            >
              <h3 className="font-semibold text-cityflo-navy">Manage Drivers</h3>
              <p className="text-sm text-muted-foreground">
                View and manage driver records
              </p>
            </a>
            <a
              href="/leads"
              className="block rounded-lg border p-4 hover:bg-cityflo-gold/5 hover:border-cityflo-gold/30 transition-colors"
            >
              <h3 className="font-semibold text-cityflo-navy">View Leads</h3>
              <p className="text-sm text-muted-foreground">
                Track sourcing leads and follow-ups
              </p>
            </a>
            <a
              href="/shortages"
              className="block rounded-lg border p-4 hover:bg-cityflo-gold/5 hover:border-cityflo-gold/30 transition-colors"
            >
              <h3 className="font-semibold text-cityflo-navy">Handle Shortages</h3>
              <p className="text-sm text-muted-foreground">
                Manage driver shortages and replacements
              </p>
            </a>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-cityflo-navy">System Info</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Platform</span>
                <span className="font-medium">Cityflo UDOP v1.0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Database</span>
                <span>PostgreSQL</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Framework</span>
                <span>Next.js 14</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
