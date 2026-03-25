export interface Contact {
  id: string
  name: string
  spouseChild: string
  phone: string
  address: string
  lastContact: string
  outreachBy: string
  birthdate: string
  lastUpdateEntered: string
  nextCallVisit: string
  notes: string
  starred: boolean
  tags: string[]
  createdAt: string
  updatedAt: string
}

export type SortKey =
  | 'name'
  | 'outreachBy'
  | 'nextCallVisit'
  | 'lastUpdateEntered'
  | 'lastContact'

export const EXPORT_HEADERS = [
  'Name',
  'spouse/child',
  'Phone',
  'address',
  'Last contact',
  'Outreach by',
  'birthdate',
  'Last update entered',
  'Next call/visit',
  'Notes',
  'Starred',
  'Tags',
] as const
