import type { ReactNode } from 'react'
import type { Json, Values, Lang } from './model'

export type ReadDataset = (name: string, options?: { partition?: string; since?: number; limit?: number; signal?: AbortSignal }) => Promise<[number, Json][]>

/** Props are resolved from the manifest, project, and live instance, in that order. */
export interface ElementProps {
  id: string
  instanceId?: number
  properties: Values
  language: Lang
  emit: (name: string, changes?: Values) => void
  asset: (filename: string) => string
  openDetails?: () => void
  readDataset?: ReadDataset
  children?: ReactNode
}
