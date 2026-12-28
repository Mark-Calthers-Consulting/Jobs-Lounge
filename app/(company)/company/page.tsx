import ProtectedRoute from '@/components/ProtectedRoute'
import CompanyHome from '@/components/company/CompanyHome'
export default function CompanyPage() {
  return (
    <ProtectedRoute area="company">
      <CompanyHome />
    </ProtectedRoute>
  )
}
