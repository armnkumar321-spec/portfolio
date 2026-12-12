// Where everything sits in the driving world. Units are metres-ish; +x is east (screen right), -z is north (into the screen).
import { projects, mergedPRs, links, skills, achievements, timeline, GITHUB_USER, type Project } from '../../data/content.ts'

export const VIEW = { yaw: 0.42, pitch: 0.74, distance: 19, fov: 40 }
export const BOUNDS = { minX: -88, maxX: 68, minZ: -84, maxZ: 30 }
export const GROUND = { cx: -10, cz: -27, size: 190 } // painted ground square
export const SPAWN = { x: 0, z: 9.5, yaw: Math.PI / 2 }

export const COLORS = {
  ground: '#efb48a',
  groundDark: '#e3a074',
  groundLight: '#f6c9a2',
  road: '#d98f63',
  roadLine: '#fde7d3',
  fog: '#f2c19c',
  ink: '#2a1d3a',
  cream: '#fff6ec',
  violet: '#7c4dff',
  cyan: '#1fc8e0',
}

export interface Road { a: [number, number]; b: [number, number]; w: number }
export const ROADS: Road[] = [
  { a: [0, 18], b: [0, -58], w: 5 },
  { a: [0, -25], b: [-82, -25], w: 5 },
  { a: [0, -25], b: [62, -25], w: 5 },
  { a: [-40, -58], b: [44, -58], w: 5 },
]

export type ZoneId = 'intro' | 'about' | 'contact' | 'projects' | 'skills' | 'playground' | 'opensource' | 'achievements'
export interface Zone { id: ZoneId; name: string; blurb: string; x: number; z: number; r: number; color: string; spawn: [number, number, number] }
export const ZONES: Zone[] = [
  { id: 'intro', name: 'Start', blurb: 'Knock over the title', x: 0, z: 4, r: 13, color: '#7c4dff', spawn: [0, 9.5, Math.PI / 2] },
  { id: 'about', name: 'About', blurb: 'Who I am · experience', x: -25.5, z: -4, r: 11, color: '#f97316', spawn: [-25.5, 1, Math.PI / 2] },
  { id: 'contact', name: 'Contact', blurb: 'GitHub · LinkedIn · CP profiles', x: 26, z: 7, r: 13, color: '#10b981', spawn: [26, 14, Math.PI / 2] },
  { id: 'projects', name: 'Projects', blurb: `${projects.length} builds with code & demos`, x: -42, z: -31, r: 34, color: '#8b5cf6', spawn: [-8, -25, Math.PI] },
  { id: 'skills', name: 'Skills', blurb: 'A wall of my toolkit — crash it', x: 22, z: -32, r: 12, color: '#06b6d4', spawn: [22, -27.5, Math.PI / 2] },
  { id: 'playground', name: 'Playground', blurb: 'Bowling and a jump ramp', x: 44, z: -26, r: 19, color: '#ec4899', spawn: [48, -27, Math.PI / 2] },
  { id: 'opensource', name: 'Open Source', blurb: `${mergedPRs.length} merged upstream PRs`, x: -21, z: -64, r: 18, color: '#22c55e', spawn: [-6, -58, Math.PI] },
  { id: 'achievements', name: 'Achievements', blurb: 'JEE · NDA · competitive programming', x: 24, z: -64, r: 19, color: '#eab308', spawn: [11, -58, 0] },
]

/** Things you can drive onto and press Enter on. */
export type PadAction =
  | { kind: 'project'; project: Project; index: number }
  | { kind: 'link'; url: string }
  | { kind: 'classic' }
  | { kind: 'resetPins' }
export interface Pad { id: string; x: number; z: number; w: number; d: number; label: string; sub: string; color: string; icon: IconName; action: PadAction; verb: string }
export type IconName = 'github' | 'linkedin' | 'code' | 'bars' | 'mail' | 'file' | 'open' | 'merge' | 'reset' | 'window'

export const PROJECT_ROW = { z: -36, padZ: -30.8, x0: -12, step: -8.5, boardW: 6.6, boardH: 4.1 }
export const PR_ROW = { z: -69, padZ: -63.6, x0: -33, step: 8, boardW: 6, boardH: 3.8 }

const catColor: Record<string, string> = { 'AI/ML': '#8b5cf6', 'Full Stack': '#0ea5e9', 'Web Development': '#f97316', 'Open Source': '#22c55e' }
export const projectColor = (p: Project) => catColor[p.cat[0]] ?? '#8b5cf6'

export function buildPads(opts: { hasResume: boolean }): Pad[] {
  const pads: Pad[] = []
  projects.forEach((p, i) => pads.push({
    id: `project-${i}`, x: PROJECT_ROW.x0 + i * PROJECT_ROW.step, z: PROJECT_ROW.padZ, w: 5.2, d: 2.6,
    label: p.name, sub: 'Open project', color: projectColor(p), icon: 'open', verb: 'Open', action: { kind: 'project', project: p, index: i },
  }))
  mergedPRs.forEach((pr, i) => pads.push({
    id: `pr-${i}`, x: PR_ROW.x0 + i * PR_ROW.step, z: PR_ROW.padZ, w: 5, d: 2.6,
    label: pr.repo.split('/')[1], sub: `${pr.repo.split('/')[0]} · pull request`, color: '#22c55e', icon: 'merge', verb: 'View PR on', action: { kind: 'link', url: pr.url },
  }))
  const contact: [string, string, IconName, string, string][] = [
    ['GitHub', `@${GITHUB_USER}`, 'github', links.github, '#24292f'],
    ['LinkedIn', 'Aman Kumar', 'linkedin', links.linkedin, '#0a66c2'],
    ['LeetCode', '170+ solved', 'code', links.leetcode, '#f89f1b'],
    ['Codeforces', '160+ solved', 'bars', links.codeforces, '#1f8acb'],
  ]
  if (links.email) contact.push(['Email', links.email, 'mail', `mailto:${links.email}`, '#ef4444'])
  if (opts.hasResume) contact.push(['Resume', 'PDF', 'file', links.resume, '#7c4dff'])
  contact.forEach(([label, sub, icon, url, color], i) => pads.push({
    id: `contact-${label.toLowerCase()}`, x: 14 + i * 6, z: 8, w: 5, d: 2.6, label, sub, color, icon, verb: 'Open', action: { kind: 'link', url },
  }))
  pads.push({ id: 'classic', x: -10, z: 17, w: 5.4, d: 2.6, label: 'Classic site', sub: 'Normal scrolling portfolio', color: '#2a1d3a', icon: 'window', verb: 'Go to', action: { kind: 'classic' } })
  pads.push({ id: 'reset-pins', x: 55.5, z: -41, w: 4.2, d: 2.4, label: 'Reset pins', sub: 'Bowling', color: '#ec4899', icon: 'reset', verb: '', action: { kind: 'resetPins' } })
  return pads
}

export const LETTERS = { text: 'AMAN KUMAR', z: 0, size: 2.25, depth: 0.7, gap: 0.22, space: 1.1 }
export const SUBTITLE = { x: 0, z: 2.7, w: 17, d: 1.5, text: 'SOFTWARE ENGINEER  ·  AI / ML  ·  OPEN SOURCE' }

export const SKILL_COLORS: Record<string, string> = {
  Programming: '#f97316', Frontend: '#06b6d4', Backend: '#10b981', Database: '#ec4899', 'AI / ML': '#8b5cf6', 'Developer Tools': '#eab308',
}
export const SKILL_WALL = { x: 22, z: -37.5, size: 1.1 }
export const skillList = Object.entries(skills).flatMap(([cat, list]) => list.map((name) => ({ name, cat, color: SKILL_COLORS[cat] ?? '#64748b' })))

export const BOWLING = { x: 48, laneZ0: -29, laneZ1: -51, pinZ: -45.5, gap: 0.78, ballZ: -34 }
export const RAMP = { x: 36, z: -9.5, w: 4.4, len: 7, angle: 14 }
export const ACHIEVEMENT_ROW = { z: -67.5, x0: 9, step: 6 }
export { achievements, timeline, mergedPRs, projects, links }

export const ABOUT_BOARDS = { about: { x: -21, z: -7 }, experience: { x: -30.5, z: -7 }, w: 7, h: 4.3 }

export interface Sign { x: number; z: number; rows: { text: string; dir: 'left' | 'right' | 'up' }[] }
export const SIGNS: Sign[] = [
  { x: 5, z: -19.5, rows: [{ text: 'Projects', dir: 'left' }, { text: 'Skills · Playground', dir: 'right' }, { text: 'Open source · Achievements', dir: 'up' }] },
  { x: -5, z: -52, rows: [{ text: 'Open source', dir: 'left' }, { text: 'Achievements', dir: 'right' }] },
]

/** Zone title painted on the ground. */
export interface Decal { x: number; z: number; w: number; d: number; title: string; sub?: string; color: string }
export const DECALS: Decal[] = [
  { x: -16, z: -19.4, w: 15, d: 3.2, title: 'PROJECTS', sub: 'Drive onto a pad · press Enter', color: '#8b5cf6' },
  { x: 21, z: -19.4, w: 12, d: 3.2, title: 'SKILLS', sub: 'Go on, crash the wall', color: '#06b6d4' },
  { x: 48, z: -19.4, w: 13, d: 3.2, title: 'PLAYGROUND', sub: 'Bowling · ramp jump', color: '#ec4899' },
  { x: -21, z: -52.6, w: 17, d: 3.2, title: 'OPEN SOURCE', sub: `${mergedPRs.length} pull requests merged upstream`, color: '#22c55e' },
  { x: 24, z: -52.6, w: 17, d: 3.2, title: 'ACHIEVEMENTS', sub: 'Exams, CP and contributions', color: '#eab308' },
  { x: 26, z: 3.2, w: 14, d: 3.0, title: 'CONTACT', sub: "Let's build something", color: '#10b981' },
  { x: -25.75, z: -1.2, w: 13, d: 2.4, title: 'ABOUT ME', color: '#f97316' },
]

/** Axis-aligned rectangles (cx, cz, half-w, half-d) kept free of trees and rocks. */
export const KEEP_CLEAR: [number, number, number, number][] = [
  [0, 5, 13, 14], [-25.5, -4, 10, 6], [28, 8, 18, 6], [-44, -31, 38, 7], [22, -34, 8, 6], [48, -40, 9, 13], [36, -14, 6, 12],
  [-21, -66, 18, 6], [24, -66, 19, 6], [-10, 17, 5, 3], [5, -19.5, 2, 2], [-5, -52, 2, 2], [36, -31, 6, 6],
]
