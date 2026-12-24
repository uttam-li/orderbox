/**
 * Route target for the Credit entry in the sidebar. The real credits list
 * replaces this placeholder without touching the shell.
 */
function CreditPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-1.5 px-4 py-6 md:px-8 md:py-10">
      <h1 className="text-xl font-semibold tracking-tight">Credit</h1>
      <p className="text-sm text-muted-foreground">
        Payments received from companies, by bank or cash.
      </p>
    </div>
  )
}

export { CreditPage }
