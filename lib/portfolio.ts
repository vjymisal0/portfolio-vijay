export const xProfile = 'https://x.com/me_vijay07'
export const email = 'misalvijay153@gmail.com'
export const github = 'https://github.com/vjymisal0'
export const linkedin = 'https://www.linkedin.com/in/vijaymisal/'

export const chatgptPost = {
  title: 'I tried ChatGPT the day after it launched',
  url: '/writing/the-day-after-chatgpt',
  date: '2026-12-17',
  dateLabel: '17 Dec 2026',
}

export const roles = [
  {
    title: 'AI Engineer',
    period: 'Jul 2026 – Present',
    summary: 'I trained a defect detector for six types of manufacturing faults and updated the inspection pipeline to compare two images at once.',
    detail: 'I also added a filter for blurry frames and built tools for reviewing inspection results.',
  },
  {
    title: 'Software Engineering Intern',
    period: 'Jul 2025 – Jun 2026',
    summary: 'I built tools for configuring image annotations and switching workspaces in LooprIQ Inspect.',
    detail: 'I automated end-to-end tests and added tracking to show when inspectors overrode a prediction.',
  },
]

export const projects = [
  { name: 'blur-score', description: 'Catch blurry photos before upload.', url: github + '/blur-score', icon: 'focus' },
  { name: 'Sentiment Chat', description: 'See how the mood shifts in a live chat.', url: 'https://chatapp-ai-tan.vercel.app', icon: 'chat' },
  { name: 'exif-purge', description: 'Strip location and camera data from photos.', url: github + '/exif-purge', icon: 'photo' },
  { name: 'prompt-token-meter', description: 'Estimate token usage and cost for AI prompts.', url: github + '/prompt-token-meter', icon: 'meter' },
  { name: 'mcp-tool-schema-lint', description: 'Check MCP tool definitions across AI providers.', url: github + '/mcp-tool-schema-lint', icon: 'schema' },
  { name: 'ifsc-code-validator', description: 'Validate IFSC codes and look up Indian banks.', url: github + '/ifsc-code-validator', icon: 'bank' },
] as const

export const contributions = [
  { name: 'Vite', description: 'Kept WebSockets disabled when merging server settings.', url: 'https://github.com/vitejs/vite/pull/23511' },
  { name: 'Axios', description: 'Preserved response size errors across runtimes.', url: 'https://github.com/axios/axios/pull/11179' },
  { name: 'Apache Superset', description: 'Corrected totals in stacked bar charts.', url: 'https://github.com/apache/superset/pull/42881' },
]
