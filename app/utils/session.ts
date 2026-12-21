export const LEFT_MESSAGES = {
  logout: { text: 'Wylogowano pomyślnie.', error: false },
  expired: { text: 'Twoja sesja wygasła. Zaloguj się ponownie.', error: true },
} as const
export type LeftReason = keyof typeof LEFT_MESSAGES

export const leaveToLogin = (reason: LeftReason) =>
  navigateTo(`${LINKS.LOGIN}?left=${reason}`, { external: true })
