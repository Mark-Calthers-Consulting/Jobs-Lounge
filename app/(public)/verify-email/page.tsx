import AuthRecoveryShell from '@/components/AuthRecoveryShell'
import VerifyEmailForm from '@/components/VerifyEmailForm'

const VerifyEmailPage = async ({ searchParams }: { searchParams: Promise<{ area?: string }> }) => {
    const requestedArea = (await searchParams).area
    const area = requestedArea === 'company' ? 'company' : requestedArea === 'admin' ? 'admin' : undefined
    return <AuthRecoveryShell loginHref={area === 'company' ? '/company/login' : area === 'admin' ? '/admin-center/login' : '/auth'}><VerifyEmailForm area={area} /></AuthRecoveryShell>
}

export default VerifyEmailPage
