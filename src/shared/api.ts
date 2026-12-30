/**
 * Serializable envelopes for every typed IPC call. Errors carry only stable
 * codes and user-safe messages; unexpected failures are mapped in Main.
 */
export type ApiError<TCode extends string, TField extends string> = {
  code: TCode
  message: string
  fieldErrors?: Partial<Record<TField, string>>
}

export type ApiResult<T, E = ApiError<string, string>> =
  { ok: true; data: T } | { ok: false; error: E }
