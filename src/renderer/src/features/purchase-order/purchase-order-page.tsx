/**
 * Route target for the Purchase Order entry in the sidebar. The real orders
 * list replaces this placeholder without touching the shell.
 */
function PurchaseOrderPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-1.5 px-4 py-6 md:px-8 md:py-10">
      <h1 className="text-xl font-semibold tracking-tight">Purchase Order</h1>
      <p className="text-sm text-muted-foreground">
        Purchase orders from companies for your box models.
      </p>
    </div>
  )
}

export { PurchaseOrderPage }
