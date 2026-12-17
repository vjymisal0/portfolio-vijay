import stats from '@/lib/generated/stats.json'

export const firstPublishedDate = Object.values(stats.packages).map(p => p.firstPublished).sort()[0]
