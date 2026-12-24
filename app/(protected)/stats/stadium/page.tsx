import { Suspense } from 'react'
import type { Metadata } from 'next'
import StadiumRecords from './_StadiumRecords'

export const metadata: Metadata = {
  title: '球場別の成績',
  description: '球場ごとの打撃成績・投手成績を試合前に振り返る',
}

export default function StadiumPage() {
  return <Suspense><StadiumRecords /></Suspense>
}
