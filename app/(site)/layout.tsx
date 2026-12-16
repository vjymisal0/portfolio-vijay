import Clarity from '@/components/clarity'

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Clarity />
    </>
  )
}
