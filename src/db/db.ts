import Dexie, { type Table } from 'dexie'
import { addGameFields } from '../domain/backup'
import type { Fix, Route } from '../domain/gps'
import type { Activity, Challenge, PlanDay } from '../domain/types'
import type { Recording } from '../state/recorder'

export interface KV { key: string; value: unknown }

export class LazyDB extends Dexie {
  challenges!: Table<Challenge, string>
  planDays!: Table<PlanDay, [string, string]>
  activities!: Table<Activity, string>
  kv!: Table<KV, string>
  routes!: Table<Route, string>
  /** Grabación en curso (una como mucho) y sus puntos. No van en las copias. */
  recording!: Table<Recording, string>
  points!: Table<Fix & { seq?: number }, number>

  constructor(name = 'lazyiron') {
    super(name)
    // Nunca edites una versión ya publicada: añade otra con su upgrade y su test.
    this.version(1).stores({
      challenges: 'id, status',
      planDays: '[challengeId+date], challengeId',
      activities: 'id, challengeId, date',
      kv: 'key',
    })
    this.version(2).stores({}).upgrade((tx) => tx.table('challenges').toCollection().modify((c, ref) => { ref.value = addGameFields(c) }))
    this.version(3).stores({ routes: 'activityId', recording: 'id', points: '++seq' })
  }
}
