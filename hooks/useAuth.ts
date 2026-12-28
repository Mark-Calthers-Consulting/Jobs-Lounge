import {
    acceptStaffInvitation,
    changePassword,
    confirmEmailVerification,
    confirmPasswordReset,
    loginUser,
    logoutUser,
    registerUser,
    requestEmailVerification,
    requestPasswordReset,
} from "@/api/auth"
import { useMutation, useQueryClient } from "@tanstack/react-query"

export const useLogin = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: loginUser,
        onSuccess: () => {
            queryClient.removeQueries()
        },
    })
}

export const useLogout = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: logoutUser,
        onSuccess: () => {
            queryClient.removeQueries()
            queryClient.setQueryData(['me'], null)
        },
    })
}

export const useRegister = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: registerUser,
        onSuccess: () => {
            queryClient.removeQueries({ queryKey: ['me'] })
            queryClient.removeQueries({ queryKey: ['candidateOnboarding'] })
            queryClient.removeQueries({ queryKey: ['recommendations'] })
        },
    })
}

export const usePasswordResetRequest = () => useMutation({
    mutationFn: requestPasswordReset,
})

export const usePasswordResetConfirmation = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: confirmPasswordReset,
        onSuccess: () => {
            queryClient.removeQueries()
            queryClient.setQueryData(['me'], null)
        },
    })
}

export const usePasswordChange = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: changePassword,
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ['me'] })
        },
    })
}

export const useEmailVerificationRequest = (area?: 'company') => useMutation({
    mutationFn: () => requestEmailVerification(area ? { area } : undefined),
})

export const useEmailVerificationConfirmation = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: confirmEmailVerification,
        onSuccess: () => {
            // The link may belong to a different identity than the current session.
            void queryClient.invalidateQueries({ queryKey: ['me'] })
            void queryClient.invalidateQueries({ queryKey: ['company'] })
            void queryClient.invalidateQueries({ queryKey: ['candidateOnboarding'] })
            void queryClient.invalidateQueries({ queryKey: ['recommendations'] })
        },
    })
}

export const useStaffInvitationConfirmation = () => useMutation({
    mutationFn: acceptStaffInvitation,
})
