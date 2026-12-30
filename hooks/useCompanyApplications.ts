'use client'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { addCompanyApplicationNote, updateCompanyApplication, updateCompanyApplications, type CompanyWorkflowChange } from '@/api/companyApplications'
import { useUser } from './useUsers'
import { ApiError } from '@/api/errors'

export const companyReviewKey = (userId: string | undefined, organizationId: string, oversight = false) => ['company-applications', userId, organizationId, oversight ? 'oversight' : 'owner'] as const
export const companyReviewRetry = (failures: number, error: Error) =>
  !(error instanceof ApiError && [401, 403, 404].includes(error.statusCode)) && failures < 1

export function useCompanyReviewMutations(organizationId: string) {
  const user = useUser().data
  const cache = useQueryClient()
  const refresh = () => cache.invalidateQueries({ queryKey: companyReviewKey(user?._id, organizationId) })
  const failed = (error: Error) => {
    if (error instanceof ApiError && [401, 403, 404, 409].includes(error.statusCode)) void refresh()
  }
  const update = useMutation({ mutationFn: ({ applicationId, ...body }: CompanyWorkflowChange & { applicationId: string; expectedVersion: number }) =>
    updateCompanyApplication(organizationId, applicationId, body), retry: false, onSuccess: refresh, onError: failed })
  const note = useMutation({ mutationFn: ({ applicationId, note }: { applicationId: string; note: string }) =>
    addCompanyApplicationNote(organizationId, applicationId, note), retry: false, onSuccess: refresh, onError: failed })
  const bulk = useMutation({ mutationFn: (body: CompanyWorkflowChange & { applications: { applicationId: string; workflowVersion: number }[] }) =>
    updateCompanyApplications(organizationId, body), retry: false, onSuccess: refresh, onError: failed })
  return { update, note, bulk, refresh }
}
