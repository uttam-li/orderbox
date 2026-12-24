/**
 * Route target for the Dashboard entry in the sidebar. The real overview
 * replaces this placeholder without touching the shell.
 */
function DashboardPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-1.5 px-4 py-6 md:px-8 md:py-10">
      <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>
      <p className="text-sm text-muted-foreground">Overview of your workspace.</p>
    </div>
  )
}

export { DashboardPage }
