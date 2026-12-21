// a failure is thrown, so a response is always a success
export type APIResponse<T = never> = { success: true; message: string } & ([
  T,
] extends [never]
  ? unknown
  : { data: T })
