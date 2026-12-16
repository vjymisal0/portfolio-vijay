import Portfolio from '@/components/portfolio'
import DeveloperAnalytics from '@/components/developer-analytics'
import OpenSource from '@/components/open-source'
import { getActivity } from '@/lib/activity'
import { contributions, notableRepos, ownerIds } from '@/lib/data'

export default async function Home() {
  const activity = await getActivity()
  const ownerId = (repo: string) => ownerIds[repo.split('/')[0]]
  const pullRequests = contributions.map(({ repo, title, url, number, date, additions, deletions }) =>
    ({ repo, title, url, number, date, additions, deletions, ownerId: ownerId(repo) }))
  const repositories = new Set(pullRequests.map(pr => pr.repo))
  const highlights = notableRepos
    .filter(item => repositories.has(item.repo))
    .slice(0, 10)
    .map(item => ({ ...item, ownerId: ownerId(item.repo) }))

  return (
    <Portfolio>
      <OpenSource pullRequests={pullRequests} highlights={highlights} repoCount={repositories.size} />
      <DeveloperAnalytics {...activity} />
    </Portfolio>
  )
}
