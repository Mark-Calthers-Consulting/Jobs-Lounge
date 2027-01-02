import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import TeamPageTable from './TeamPageTable'

const suspensionMutation = vi.hoisted(() => vi.fn())
const organizationAccessMutation = vi.hoisted(() => vi.fn())
const accessState = vi.hoisted(() => ({ enabled: false, revision: 0, role: 'recruiter', currentRole: 'super-admin', pending: false }))

vi.mock('@/hooks/useAdmin', () => ({
    useCancelStaffInvitation: () => ({ isPending: false, mutateAsync: vi.fn() }),
    useCreateStaffMember: () => ({ isPending: false, mutateAsync: vi.fn() }),
    useGetTeamMembers: () => ({
        data: {
            status: 'success',
            count: 1,
            data: [{
                _id: 'member-1',
                name: 'Ada Recruiter',
                email: 'ada@example.com',
                telephone: '+2348012345678',
                role: accessState.role,
                organizationManagementEnabled: accessState.enabled,
                organizationManagementRevision: accessState.revision,
                setupStatus: 'active',
                suspendedAt: null,
                lastLoginAt: '2026-09-05T09:00:00.000Z',
                lastActiveAt: '2026-09-06T09:00:00.000Z',
                createdAt: '2026-08-01T09:00:00.000Z',
                updatedAt: '2026-09-05T09:00:00.000Z',
            }],
            pagination: {
                page: 1,
                limit: 20,
                total: 1,
                totalPages: 1,
                hasNextPage: false,
                hasPreviousPage: false,
            },
        },
        isLoading: false,
        isError: false,
        refetch: vi.fn(),
    }),
    useResendStaffInvitation: () => ({ isPending: false, mutateAsync: vi.fn() }),
    useUpdateStaffRole: () => ({ isPending: false, mutateAsync: vi.fn() }),
    useUpdateStaffSuspension: () => ({
        isPending: false,
        mutateAsync: suspensionMutation,
    }),
    useUpdateStaffOrganizationAccess: () => ({ isPending: accessState.pending, mutateAsync: organizationAccessMutation }),
}))

vi.mock('@/hooks/useUsers', () => ({
    useUser: () => ({ data: { _id: 'super-admin-1', role: accessState.currentRole } }),
}))

vi.mock('./PlatformSettingsProvider', () => ({
    usePlatformSettings: () => ({ timeZone: 'Africa/Lagos' }),
}))

vi.mock('sonner', () => ({
    toast: { error: vi.fn(), success: vi.fn() },
}))

describe('team account suspension', () => {
    beforeEach(() => {
        suspensionMutation.mockReset()
        suspensionMutation.mockResolvedValue({})
        organizationAccessMutation.mockReset()
        organizationAccessMutation.mockResolvedValue({})
        Object.assign(accessState, { enabled: false, revision: 0, role: 'recruiter', currentRole: 'super-admin', pending: false })
    })

    it('requires confirmation before suspending an active team member', async () => {
        const now = vi.spyOn(Date, 'now').mockReturnValue(
            new Date('2026-09-06T09:03:00.000Z').getTime(),
        )
        render(<TeamPageTable />)

        expect(screen.getByRole('columnheader', { name: 'Last active' })).toBeInTheDocument()
        expect(screen.getByText('Active now')).toBeInTheDocument()
        fireEvent.click(screen.getByRole('button', { name: 'Suspend access' }))
        const dialog = screen.getByRole('dialog', { name: 'Suspend this account?' })
        expect(dialog).toHaveTextContent('account and work will remain intact')
        fireEvent.click(within(dialog).getByRole('button', { name: 'Suspend account' }))

        await waitFor(() => expect(suspensionMutation).toHaveBeenCalledWith({
            userId: 'member-1',
            suspended: true,
        }))
        now.mockRestore()
    })

    it('confirms an additional grant while preserving the primary role', async () => {
        render(<TeamPageTable />)
        const checkbox = screen.getByRole('checkbox', { name: 'Organization management for Ada Recruiter' })
        expect(checkbox).not.toBeChecked()
        fireEvent.click(checkbox)
        const dialog = screen.getByRole('dialog', { name: 'Grant organization management?' })
        expect(dialog).toHaveTextContent('keep their Recruiter role and dashboard')
        expect(organizationAccessMutation).not.toHaveBeenCalled()
        fireEvent.click(within(dialog).getByRole('button', { name: 'Grant access' }))
        await waitFor(() => expect(organizationAccessMutation).toHaveBeenCalledWith({ userId: 'member-1', enabled: true, revision: 0 }))
    })

    it('supports removing the additional grant with its current revision', async () => {
        accessState.enabled = true; accessState.revision = 3
        render(<TeamPageTable />)
        fireEvent.click(screen.getByRole('checkbox', { name: 'Organization management for Ada Recruiter' }))
        const dialog = screen.getByRole('dialog', { name: 'Remove organization management?' })
        fireEvent.click(within(dialog).getByRole('button', { name: 'Remove access' }))
        await waitFor(() => expect(organizationAccessMutation).toHaveBeenCalledWith({ userId: 'member-1', enabled: false, revision: 3 }))
    })

    it('cancels with Escape and restores keyboard focus without changing access', async () => {
        render(<TeamPageTable />)
        const checkbox = screen.getByRole('checkbox', { name: 'Organization management for Ada Recruiter' })
        checkbox.focus()
        fireEvent.click(checkbox)
        fireEvent.keyDown(document, { key: 'Escape' })
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
        expect(checkbox).toHaveFocus()
        expect(organizationAccessMutation).not.toHaveBeenCalled()
    })

    it('keeps failures visible and never claims an unsuccessful grant', async () => {
        organizationAccessMutation.mockRejectedValue(new Error('Organization access changed elsewhere. Refresh and try again.'))
        render(<TeamPageTable />)
        fireEvent.click(screen.getByRole('checkbox', { name: 'Organization management for Ada Recruiter' }))
        fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Grant access' }))
        expect(await screen.findByRole('alert')).toHaveTextContent('changed elsewhere')
        expect(screen.getByRole('dialog')).toBeInTheDocument()
    })

    it.each(['organization-manager', 'super-admin'])('does not offer a redundant grant for %s', (role) => {
        accessState.role = role
        render(<TeamPageTable />)
        expect(screen.queryByRole('checkbox', { name: /Organization management/ })).not.toBeInTheDocument()
    })

    it('does not expose grant controls to a non Super-admin', () => {
        accessState.currentRole = 'recruiter'
        render(<TeamPageTable />)
        expect(screen.queryByRole('checkbox', { name: /Organization management/ })).not.toBeInTheDocument()
    })
})
