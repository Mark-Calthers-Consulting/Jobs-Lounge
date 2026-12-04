import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchJobFlagUsage, updateJobFlag } from '@/api/jobFlags'

export const useJobFlagUsage = () => useQuery({
    queryKey: ['jobFlagUsage'], queryFn: fetchJobFlagUsage, refetchInterval: 60_000,
})

export const useUpdateJobFlag = () => {
    const client = useQueryClient()
    return useMutation({
        mutationFn: updateJobFlag,
        onSuccess: () => Promise.all([
            ['adminVacancies'], ['adminJob'], ['vacancies'], ['jobFlagUsage'], ['featuredVacancies'], ['adminDashboard'],
        ].map((queryKey) => client.invalidateQueries({ queryKey }))),
    })
}
