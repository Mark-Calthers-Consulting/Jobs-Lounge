import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Job } from '@/types/types'
import { FeatureJobButton, FeaturingStatus } from './JobFeaturing'
import JobFlagBadges from './JobFlagBadges'
import { hasActiveJobFlag } from '@/utils/jobFlags'
import FeaturedLimitSettings from './FeaturedLimitSettings'

const state = vi.hoisted(() => ({ mutate: vi.fn(), saveLimit: vi.fn() }))
vi.mock('@/hooks/useJobFlags', () => ({
    useJobFlagUsage: () => ({ data: { used: 3, limit: 3, timeZone: 'Africa/Lagos' }, isLoading: false, isError: false }),
    useUpdateJobFlag: () => ({ mutateAsync: state.mutate, isPending: false }),
}))
vi.mock('@/hooks/useSettings', () => ({
    useOrganizationSettings: () => ({ data: { revision: 4, jobFlagLimits: { featured: 3 } } }),
    useUpdateOrganizationSettings: () => ({ mutateAsync: state.saveLimit, isPending: false }),
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }))
const job = { _id: 'job-1', title: 'Regional sales executive', location: 'Lagos', status: 'Open' } as Job

describe('job flags and featuring controls', () => {
    beforeEach(() => { state.mutate.mockReset(); state.saveLimit.mockReset() })

    it('renders active badges only, including safe legacy defaults', () => {
        expect(hasActiveJobFlag(job, 'featured')).toBe(false)
        expect(hasActiveJobFlag({ ...job, activeFlags: ['featured'], status: 'Closed' }, 'featured')).toBe(false)
        expect(hasActiveJobFlag({ ...job, flags: [{ type: 'featured', expiresAt: '2000-01-01' }], activeFlags: ['featured'] }, 'featured')).toBe(false)
        render(<JobFlagBadges job={{ ...job, activeFlags: ['featured'] }} />)
        expect(screen.getByText('Featured')).toHaveClass('bg-[#003B6D]', 'text-white')
    })

    it('keeps final-slot actions available for another location in a featured group and saves expiry', async () => {
        render(<FeatureJobButton job={job} />)
        fireEvent.click(screen.getByRole('button', { name: 'Feature job' }))
        expect(screen.getByRole('dialog')).toHaveAccessibleName('Feature job')
        expect(screen.getByText(/3 of 3 featured listings/)).toBeInTheDocument()
        fireEvent.change(screen.getByLabelText('Expiry date (optional)'), { target: { value: '2099-12-04' } })
        fireEvent.click(screen.getByRole('button', { name: 'Save featuring' }))
        await waitFor(() => expect(state.mutate).toHaveBeenCalledWith({ jobId: 'job-1', enabled: true, expiresOn: '2099-12-04' }))
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    })

    it('shows capacity errors inline without dismissing the dialog', async () => {
        state.mutate.mockRejectedValue(new Error('The featured limit is reached'))
        render(<FeatureJobButton job={job} />)
        fireEvent.click(screen.getByRole('button', { name: 'Feature job' }))
        fireEvent.click(screen.getByRole('button', { name: 'Save featuring' }))
        expect(await screen.findByRole('alert')).toHaveTextContent('The featured limit is reached')
        expect(screen.getByRole('dialog')).toBeInTheDocument()
    })

    it('shows expiry and removes active featuring independently of expiry', async () => {
        const featured = { ...job, flags: [{ type: 'featured' as const, expiresAt: '2099-12-04T22:59:59.999Z' }] }
        render(<><FeaturingStatus job={featured} timeZone="Africa/Lagos" /><FeatureJobButton job={featured} /></>)
        expect(screen.getByText(/Featured until/)).toBeInTheDocument()
        fireEvent.click(screen.getByRole('button', { name: 'Manage featuring' }))
        fireEvent.click(screen.getByRole('button', { name: 'Remove featuring' }))
        await waitFor(() => expect(state.mutate).toHaveBeenCalledWith({ jobId: 'job-1', enabled: false, expiresOn: '2099-12-04' }))
    })

    it('offers no feature controls for closed or archived jobs', () => {
        render(<><FeatureJobButton job={{ ...job, status: 'Closed' }} /><FeatureJobButton job={{ ...job, archivedAt: '2026-12-01' }} /></>)
        expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })

    it('saves limits with settings revision and retains server conflict messages', async () => {
        state.saveLimit.mockRejectedValueOnce(new Error('Remove featuring before reducing the limit'))
        render(<FeaturedLimitSettings />)
        fireEvent.change(screen.getByRole('spinbutton', { name: 'Maximum featured listings' }), { target: { value: '2' } })
        fireEvent.click(screen.getByRole('button', { name: 'Save limit' }))
        await waitFor(() => expect(state.saveLimit).toHaveBeenCalledWith({ revision: 4, jobFlagLimits: { featured: 2 } }))
        expect(await screen.findByRole('alert')).toHaveTextContent('Remove featuring')
    })
})
