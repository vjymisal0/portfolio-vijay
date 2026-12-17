import type { Metadata } from 'next'
import Experience from '@/app/old/_components/experience'

const description =
  'Vijay Misal’s work at Loopr AI: training YOLO defect-detection models, extending the inference pipeline, and shipping full-stack features for an industrial visual-inspection platform. Plus education.'

export const metadata: Metadata = {
  title: 'Experience',
  description,
  alternates: { canonical: '/old/experience' },
  openGraph: { title: 'Experience | Vijay Misal', description, url: '/old/experience' },
}

export default function ExperiencePage() {
  return <Experience />
}
