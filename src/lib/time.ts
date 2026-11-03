const VN_TIMEZONE = 'Asia/Ho_Chi_Minh'

const vnDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: VN_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/**
 * Lấy chuỗi ngày theo định dạng YYYY-MM-DD theo múi giờ Việt Nam (Asia/Ho_Chi_Minh).
 * @param now Đối tượng Date cần lấy ngày (mặc định là thời điểm hiện tại).
 * @returns Chuỗi ngày định dạng YYYY-MM-DD.
 */
export function todayVN(now: Date = new Date()): string {
  const parts = vnDateFormatter.formatToParts(now)
  const year = parts.find((p) => p.type === 'year')?.value
  const month = parts.find((p) => p.type === 'month')?.value
  const day = parts.find((p) => p.type === 'day')?.value

  if (!year || !month || !day) {
    throw new Error('Failed to format date for Asia/Ho_Chi_Minh')
  }

  return `${year}-${month}-${day}`
}

/**
 * Cộng hoặc trừ n ngày vào chuỗi ngày YYYY-MM-DD.
 * @param date Chuỗi ngày theo định dạng YYYY-MM-DD.
 * @param n Số ngày cần cộng thêm (n có thể âm hoặc dương).
 * @returns Chuỗi ngày mới định dạng YYYY-MM-DD.
 */
export function addDays(date: string, n: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!match) {
    throw new Error(`Invalid date format: ${date}. Expected YYYY-MM-DD.`)
  }

  const year = parseInt(match[1], 10)
  const month = parseInt(match[2], 10) - 1
  const day = parseInt(match[3], 10)

  const targetDate = new Date(Date.UTC(year, month, day + n))

  const resYear = targetDate.getUTCFullYear()
  const resMonth = String(targetDate.getUTCMonth() + 1).padStart(2, '0')
  const resDay = String(targetDate.getUTCDate()).padStart(2, '0')

  return `${resYear}-${resMonth}-${resDay}`
}
