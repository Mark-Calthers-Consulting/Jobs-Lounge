import AuthRecoveryShell from '@/components/AuthRecoveryShell'
import ForgotPasswordForm from '@/components/ForgotPasswordForm'

const ForgotPasswordPage = async ({
    searchParams,
}: {
    searchParams: Promise<{ area?: string | string[] }>
}) => {
    const requestedArea = (await searchParams).area
    const area = requestedArea === 'admin' ? 'admin' : requestedArea === 'company' ? 'company' : 'candidate'
    const loginHref = area === 'admin' ? '/admin-center/login' : area === 'company' ? '/company/login' : '/auth'

    return (
        <AuthRecoveryShell loginHref={loginHref}>
            <ForgotPasswordForm area={area === 'company' ? 'company' : undefined} />
        </AuthRecoveryShell>
    )
}

export default ForgotPasswordPage
