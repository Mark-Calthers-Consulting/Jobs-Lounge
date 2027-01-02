import type {
  ApplicationStatus,
  AcademicAssessmentResult,
  AcademicQualification,
  BlogCategory,
  BlogStatus,
  Category,
  JobStatus,
  JobType,
  Level,
  UserGender,
  UserMaritalStatus,
  UserNyscStatus,
  UserRole,
  WorkMode,
} from '@/constants/enums'

export type JobFlagType = 'featured'
export type JobFlagUsage = { used: number; limit: number; timeZone: string }

export type Job = {
  activeFlags?: JobFlagType[]
  flags?: Array<{ type: JobFlagType; expiresAt?: string | null }>
  _id: string
  title: string
  description: string
  category: Category
  location: string
  locationOptions?: Array<{
    jobId: string
    location: string
  }>
  locationCount?: number
  workMode: WorkMode
  jobType: JobType
  level: Level
  minimumAcademicQualification?: AcademicQualification
  company: {
    name: string
    logo?: string
    website?: string
  }
  salary?: {
    min?: number
    max?: number
    currency: string
  }
  postedBy?: {
    id: string
    name: string
  }
  lastEditedBy?: {
    id: string
    name: string
    at: string
  }
  responsibilities: string[]
  benefits: string[]
  requirements: string[]
  skills: string[]
  experience: number
  applyLink?: string
  deadline?: string
  status: JobStatus
  views: number
  totalApplicants?: number
  archivedAt?: string
  applicationSummary?: {
    total: number
    byStatus?: Record<ApplicationStatus, number>
  }
  createdAt: string
  updatedAt: string
  __v?: number
}

export type RecommendedJob = Job & {
  recommendation: {
    kind: 'category-match' | 'recent-fallback'
    reason: string
  }
}

export type CandidateOnboardingStatus = 'not-started' | 'in-progress' | 'snoozed' | 'completed'

export type AcquisitionSource =
  | 'search'
  | 'linkedin'
  | 'other-social-media'
  | 'referral'
  | 'school-community'
  | 'event'
  | 'employer'
  | 'mark-calthers-network'
  | 'other'
  | 'prefer-not-to-say'

export type CandidateOnboarding = {
  questionnaire: {
    questionnaireStatus: CandidateOnboardingStatus
    currentStep: 1 | 2
    questionnaireVersion: number
    interests: {
      categories: Category[]
      openToAny: boolean
    }
    acquisition: {
      source?: AcquisitionSource
      detail?: string
      respondedAt?: string
    }
    startedAt: string | null
    snoozedAt: string | null
    completedAt: string | null
  }
  checklist: {
    collapsed: boolean
    complete: boolean
    completedCount: number
    totalCount: number
    items: Array<{
      id: 'personalize' | 'verify-email' | 'complete-profile'
      label: string
      complete: boolean
      percentage?: number
    }>
  }
}

export type OnboardingInterestsPayload = {
  categories: Category[]
  openToAny: boolean
}

export type OnboardingAcquisitionPayload = {
  source: AcquisitionSource
  detail?: string
}

export type User = {
  _id: string
  name?: string
  firstName?: string
  middleName?: string
  lastName?: string
  otherName?: string
  gender?: UserGender
  dob?: string
  maritalStatus?: UserMaritalStatus
  email: string
  emailVerified: boolean
  emailVerifiedAt?: string
  telephone: string
  whatsapp?: string
  residentialAddress?: string
  applicationCount?: number
  role: UserRole
  organizationManagementEnabled?: boolean
  lastLogin?: {
    at?: string
    ip?: string
    device?: string
  }
  profileCompleted: boolean
  profileCompletion?: ProfileCompletion
  highestEducation?: string
  yearCompletedNysc?: number
  nyscStatus?: UserNyscStatus
  postNyscExperience?: number
  cvLink?: string
  cvDocumentIds?: string[]
  coverLetterLink?: string
  notificationPreferences?: NotificationPreferences
  createdAt: string
  updatedAt: string
}

export type ProfileCompletionStep = {
  id: 'identity' | 'professional' | 'cv'
  label: string
  complete: boolean
  missingFields: string[]
}

export type ProfileCompletion = {
  complete: boolean
  completedSteps: number
  totalSteps: number
  percentage: number
  missingFields: string[]
  steps: ProfileCompletionStep[]
}

export type WeeklyApplicationLimit = {
  limit: number
  used: number
  remaining: number
  periodStart: string
  resetsAt: string
  timeZone: string
}

export type AuthUser = Pick<User, '_id' | 'name' | 'email' | 'emailVerified' | 'role' | 'organizationManagementEnabled'>

export type LoginPayload = {
  email: string
  password: string
}

export type RegisterPayload = LoginPayload & {
  firstName: string
  lastName: string
  telephone: string
}

export type PasswordResetRequestPayload = {
  email: string
  area?: 'company'
}

export type PasswordResetConfirmPayload = {
  token: string
  password: string
}

export type PasswordChangePayload = {
  currentPassword: string
  newPassword: string
}

export type StaffInvitationConfirmPayload = {
  token: string
  password: string
}

export type EmailVerificationConfirmPayload = {
  token: string
}

export type EmailVerificationResult = {
  emailVerified: true
  emailVerifiedAt: string
}

type EditableUserProfile = Pick<User,
  | 'firstName'
  | 'middleName'
  | 'lastName'
  | 'otherName'
  | 'gender'
  | 'dob'
  | 'maritalStatus'
  | 'telephone'
  | 'whatsapp'
  | 'residentialAddress'
  | 'highestEducation'
  | 'yearCompletedNysc'
  | 'nyscStatus'
  | 'postNyscExperience'
  | 'cvLink'
  | 'coverLetterLink'
>

export type UserUpdatePayload = {
  [Field in keyof EditableUserProfile]?: EditableUserProfile[Field] | null
}

export type JobPageProps = {
  params: Promise<{ jobId: string }>
}

export type BlogPageProps = {
  params: Promise<{ slug: string }>
}

export type ApplyPayload = {
  jobId: string
  cvLink?: string
  cvDocumentId?: string
  coverLetterLink?: string
  note?: string
}

export type NotificationPreferences = {
  generalUpdates?: boolean
  jobAlerts: boolean
  newsletter: boolean
}

export type ApplicationSubmission = {
  applicationId: string
  jobId: string
  submittedAt: string
}

export type JobApplication = {
  _id: string
  job: Pick<Job, '_id' | 'title' | 'company' | 'location' | 'workMode' | 'jobType' | 'status' | 'deadline'> | null
  applicant?: Pick<User, '_id' | 'name' | 'firstName' | 'middleName' | 'lastName' | 'email' | 'telephone' | 'cvLink' | 'coverLetterLink'> | null
  cvLink?: string
  cvDocumentId?: string
  coverLetterLink?: string
  note?: string
  createdAt: string
  updatedAt: string
}

export type PaginationMetadata = {
  page: number
  limit: number
  total: number
  totalPages: number
  hasPreviousPage: boolean
  hasNextPage: boolean
}

export type ApiSuccess<T> = {
  status: 'success'
  data: T
  message?: string
}

export type PaginatedResponse<T> = {
  status: 'success'
  count: number
  data: T[]
  pagination: PaginationMetadata
}

export type TeamAnnouncementType =
  | 'General'
  | 'Feature update'
  | 'Maintenance'
  | 'Action required'

export type TeamAnnouncementPriority = 'Normal' | 'Important'
export type TeamAnnouncementStatus = 'Draft' | 'Published' | 'Archived'

export type TeamAnnouncement = {
  kind?: 'announcement' | 'email-approval-request' | 'email-approval-decision' | 'organization-request'
  _id: string
  title: string
  message: string
  type: TeamAnnouncementType
  priority: TeamAnnouncementPriority
  status: TeamAnnouncementStatus
  action?: { label?: string; href?: string }
  publishedAt?: string | null
  expiresAt?: string | null
  createdAt: string
  updatedAt: string
  createdBy: { name: string }
  isRead?: boolean
}

export type TeamNotificationResponse = PaginatedResponse<TeamAnnouncement> & {
  unreadCount: number
  popup: TeamAnnouncement | null
}

export type TeamAnnouncementPayload = {
  title: string
  message: string
  type: TeamAnnouncementType
  priority: TeamAnnouncementPriority
  status: 'Draft' | 'Published'
  actionLabel: string
  actionHref: string
  expiresAt: string | null
}

export type TeamAnnouncementUpdatePayload = TeamAnnouncementPayload & {
  announcementId: string
}

export type PageOptions = {
  page?: number
  limit?: number
}

export type VacancySort = 'newest' | 'oldest'
export type VacancyDatePosted = '24h' | '7d' | '30d'

export type VacancyFilters = {
  page?: number
  limit?: number
  search?: string
  category?: Category[]
  workMode?: WorkMode[]
  jobType?: JobType[]
  level?: Level[]
  location?: string[]
  datePosted?: VacancyDatePosted
  experienceMin?: number
  experienceMax?: number
  salaryMin?: number
  salaryDisclosed?: boolean
  sort?: VacancySort
}

export type JobFilterOption = {
  value: string
  count: number
}

export type JobFilterOptions = {
  categories: JobFilterOption[]
  workModes: JobFilterOption[]
  jobTypes: JobFilterOption[]
  levels: JobFilterOption[]
  locations: JobFilterOption[]
}

export type AdminApplication = {
  applicationId: string
  applicantId: string
  name: string
  email: string
  telephone?: string
  jobId: string
  title: string
  jobStatus?: JobStatus
  jobArchivedAt?: string
  createdAt: string
  status: ApplicationStatus
  priority: boolean
  workflowVersion: number
  statusUpdatedAt?: string
  hiredOn?: string
  hireRecordedAt?: string
  highestEducation?: string
  nyscStatus?: UserNyscStatus
  yearCompletedNysc?: number
  postNyscExperience?: number
  profileCompleted?: boolean
  cvLink?: string
  cvDocumentId?: string
  coverLetterLink?: string
  note?: string
  academicAssessment?: AcademicAssessment
}

export type AcademicAssessment = {
  result: AcademicAssessmentResult
  reason?: 'missing-candidate-qualification' | 'unrecognized-candidate-qualification'
  candidateQualification?: string
  minimumQualification?: AcademicQualification
  levelDifference?: number
  mode: 'advisory' | 'enforced'
  source: 'submission' | 'backfill'
  comparisonVersion: number
  assessedAt: string
}

export type ApplicationWorkspaceSort =
  | 'newest'
  | 'oldest'
  | 'name'
  | 'experience-desc'
  | 'experience-asc'
  | 'priority'
  | 'updated'

export type ApplicationWorkspaceFilters = {
  cursor?: string
  limit?: number
  jobId?: string
  applicantId?: string
  status?: ApplicationStatus[]
  priority?: boolean
  education?: string
  academicAssessment?: Exclude<AcademicAssessmentResult, 'not-required'>
  nyscStatus?: UserNyscStatus
  experienceMin?: number
  experienceMax?: number
  profileCompleted?: boolean
  appliedFrom?: string
  appliedTo?: string
  hasCv?: boolean
  hasCoverLetter?: boolean
  sort?: ApplicationWorkspaceSort
}

export type ApplicationStageTotals = Record<ApplicationStatus, number>

export type CursorResponse<T> = {
  status: 'success'
  count: number
  data: T[]
  pageInfo: {
    nextCursor: string | null
    hasNextPage: boolean
  }
}

export type ApplicationListResponse = CursorResponse<AdminApplication> & {
  stageTotals: ApplicationStageTotals
}

export type ApplicationWorkload = {
  jobId: string
  title: string
  company?: string
  jobStatus?: JobStatus
  archivedAt?: string
  total: number
  latestApplicationAt?: string
  byStatus: ApplicationStageTotals
}

export type ApplicationOverview = {
  totals: ApplicationStageTotals
  vacancyWorkloads: ApplicationWorkload[]
  recentApplications: AdminApplication[]
}

export type AnalyticsPeriodSelection = {
  preset?: 'today' | 'last7' | 'last30' | 'last90' | 'this-reporting-week' | 'last-reporting-week' | 'custom'
  from?: string
  to?: string
  includeToday?: boolean
  comparison?: 'previous' | 'custom'
  compareFrom?: string
  compareTo?: string
}
export type AnalyticsComparison = { current: number; previous: number; change: number; percentageChange: number | null }
export type AnalyticsDaily = Array<{ date: string; count: number }>
export type HiringSnapshot = { hires: number; people: number; vacancies: number; applicationHireRate: number | null }
export type HiringAnalytics = { snapshot: HiringSnapshot; hires: AnalyticsComparison; people: AnalyticsComparison; vacancies: AnalyticsComparison }
export type ReviewAnalytics = AnalyticsComparison & {
  receivedThisPeriod: { count: number; percentage: number }
  receivedEarlier: { count: number; percentage: number }
  shortlisted: number
  rejected: number
  averageFirstReviewDays: number | null
  firstReviewSamples: number
  daily: AnalyticsDaily
  previousDaily: AnalyticsDaily
}
export type VacancyAnalyticsFilters = { search?: string; sort?: 'applications' | 'reviewed' | 'growth' | 'name' }
export type VacancyAnalyticsRow = {
  jobId: string; title: string; company: string | null; available: boolean; archived: boolean
  status: JobStatus | null; applications: number; previous: number
  comparison: AnalyticsComparison; currentStages: ApplicationStageTotals
  reviews: AnalyticsComparison
  dailyAverage?: AnalyticsComparison
}
export type VacancyAnalyticsResponse = { status: 'success'; data: VacancyAnalyticsRow[]; pagination: { page: number; limit: number; total: number; totalPages: number; hasPreviousPage: boolean; hasNextPage: boolean } }

export type ApplicationAnalyticsSummary = {
  applications: {
    today: number
    week: number
    month: number
    allTime: number
  }
  applicationPeriods?: Record<'today' | 'week' | 'month', { fromDate: string; throughDate: string }>
  recruitment: {
    reviews?: ReviewAnalytics
    hiring?: HiringAnalytics
    period: {
      fromDate: string
      throughDate: string
      previousFromDate: string
      previousThroughDate: string
      preset: NonNullable<AnalyticsPeriodSelection['preset']>
      dayCount: number
      incomplete: boolean
      comparison?: 'previous' | 'custom'
      previousDayCount?: number
      previousIncomplete?: boolean
      overlapping?: boolean
    }
    applications: {
      current: number
      previous: number
      distinctApplicants: number
      daily: Array<{ date: string; count: number }>
      currentStages: ApplicationStageTotals
      previousDaily: AnalyticsDaily
      comparison: AnalyticsComparison
      applicantComparison: AnalyticsComparison
      dailyAverage?: AnalyticsComparison
    }
    registrations: AnalyticsComparison & { daily: AnalyticsDaily; previousDaily: AnalyticsDaily; dailyAverage?: AnalyticsComparison }
    workload: {
      pendingOlderThanSevenDays: number
      openVacanciesWithoutApplications: number
    }
    candidates: {
      registered: number
      profilesComplete: number
      everApplied: number
    }
    topVacancies: Array<{
      jobId: string
      title: string
      company: string | null
      status: JobStatus | null
      archived: boolean
      available: boolean
      applications: number
    }>
  }
  confirmations: {
    queued: number
    sent: number
    retrying: number
    failed: number
    retentionDays: number
  }
  timeZone: string
  generatedAt: string
}

export type ApplicationJobDirectoryFilters = {
  page?: number
  limit?: number
  search?: string
  view?: 'all' | 'open' | 'draft' | 'closed' | 'archived'
  sort?: 'newest-application' | 'applications' | 'new' | 'name'
}

export type ApplicationJobDirectoryResponse = PaginatedResponse<ApplicationWorkload>

export type ApplicationJobSummary = {
  job: {
    _id: string
    title: string
    company?: string
    status: JobStatus
    archivedAt?: string
    minimumAcademicQualification?: AcademicQualification | null
  }
  total: number
  byStatus: ApplicationStageTotals
}

export type ApplicationDetail = {
  application: {
    applicationId: string
    applicantId: string
    jobId: string
    status: ApplicationStatus
    priority: boolean
    workflowVersion: number
    statusUpdatedAt?: string
    hiredOn?: string
    hireRecordedAt?: string
    cvLink?: string
    cvDocumentId?: string
    coverLetterLink?: string
    note?: string
    candidateSnapshot?: Partial<User>
    academicAssessment?: AcademicAssessment
    createdAt: string
    updatedAt: string
  }
  job: Partial<Job> | null
  candidate: (Omit<User, 'role' | 'lastLogin' | 'notificationPreferences'> & {
    profileCompletion: ProfileCompletion
  }) | null
  duplicateSignal: {
    possibleDuplicate: boolean
    matchFields: Array<'email' | 'telephone'>
  }
}

export type ApplicationActivity = {
  _id: string
  type: 'submitted' | 'status_changed' | 'priority_changed' | 'note_added' | 'hire_details_changed' | 'undo'
  previousHiredOn?: string
  newHiredOn?: string
  previousStatus?: ApplicationStatus
  newStatus?: ApplicationStatus
  previousPriority?: boolean
  newPriority?: boolean
  note?: string
  actor?: { _id: string; name?: string; role?: UserRole }
  createdAt: string
}

export type ApplicationFilterOptions = {
  candidates: Array<Pick<User, '_id' | 'name' | 'email' | 'telephone'>>
  jobs: Array<{
    _id: string
    title: string
    company?: string
    status: JobStatus
    archivedAt?: string
  }>
  educationLevels: string[]
}

export type ApplicationExportScope = 'filtered' | 'selected'
export type ApplicationExportStatus = 'pending' | 'approved' | 'rejected' | 'cancelled' | 'expired'

export type ApplicationExportRequest = {
  exportId: string
  scope: ApplicationExportScope
  filters: ApplicationWorkspaceFilters
  recordCount: number
  status: ApplicationExportStatus
  revision: number
  requester?: Pick<User, '_id' | 'name' | 'email' | 'role'>
  reviewer?: Pick<User, '_id' | 'name' | 'role'>
  rejectionReason?: string
  requestedAt: string
  reviewedAt?: string
  pendingExpiresAt: string
  downloadExpiresAt?: string
  downloadCount: number
  downloadsRemaining: number
  lastDownloadedAt?: string
}

export type ApplicationExportRequestFilters = {
  page?: number
  limit?: number
  status?: ApplicationExportStatus
}

export type ApplicationExportRequestResponse = PaginatedResponse<ApplicationExportRequest>

export type ApplicationExportHistoryType = 'comprehensive' | 'vacancy-summary' | 'recruitment-analytics'

export type ApplicationExportHistoryEntry = {
  id: string
  type: ApplicationExportHistoryType
  generatedAt: string
  staff: { id: string | null; name: string | null; role: string | null }
  approval: 'approved-request' | 'not-required' | 'super-admin-direct'
  scope: string | null
  recordCount: number | null
}

export type ApplicationExportHistoryFilters = {
  page?: number
  limit?: number
  type?: ApplicationExportHistoryType
}

export type ApplicationExportHistoryResponse = PaginatedResponse<ApplicationExportHistoryEntry> & {
  retentionDays: number | null
}

export type AdminJobView = 'all' | 'my' | 'open' | 'draft' | 'closed' | 'deadline-passed' | 'archived'
export type AdminJobSort = 'newest' | 'oldest' | 'deadline' | 'applicants'

export type AdminJobListFilters = {
  featured?: boolean
  page?: number
  limit?: number
  search?: string
  view?: AdminJobView
  sort?: AdminJobSort
  uploaderId?: string
}

export type AdminJobUploaderOption = {
  id: string
  name: string
  jobCount: number
}

export type AdminJobSummary = {
  all: number
  my: number
  open: number
  draft: number
  closed: number
  deadlinePassed: number
  archived: number
}

export type AdminJobsResponse = PaginatedResponse<Job> & {
  summary: AdminJobSummary
}

export type CandidateSummary = {
  _id: string
  name?: string
  email: string
  telephone: string
  highestEducation?: string
  postNyscExperience?: number
  profileCompleted: boolean
  profileCompletion: {
    complete: boolean
    percentage: number
    missingSectionCount: number
  }
  duplicateSignal: {
    possibleDuplicate: boolean
    matchFields: Array<'email' | 'telephone'>
  }
  applicationCount: number
  latestApplicationAt?: string
  lastActiveAt?: string | null
  lastLoginAt?: string | null
  createdAt: string
  updatedAt: string
}

export type CandidateListFilters = {
  view?: 'candidates' | 'registered'
  page?: number
  limit?: number
  search?: string
  profileCompleted?: boolean
  applicationStatus?: ApplicationStatus
  jobId?: string
  education?: string
  experienceMin?: number
  experienceMax?: number
  joinedFrom?: string
  joinedTo?: string
  sort?: 'newest' | 'oldest' | 'name' | 'name-desc' | 'applications' | 'applications-asc'
}

export type CandidateFilterOptions = {
  educationLevels: string[]
  jobs: Array<{
    _id: string
    title: string
    company?: string
  }>
}

export type AdminCandidateDetail = {
  candidate: Omit<User, 'role' | 'lastLogin' | 'notificationPreferences' | 'emailVerifiedAt'> & {
    emailVerifiedAt: string | null
    profileCompletion: ProfileCompletion
    lastActiveAt?: string | null
    lastLoginAt?: string | null
  }
  applicationSummary: {
    total: number
    byStatus: Record<ApplicationStatus, number>
    latestApplicationAt?: string
  }
  classification: 'candidate' | 'registered-user'
  duplicateSignal: {
    possibleDuplicate: boolean
    matchFields: Array<'email' | 'telephone'>
  }
}

export type CandidateApplication = {
  _id: string
  job: Pick<Job, '_id' | 'title' | 'company' | 'status'> | null
  status: ApplicationStatus
  hiredOn?: string
  hireRecordedAt?: string
  cvLink?: string
  cvDocumentId?: string
  coverLetterLink?: string
  note?: string
  createdAt: string
  updatedAt: string
}

export type CandidateDeletionResult = {
  candidateId: string
  deletedApplications: number
  deletedApplicationActivities: number
  deletedExportRequests: number
  cvCleanupPending?: number
}

export type DashboardStats = {
  hiring?: HiringSnapshot
  totalJobs: number
  activeJobs: number
  totalApplications?: number
  totalCandidates?: number
  totalTeamMembers?: number
  insights?: {
    timeZone: string
    period: {
      fromDate: string
      throughDate: string
      previousFromDate: string
      previousThroughDate: string
    }
    pendingOverSevenDays: number
    registeredCandidates: number
    applications: { current: number; previous: number; daily: Array<{ date: string; count: number }> }
    registrations: { current: number; previous: number; daily: Array<{ date: string; count: number }> }
  }
}

export type StaffMember = {
  _id: string
  name: string
  firstName?: string
  lastName?: string
  email: string
  telephone: string
  role: Extract<UserRole, 'admin' | 'recruiter' | 'super-admin' | 'organization-manager'>
  organizationManagementEnabled?: boolean
  organizationManagementRevision?: number
  setupStatus: 'active' | 'invited' | 'suspended'
  suspendedAt: string | null
  lastLoginAt: string | null
  lastActiveAt: string | null
  createdAt: string
  updatedAt: string
}

export type CreateStaffPayload = {
  firstName: string
  lastName: string
  email: string
  telephone: string
  role: Extract<UserRole, 'admin' | 'recruiter' | 'organization-manager'>
  setupMode: 'password' | 'invitation'
  password?: string
}

export type TeamEmailTemplate =
  | 'staff-activity-reminder'
  | 'staff-applications-waiting'
  | 'staff-stale-drafts'
  | 'staff-closing-vacancies'
  | 'staff-custom'

export type TeamEmailContextItem = {
  jobId: string
  title: string
  count?: number
  date?: string
}

export type TeamEmailRecipient = {
  id: string
  name: string
  email: string
  role: Extract<UserRole, 'admin' | 'recruiter' | 'super-admin'>
  accountState: 'active' | 'suspended'
  lastActiveAt: string | null
  eligible: boolean
  context: {
    label?: string
    itemCount?: number
    vacancyCount?: number
    items?: TeamEmailContextItem[]
  }
}

export type TeamEmailRecipientFilters = {
  template: TeamEmailTemplate
  threshold?: number
  search?: string
  page?: number
  limit?: number
  scope?: 'eligible' | 'all-team'
}

export type TeamEmailHistoryItem = {
  dispatchId: string
  template: TeamEmailTemplate
  requestedByName?: string
  queuedAt: string
  scheduledFor?: string | null
  latestDeliveryAt?: string
  recipientCount: number
  recipientPreview: string[]
  statusCounts: {
    pending: number
    retry: number
    sent: number
    dead: number
    cancelled?: number
  }
}

export type TeamEmailDispatchPayload = {
  requestId: string
  template: TeamEmailTemplate
  recipientIds: string[]
  manualRecipients?: string[]
  recipientScope?: 'eligible' | 'all-team'
  threshold?: number
  message: string
  subject?: string
  scheduledFor?: string
}

export type TeamEmailDispatchResult = {
  dispatchId: string
  recipientCount: number
  idempotent: boolean
  scheduledFor?: string | null
}

export type TeamEmailCancellationResult = {
  dispatchId: string
  cancelledRecipientCount: number
}

export type CandidateEmailRecipient = {
  applicationId: string
  candidateId: string
  name: string
  email: string
  status: string
  submittedAt: string
  vacancy: {
    id: string
    title: string
    status: string
  }
}

export type CandidateEmailRecipientFilters = {
  vacancyId?: string
  search?: string
  page?: number
  limit?: number
}

export type CandidateEmailRecipientsResponse = PaginatedResponse<CandidateEmailRecipient> & {
  vacancies: Array<{ id: string; title: string; status: string }>
}

export type CandidateEmailHistoryItem = Omit<TeamEmailHistoryItem, 'template'> & {
  template: 'candidate-custom'
}

export type CandidateEmailDispatchPayload = {
  requestId: string
  applicationIds: string[]
  subject: string
  message: string
}

export type PublicPlatformSettings = {
    companyRegistrationEnabled?: boolean
    supportEmail: string
    timeZone: string
    candidateRegistrationEnabled: boolean
    academicQualificationEnforcementEnabled: boolean
}

export type StaffSessionDurationHours = 8 | 24 | 72 | 168 | 720

export type StaffSessionDurationPolicy = {
  admin: StaffSessionDurationHours
  recruiter: StaffSessionDurationHours
  superAdmin: StaffSessionDurationHours
}

export type OrganizationSettings = PublicPlatformSettings & {
  companyJobsEnabled?: boolean
  publicCompanyRecruitmentEnabled?: boolean
  /** Read-only compatibility status. Vacancy ownership cannot be disabled. */
  readonly jobOwnershipEnforced?: true
  jobFlagLimits: { featured: number }
  recruiterCandidateEmailsEnabled: boolean
  staffSessionDurationHours: StaffSessionDurationPolicy
  revision: number
  updatedAt?: string
  updatedBy?: {
    _id: string
    name?: string
  }
}

export type OrganizationSettingsUpdate = Partial<Pick<
  OrganizationSettings,
  'supportEmail' | 'timeZone' | 'candidateRegistrationEnabled' | 'companyRegistrationEnabled' | 'companyJobsEnabled' | 'publicCompanyRecruitmentEnabled' | 'recruiterCandidateEmailsEnabled' | 'academicQualificationEnforcementEnabled' | 'staffSessionDurationHours' | 'jobFlagLimits'
>> & {
  revision: number
}

export type StaffFeatureSettings = {
  recruiterCandidateEmailsEnabled: boolean
  candidateEmail?: import('@/api/emailDispatches').CandidateEmailAccess
}

export type StaffProfilePayload = {
  firstName: string
  lastName: string
  telephone: string
}

export type SavedJobMutation = {
  jobId: string
  saved: boolean
}

export type BlogPost = {
  _id: string
  title: string
  slug: string
  excerpt: string
  category: BlogCategory
  content: string
  status: BlogStatus
  postedBy: { name: string }
  publishedAt?: string | null
  createdAt: string
  updatedAt: string
  coverImage?: {
    secureUrl: string
    alt: string
    width: number
    height: number
  }
  __v?: number
}

export type BlogPostSummary = Omit<BlogPost, 'content'>

export type CreateBlogPostPayload = Pick<
  BlogPost,
  'title' | 'slug' | 'excerpt' | 'category' | 'content'
> & {
  status?: BlogStatus
  coverImageFile?: File
  coverImageAlt?: string
}

export type AdminBlogStatusFilter = BlogStatus | 'all'
export type AdminBlogSort = 'newest' | 'oldest' | 'updated' | 'title'

export type AdminBlogFilters = {
  page?: number
  limit?: number
  search?: string
  status?: AdminBlogStatusFilter
  category?: BlogCategory | 'all'
  sort?: AdminBlogSort
}

export type AdminBlogResponse = PaginatedResponse<BlogPost> & {
  summary: {
    all: number
    draft: number
    published: number
  }
}

export type UpdateBlogPostPayload = Partial<CreateBlogPostPayload> & {
  postId: string
  version: number
  removeCoverImage?: boolean
}

export type DeleteBlogPostPayload = {
  postId: string
  confirmationTitle: string
  version: number
}
