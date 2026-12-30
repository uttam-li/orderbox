/** Route params are text; only positive safe integers identify a purchase order. */
export function parsePurchaseOrderIdParam(value: string | undefined): number | null {
  if (!value || !/^[1-9]\d*$/.test(value)) {
    return null
  }
  const id = Number(value)
  return Number.isSafeInteger(id) ? id : null
}

export function noticeFromLocationState(state: unknown): string | undefined {
  if (typeof state !== 'object' || state === null || !('notice' in state)) {
    return undefined
  }
  return typeof state.notice === 'string' ? state.notice : undefined
}
