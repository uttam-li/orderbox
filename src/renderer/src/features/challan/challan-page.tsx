/**
 * Route target for the Challan entry in the sidebar. The real delivery
 * challans replace this placeholder without touching the shell.
 */
function ChallanPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-1.5 px-4 py-6 md:px-8 md:py-10">
      <h1 className="text-xl font-semibold tracking-tight">Challan</h1>
      <p className="text-sm text-muted-foreground">
        Delivery challans for boxes dispatched to companies.
      </p>
    </div>
  )
}

export { ChallanPage }
