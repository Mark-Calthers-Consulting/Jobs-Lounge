import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CompanyRequestForm from './CompanyRequestForm'
import type { CompanyRequest } from '@/types/organizations'
import type { User } from '@/types/types'
const submit = vi.hoisted(() => vi.fn())
vi.mock('@/api/organizations', () => ({ submitCompany: submit }))
const user = {
  _id: 'owner',
  name: 'Amina Adekoya',
  email: 'amina@example.test',
  telephone: '+2348012345678',
  role: 'user',
} as User
const previous: CompanyRequest = {
  _id: 'previous-attempt',
  status: 'rejected',
  revision: 1,
  createdAt: '2026-12-28T10:00:00Z',
  details: {
    legalName: 'Adekoya Foods Limited',
    cacNumber: 'RC1234567',
    industry: 'Food manufacturing',
    address: 'Ikeja, Lagos',
    description: 'A Nigerian food manufacturing business.',
    contactName: 'Amina Adekoya',
    contactPhone: '+2348012345678',
    contactEmail: user.email,
    authorizedRepresentative: true,
  },
}
const mount = (element: React.ReactNode) =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
        })
      }
    >
      {element}
    </QueryClientProvider>,
  )
describe('company request form', () => {
  beforeEach(() => {
    submit.mockReset()
  })
  it('uses account email as display only and submits a linked revision without overwriting the candidate', async () => {
    submit.mockResolvedValue({ requestId: 'new-attempt' })
    const onSuccess = vi.fn()
    const { container } = mount(
      <CompanyRequestForm
        user={user}
        previous={previous}
        onSuccess={onSuccess}
        onCancel={vi.fn()}
      />,
    )
    expect(screen.getByText(user.email)).toBeInTheDocument()
    expect(container.querySelector('[name="contactEmail"]')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.submit(
      screen.getByRole('button', { name: 'Request company access' }).closest('form')!,
    )
    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(submit.mock.calls[0][0]).toMatchObject({
      previousAttempt: 'previous-attempt',
      company: { legalName: previous.details.legalName, authorizedRepresentative: true },
    })
    expect(submit.mock.calls[0][0].company).not.toHaveProperty('contactEmail')
    expect(user.role).toBe('user')
  })
  it('keeps the mutation identifier on unchanged retries and changes it for revised content', async () => {
    submit.mockRejectedValue(new Error('Connection interrupted'))
    mount(
      <CompanyRequestForm user={user} previous={previous} onSuccess={vi.fn()} onCancel={vi.fn()} />,
    )
    const form = screen.getByRole('button', { name: 'Request company access' }).closest('form')!
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.submit(form)
    await screen.findByRole('alert')
    const firstId = submit.mock.calls[0][0].mutationId
    fireEvent.submit(form)
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(2))
    expect(submit.mock.calls[1][0].mutationId).toBe(firstId)
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Request company access' })).not.toBeDisabled(),
    )
    fireEvent.change(screen.getByLabelText('Company location and address'), {
      target: { value: 'Victoria Island, Lagos' },
    })
    fireEvent.submit(form)
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(3))
    expect(submit.mock.calls[2][0].mutationId).not.toBe(firstId)
  })
})
