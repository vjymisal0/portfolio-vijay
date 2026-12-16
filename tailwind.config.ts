import type { Config } from 'tailwindcss'

export default {
  content: ['./app/**/*.{ts,tsx}', '!./app/old/**', './components/**/*.{ts,tsx}'],
} satisfies Config
