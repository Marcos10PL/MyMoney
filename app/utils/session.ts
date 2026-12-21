export const LEFT_MESSAGES = {
  logout: { text: 'Wylogowano pomyślnie', error: false },
  expired: { text: 'Sesja wygasła. Wymagane ponowne logowanie.', error: true },
} as const
export type LeftReason = keyof typeof LEFT_MESSAGES

export const leaveToLogin = (reason: LeftReason) =>
  navigateTo(`${LINKS.LOGIN}?left=${reason}`, { external: true })
