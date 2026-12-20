export const GITHUB_USER = 'armnkumar321-spec'
export const links = {
  github: 'https://github.com/armnkumar321-spec',
  linkedin: 'https://www.linkedin.com/in/aman-kumar-843b2137b',
  leetcode: 'https://leetcode.com/u/AMANKUMAR0701',
  codeforces: 'https://codeforces.com/profile/amankumar0701',
  email: '', // TODO: add your professional email
}

export const skills: Record<string, string[]> = {
  Programming: ['C++', 'C', 'JavaScript', 'Python', 'Java'],
  Frontend: ['HTML', 'CSS', 'React', 'Vite'],
  Backend: ['Node.js', 'Express.js'],
  Database: ['MongoDB', 'MySQL', 'PostgreSQL'],
  'AI / ML': ['Pandas', 'Embeddings', 'RAG', 'Vector Databases', 'LangChain'],
  'Developer Tools': ['Git', 'GitHub', 'Docker', 'VS Code'],
}

export type Category = 'AI/ML' | 'Full Stack' | 'Web Development' | 'Open Source'
export interface Project { name: string; desc: string; tags: string[]; cat: Category[]; preview?: number; repo?: string; live?: string }
const gh = (r: string) => `https://github.com/${GITHUB_USER}/${r}`

export const projects: Project[] = [
  { name: 'PayProof', preview:0, desc: 'Checks UPI payment screenshots for signs of editing. Gemini reads the receipt, nine rules flag suspicious details, and the shop can compare the result with its bank SMS.', tags: ['Next.js','PostgreSQL','Gemini'], cat: ['AI/ML','Full Stack'], repo: gh('payproof'), live: 'https://payproof-topaz.vercel.app' },
  { name: 'Doc-Chat', preview:1, desc: 'Ask questions about a PDF, Word document or text file and trace answers to the source page. Study mode adds quizzes and side-by-side comparisons.', tags: ['React','Express','Qdrant','Gemini'], cat: ['AI/ML','Full Stack'], repo: gh('doc-chat'), live: 'https://doc-chat-mocha.vercel.app' },
  { name: 'HR Policy Assistant', desc: 'Search HR policies in plain language. Each answer opens the relevant PDF page beside it so employees can check the wording.', tags: ['Python','LangChain','ChromaDB','Streamlit'], cat: ['AI/ML'], repo: gh('hr-policy-assistant') },
  { name: 'LifeFlow', preview:2, desc: 'A blood bank dashboard for registering donors, requesting blood and managing records across user and admin accounts.', tags: ['React','Node.js','MongoDB','JWT'], cat: ['Full Stack'], repo: gh('Bloodbank'), live: 'https://bloodbank-mauve.vercel.app' },
  { name: 'PawPedia', preview:4, desc: 'Find a dog breed and explore its characteristics on a dedicated breed page.', tags: ['React','Vite','React Router'], cat: ['Web Development'], repo: gh('pawpedia'), live: 'https://pawpedia-five.vercel.app' },
  { name: 'TaskFlow', desc: 'Create, edit and prioritize tasks in a single workspace. Filter by priority to decide what needs attention first.', tags: ['JavaScript','CSS'], cat: ['Web Development'], repo: gh('task-management-system'), live: 'https://task-management-system-iota-ashen.vercel.app' },
  { name: 'Scanned document search', desc: 'Turns scanned pages into searchable text, preserves page numbers and combines keyword and semantic search.', tags: ['OCR','SBERT','ChromaDB'], cat: ['AI/ML'], repo: gh('rag-image-to-text-pipeline') },
  { name: 'Qwitter', preview:6, desc: 'An experiment in short answers. Ask a question and Gemini responds with a single word.', tags: ['Gemini','HTML'], cat: ['Web Development','AI/ML'], live: 'https://python-qwitter.vercel.app' },
  { name: 'Audio storefront', desc: 'A headphone store with a shopping cart, account sign-in and Stripe checkout.', tags: ['React','Redux Toolkit','Express','MongoDB'], cat: ['Full Stack'], repo: gh('shopproducts'), live:'https://shopproducts.vercel.app' },
  { name: 'StayNest', desc: 'A fork of a MERN accommodation booking project.', tags: ['MongoDB','Express','React','Node.js'], cat: ['Full Stack'], repo: gh('staynest') },
  { name: 'Infinity Flight', desc: 'The flight simulator on this site. Fly through procedural mountain ranges and discover a project at each checkpoint.', tags: ['Three.js','TypeScript','WebGL'], cat: ['Web Development'], repo: gh('portfolio'), live:'/explore' },
]

export const mergedPRs = [
  { title: 'feat: add copy button next to entity IDs in transaction tables', repo: 'hiero-ledger/hiero-mirror-node-explorer', url: 'https://github.com/hiero-ledger/hiero-mirror-node-explorer/pull/2864' },
  { title: 'plugin-system: remove unused QueryEditorProps<Spec> type', repo: 'perses/shared', url: 'https://github.com/perses/shared/pull/443' },
  { title: 'chore(dynatrace): migrate to Jest 30', repo: 'backstage/community-plugins', url: 'https://github.com/backstage/community-plugins/pull/11987' },
  { title: 'docs: fix spelling mistakes in Duration, FreezeType, Wallet and Client comments', repo: 'hiero-ledger/hiero-sdk-js', url: 'https://github.com/hiero-ledger/hiero-sdk-js/pull/4567' },
]

export const timeline = [
  { title: 'B.Tech CSE (AI & ML)', org: 'MIRAI School of Technology, Ghaziabad (AKTU)', time: '2025 — 2029', text: 'Studying computer science with a focus on AI and machine learning.' },
  { title: 'Class Representative', org: 'College', time: 'Leadership', text: 'Voice of the class — coordinating between students and faculty.' },
  { title: 'Cultural Committee', org: 'College', time: 'Leadership', text: 'Leading and coordinating cultural events with a team.' },
  { title: 'Open Source Contributor', org: 'Hiero · Backstage · Perses', time: 'Ongoing', text: 'Merged pull requests into upstream open-source projects.' },
]

export const achievements = [
  { big: '94.6', label: 'JEE Main percentile' },
  { big: 'JEE Adv', label: 'Qualified' },
  { big: 'NDA', label: 'Cleared written, SSB journey' },
  { big: '170+', label: 'LeetCode problems' },
  { big: '160+', label: 'Codeforces problems' },
  { big: '4', label: 'Merged upstream PRs' },
]
