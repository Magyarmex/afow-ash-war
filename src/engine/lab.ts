import { LAB_OPTION_BY_ID, LAB_SLOTS } from '../data/lab'
import type { LabProject } from './types'

export const LAB_STORAGE_KEY = 'afow:lab'

export interface LabStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

interface LabStore {
  version: 1
  projects: LabProject[]
}

function isLabProject(value: unknown): value is LabProject {
  if (!value || typeof value !== 'object') return false
  const project = value as Partial<LabProject>
  if (typeof project.id !== 'string' || !project.id.trim()) return false
  if (typeof project.name !== 'string' || !project.name.trim()) return false
  if (typeof project.note !== 'string') return false
  if (!project.slots || typeof project.slots !== 'object') return false
  return LAB_SLOTS.every((slot) => {
    const optionId = project.slots?.[slot.id]
    return typeof optionId === 'string' && Boolean(LAB_OPTION_BY_ID[optionId])
  })
}

export function loadLabProjects(storage: LabStorage): LabProject[] {
  const raw = storage.getItem(LAB_STORAGE_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as Partial<LabStore>
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.projects)) return []
    return parsed.projects.filter(isLabProject)
  } catch {
    return []
  }
}

function writeLabProjects(storage: LabStorage, projects: LabProject[]): void {
  const store: LabStore = { version: 1, projects }
  storage.setItem(LAB_STORAGE_KEY, JSON.stringify(store))
}

export function saveLabProject(storage: LabStorage, project: LabProject): LabProject[] {
  if (!isLabProject(project)) {
    throw new Error('The laboratory project is incomplete.')
  }
  const projects = loadLabProjects(storage)
  const index = projects.findIndex((candidate) => candidate.id === project.id)
  const next = [...projects]
  if (index >= 0) {
    next[index] = project
  } else {
    next.push(project)
  }
  writeLabProjects(storage, next)
  return next
}

export function deleteLabProject(storage: LabStorage, projectId: string): LabProject[] {
  const next = loadLabProjects(storage).filter((project) => project.id !== projectId)
  writeLabProjects(storage, next)
  return next
}

export function duplicateLabProject(project: LabProject, id: string): LabProject {
  return {
    ...project,
    id,
    name: `${project.name} Copy`,
    preset: false,
    slots: { ...project.slots },
  }
}

export function copyLabProject(project: LabProject): string {
  return JSON.stringify(project, null, 2)
}
