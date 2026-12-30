export type CompanyDetails = {
  legalName: string
  cacNumber: string
  industry: string
  address: string
  description: string
  contactName: string
  contactPhone: string
  contactEmail: string
  website?: string
  authorizedRepresentative: boolean
}
export type OrganizationHistory = {
  _id: string
  action: 'submitted' | 'approved' | 'rejected' | 'withdrawn' | 'suspended' | 'reactivated' | 'note'
  actor?: { _id: string; name?: string; role?: string }
  reason?: string
  note?: string
  createdAt: string
}
export type CompanyRequest = {
  _id: string
  details: CompanyDetails
  status: 'pending' | 'approved' | 'rejected' | 'withdrawn'
  revision: number
  createdAt: string
  decidedAt?: string
  decisionReason?: string
  previousAttempt?: string
  organization?: string
  requester?: { _id: string; name: string; email?: string }
  reviewer?: { _id: string; name: string }
  history?: OrganizationHistory[]
}
export type CompanyOrganization = {
  recruitmentCapabilities?: string[]
  _id: string
  details: CompanyDetails
  kind: 'external' | 'internal'
  status: 'active' | 'suspended'
  access: 'free-pilot' | 'internal'
  statusReason?: string
  statusChangedAt?: string
  revision: number
  createdAt: string
  owner?: { _id: string; name: string; email: string }
  history?: OrganizationHistory[]
}
export type CompanyBootstrap = {
  jobsEnabled?: boolean
  publishingEnabled?: boolean
  registrationEnabled: boolean
  emailVerified: boolean
  contactEmail: string
  organizations: CompanyOrganization[]
  pendingRequest: CompanyRequest | null
}
export type OrganizationPage<T> = { items: T[]; total: number; page: number; limit: number }
export type OrganizationFilters = {
  page?: number
  limit?: number
  search?: string
  status?: string
}
export type OrganizationMutation = {
  mutationId: string
  revision: number
  reason?: string
  note?: string
}
export type OrganizationMutationResult = {
  requestId?: string
  organizationId?: string
  revision: number
  replayed: boolean
}
