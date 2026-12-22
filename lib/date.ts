/** 日本時間の今日（YYYY-MM-DD）。toISOString() は UTC なので、朝9時より前は前日になる */
export function todayJst(): string {
  const p = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date())
  const get = (t: string) => p.find(x => x.type === t)!.value
  return `${get('year')}-${get('month')}-${get('day')}`
}
