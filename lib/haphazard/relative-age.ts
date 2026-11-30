/**
 * Haphazard fork: the compact age shown on a List view row ("now", "5m", "2h",
 * "3d"), with a short date past a week. Pure so the thresholds are testable.
 */

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

export function relativeAge(date: Date | string | null | undefined, now: number = Date.now()): string {
  if (!date) return ""
  const at = typeof date === "string" ? new Date(date) : date
  const t = at.getTime()
  if (Number.isNaN(t)) return ""
  const diff = now - t
  if (diff < MINUTE) return "now"
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}m`
  if (diff < DAY) return `${Math.floor(diff / HOUR)}h`
  if (diff < 7 * DAY) return `${Math.floor(diff / DAY)}d`
  const sameYear = new Date(now).getFullYear() === at.getFullYear()
  const day = `${at.getDate()} ${MONTHS[at.getMonth()]}`
  return sameYear ? day : `${day} ${at.getFullYear()}`
}
