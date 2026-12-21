// shared/utils lean on Nuxt auto-imports; give them the same names
import * as consts from '#shared/utils/const'
import * as dates from '#shared/utils/dates'
import * as lists from '#shared/utils/lists'
import * as money from '#shared/utils/money'

Object.assign(globalThis, consts, dates, lists, money)
