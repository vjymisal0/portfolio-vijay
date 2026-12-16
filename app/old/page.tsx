import Introduction from '@/app/old/_components/introduction'
import LegacyHashRedirect from '@/app/old/_components/legacy-hash-redirect'

export default function Home() {
  return (
    <>
      <LegacyHashRedirect />
      <Introduction />
    </>
  )
}
