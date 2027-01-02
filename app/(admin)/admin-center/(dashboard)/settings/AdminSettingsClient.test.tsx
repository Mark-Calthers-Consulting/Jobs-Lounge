import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import AdminSettingsClient from './AdminSettingsClient'

let currentRole: 'admin' | 'recruiter' | 'super-admin' | 'organization-manager' = 'admin'
let currentSection = ''
let settingsLoading = false
let settingsError = false
let companyJobsEnabled = false
let organizationManagementEnabled = false
const signOutAll = vi.hoisted(() => vi.fn())
const updateOrganization = vi.hoisted(() => vi.fn())
const replaceRoute = vi.hoisted(() => vi.fn())
vi.mock('@/components/team-emails/CandidateEmailAccessSettings', () => ({ default: () => <div>Individual candidate email access controls</div> }))
vi.mock('@/hooks/useJobFlags', () => ({
    useJobFlagUsage: () => ({ data: { used: 2, limit: 3, timeZone: 'Africa/Lagos' }, isLoading: false, isError: false }),
}))

vi.mock('next/navigation', () => ({
    usePathname: () => '/admin-center/settings',
    useRouter: () => ({ replace: replaceRoute }),
    useSearchParams: () => new URLSearchParams(currentSection),
}))

vi.mock('@/hooks/useUsers', () => ({
    useUser: () => ({
        data: {
            _id: 'staff-id',
            name: 'Ada Lovelace',
            email: 'ada@example.com',
            emailVerified: true,
            role: currentRole,
            organizationManagementEnabled,
        },
        isLoading: false,
        isError: false,
    }),
}))

vi.mock('@/hooks/useAuth', () => ({
    useEmailVerificationRequest: () => ({ isPending: false, mutateAsync: vi.fn() }),
}))

vi.mock('@/hooks/useSettings', () => ({
    useOrganizationSettings: () => ({
        data: {
            supportEmail: 'support@example.com',
            companyRegistrationEnabled: false,
            companyJobsEnabled,
            jobOwnershipEnforced: true,
            timeZone: 'Africa/Lagos',
            candidateRegistrationEnabled: true,
            recruiterCandidateEmailsEnabled: false,
            academicQualificationEnforcementEnabled: false,
            staffSessionDurationHours: {
                admin: 720,
                recruiter: 720,
                superAdmin: 720,
            },
            revision: 1,
        },
        isLoading: settingsLoading,
        isPending: settingsLoading,
        isError: settingsError,
        refetch: vi.fn(),
    }),
    useUpdateOrganizationSettings: () => ({
        isPending: false,
        mutateAsync: updateOrganization,
        reset: vi.fn(),
        mutate: (payload: unknown, callbacks?: { onSuccess?: () => void }) => {
            void Promise.resolve(updateOrganization(payload)).then(() => callbacks?.onSuccess?.())
        },
    }),
}))

vi.mock('@/hooks/useAdmin', () => ({
    useSignOutAllTeamMembers: () => ({
        isPending: false,
        mutateAsync: signOutAll,
    }),
}))

vi.mock('sonner', () => ({
    toast: { error: vi.fn(), success: vi.fn() },
}))

describe('role-aware admin settings', () => {
    beforeEach(() => {
        organizationManagementEnabled = false
        currentRole = 'admin'
        currentSection = ''
        settingsLoading = false
        settingsError = false
        companyJobsEnabled = false
        signOutAll.mockReset()
        updateOrganization.mockReset().mockResolvedValue({})
        replaceRoute.mockReset()
    })

    it('shows personal account settings to an Administrator without Organization access', () => {
        render(<AdminSettingsClient />)
        expect(screen.getByRole('heading', { name: 'Staff account' })).toBeInTheDocument()
        expect(screen.queryByRole('tab', { name: 'Organization' })).not.toBeInTheDocument()
        expect(screen.getByText('Create vacancies')).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'Change password' }))
            .toHaveAttribute('href', '/admin-center/settings/change-password')
    })

    it('shows organization management as additional access without granting global settings', () => {
        organizationManagementEnabled = true
        render(<AdminSettingsClient />)
        expect(screen.getByText('Additional access: Organization management')).toBeInTheDocument()
        expect(screen.getByText('Administrator')).toBeInTheDocument()
        expect(screen.queryByRole('tab', { name: 'External organizations' })).not.toBeInTheDocument()
    })

    it('shows the Organization section only to a Super-admin', () => {
        currentRole = 'super-admin'
        currentSection = 'section=organization'
        render(<AdminSettingsClient />)
        expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Organization', 'External organizations', 'Personal'])
        expect(screen.getByRole('tab', { name: 'Organization' })).toHaveAttribute('aria-selected', 'true')
        expect(screen.getByRole('heading', { name: 'Candidate access' })).toBeInTheDocument()
        expect(screen.getByRole('heading', { name: 'Team access' })).toBeInTheDocument()
        expect(screen.getByRole('heading', { name: 'Support and region' })).toBeInTheDocument()
        expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent))
            .toEqual(['Featured jobs', 'Candidate access', 'Team access', 'Support and region'])
        expect(screen.queryByRole('heading', { name: 'Company pilot registration' })).not.toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Sign out team' })).toBeInTheDocument()
        expect(screen.queryByRole('heading', { name: 'Vacancy creation defaults' })).not.toBeInTheDocument()
    })

    it('places external company controls in their own tab without MCC controls or an ownership switch', () => {
        currentRole = 'super-admin'
        currentSection = 'section=external-organizations'
        render(<AdminSettingsClient />)
        const tab = screen.getByRole('tab', { name: 'External organizations' })
        expect(tab).toHaveAttribute('aria-selected', 'true')
        expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', tab.id)
        expect(screen.getAllByRole('heading', { level: 2 }).map(heading => heading.textContent))
            .toEqual(['Company pilot registration', 'Company job workspaces'])
        expect(screen.queryByRole('heading', { name: 'Team access' })).not.toBeInTheDocument()
        expect(screen.queryByRole('heading', { name: 'Featured jobs' })).not.toBeInTheDocument()
        expect(screen.getAllByRole('switch')).toHaveLength(3)
        expect(screen.queryByRole('switch', { name: /strict vacancy ownership/i })).not.toBeInTheDocument()
        expect(screen.getByText(/Vacancy ownership is always enforced/)).toBeInTheDocument()
    })

    it('keeps external settings inaccessible to other staff even through a direct section URL', () => {
        for (const role of ['admin', 'recruiter', 'organization-manager'] as const) {
            currentRole = role
            currentSection = 'section=external-organizations'
            const view = render(<AdminSettingsClient />)
            expect(screen.getByRole('heading', { name: 'Staff account' })).toBeInTheDocument()
            expect(screen.queryByRole('tab', { name: 'External organizations' })).not.toBeInTheDocument()
            expect(screen.queryByRole('switch')).not.toBeInTheDocument()
            view.unmount()
        }
    })

    it('supports tab links and keyboard navigation while preserving unrelated URL parameters', () => {
        currentRole = 'super-admin'
        currentSection = 'section=organization&source=team'
        render(<AdminSettingsClient />)
        fireEvent.click(screen.getByRole('tab', { name: 'External organizations' }))
        expect(replaceRoute).toHaveBeenLastCalledWith('/admin-center/settings?section=external-organizations&source=team', { scroll: false })
        fireEvent.keyDown(screen.getByRole('tab', { name: 'Organization' }), { key: 'ArrowRight' })
        expect(screen.getByRole('tab', { name: 'External organizations' })).toHaveFocus()
        fireEvent.keyDown(screen.getByRole('tab', { name: 'External organizations' }), { key: 'End' })
        expect(replaceRoute).toHaveBeenLastCalledWith('/admin-center/settings?source=team', { scroll: false })
        expect(screen.getByRole('tab', { name: 'Personal' })).toHaveFocus()
    })

    it('requires confirmation and only changes workspace availability when enabling company jobs', async () => {
        currentRole = 'super-admin'
        currentSection = 'section=external-organizations'
        render(<AdminSettingsClient />)
        fireEvent.click(screen.getByRole('switch', { name: 'Enable company job workspaces' }))
        expect(updateOrganization).not.toHaveBeenCalled()
        const dialog = screen.getByRole('dialog', { name: 'Enable company job workspaces?' })
        expect(dialog).toHaveTextContent('Active owners regain workspace access')
        expect(dialog).toHaveTextContent('If public recruitment is enabled, their existing Open vacancies resume automatically.')
        fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm change' }))
        await waitFor(() => expect(updateOrganization).toHaveBeenCalledWith({ companyJobsEnabled: true, revision: 1 }))
    })

    it('can pause company workspaces without offering to disable ownership', async () => {
        currentRole = 'super-admin'
        currentSection = 'section=external-organizations'
        companyJobsEnabled = true
        render(<AdminSettingsClient />)
        fireEvent.click(screen.getByRole('switch', { name: 'Pause company job workspaces' }))
        const dialog = screen.getByRole('dialog', { name: 'Pause company job workspaces?' })
        expect(dialog).toHaveTextContent('Accounts, jobs and review history are retained')
        fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm change' }))
        await waitFor(() => expect(updateOrganization).toHaveBeenCalledWith({ companyJobsEnabled: false, revision: 1 }))
    })

    it('keeps external settings loading and errors explicit instead of showing editable controls', () => {
        currentRole = 'super-admin'
        currentSection = 'section=external-organizations'
        settingsLoading = true
        const view = render(<AdminSettingsClient />)
        expect(screen.getByRole('status')).toHaveTextContent('Loading external organization settings')
        expect(screen.queryByRole('switch')).not.toBeInTheDocument()
        settingsLoading = false
        settingsError = true
        view.rerender(<AdminSettingsClient />)
        expect(screen.getByRole('alert')).toHaveTextContent('Unable to load external organization settings')
        expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
        expect(screen.queryByRole('switch')).not.toBeInTheDocument()
    })

    it('requires confirmation before pausing candidate registration', async () => {
        currentRole = 'super-admin'
        currentSection = 'section=organization'
        updateOrganization.mockResolvedValue({})
        render(<AdminSettingsClient />)

        fireEvent.click(screen.getByRole('button', { name: 'Pause registration' }))
        const dialog = screen.getByRole('dialog', { name: 'Pause candidate registration?' })
        expect(dialog).toHaveTextContent('Existing candidate accounts, staff access, and staff invitations will continue to work.')
        fireEvent.click(within(dialog).getByRole('button', { name: 'Pause registration' }))

        await waitFor(() => expect(updateOrganization).toHaveBeenCalledWith({
            candidateRegistrationEnabled: false,
            revision: 1,
        }))
    })

    it('saves controlled session durations for each staff role', async () => {
        currentRole = 'super-admin'
        currentSection = 'section=organization'
        updateOrganization.mockResolvedValue({})
        render(<AdminSettingsClient />)

        expect(screen.getByLabelText('Administrators')).toHaveValue('720')
        expect(screen.getByLabelText('Recruiters')).toHaveValue('720')
        expect(screen.getByLabelText('Super-admins')).toHaveValue('720')
        const saveButton = screen.getByRole('button', { name: 'Save session policy' })
        expect(saveButton).toBeDisabled()

        fireEvent.change(screen.getByLabelText('Administrators'), { target: { value: '72' } })
        expect(saveButton).toBeEnabled()
        fireEvent.click(saveButton)

        await waitFor(() => expect(updateOrganization).toHaveBeenCalledWith({
            staffSessionDurationHours: {
                admin: 72,
                recruiter: 720,
                superAdmin: 720,
            },
            revision: 1,
        }))
    })

    it('uses individual access controls instead of the legacy recruiter toggle', () => {
        currentRole = 'super-admin'
        currentSection = 'section=organization'
        updateOrganization.mockResolvedValue({})
        render(<AdminSettingsClient />)

        expect(screen.getByText('Individual candidate email access controls')).toBeInTheDocument()
        expect(screen.queryByRole('switch', { name: 'Recruiter candidate email access' })).not.toBeInTheDocument()
    })

    it('requires confirmation before enabling academic qualification enforcement', async () => {
        currentRole = 'super-admin'
        currentSection = 'section=organization'
        updateOrganization.mockResolvedValue({})
        render(<AdminSettingsClient />)

        const enforcementSwitch = screen.getByRole('switch', {
            name: 'Academic qualification enforcement',
        })
        expect(enforcementSwitch).toHaveAttribute('aria-checked', 'false')
        fireEvent.click(enforcementSwitch)
        expect(updateOrganization).not.toHaveBeenCalled()

        const dialog = screen.getByRole('dialog', { name: 'Enforce academic qualifications?' })
        fireEvent.click(within(dialog).getByRole('button', { name: 'Enable enforcement' }))
        await waitFor(() => expect(updateOrganization).toHaveBeenCalledWith({
            academicQualificationEnforcementEnabled: true,
            revision: 1,
        }))
    })

    it('confirms that team-wide sign-out excludes candidates and Super-admins', async () => {
        currentRole = 'super-admin'
        currentSection = 'section=organization'
        signOutAll.mockResolvedValue({ affectedAccounts: 3 })
        render(<AdminSettingsClient />)

        fireEvent.click(screen.getByRole('button', { name: 'Sign out team' }))
        const dialog = screen.getByRole('dialog', { name: 'Sign out all team members?' })
        expect(dialog).toHaveTextContent('Candidate and Super-admin sessions will remain active')
        fireEvent.click(within(dialog).getByRole('button', { name: 'Sign out team' }))

        await waitFor(() => expect(signOutAll).toHaveBeenCalledTimes(1))
    })
})
