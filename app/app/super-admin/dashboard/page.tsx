import { SuperAdminDashboard } from '@/components/super-admin/dashboard';

export default function SuperAdminPage() {
  return (
    <div className="min-h-screen bg-background">
      <main className="max-w-7xl mx-auto px-4 py-8">
        <SuperAdminDashboard />
      </main>
    </div>
  );
}
