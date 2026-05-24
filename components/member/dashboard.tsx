'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { LogoutButton } from '@/components/auth/logout-button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Leaf, Droplets, Award, TrendingUp, Loader2, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface MemberStats {
  totalPoints: number;
  availablePoints: number;
  spentPoints: number;
  totalDeposits: number;
  totalWeight: number;
  pendingRewards: number;
}

export function MemberDashboard() {
  const { data: session, status } = useSession();
  const [stats, setStats] = useState<MemberStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'unauthenticated') return;

    const fetchStats = async () => {
      try {
        console.log('[v0] Fetching member stats');
        setLoading(true);

        const response = await fetch('/api/member/stats');
        if (!response.ok) throw new Error('Failed to fetch stats');

        const data = await response.json();
        console.log('[v0] Stats received:', data);
        setStats(data);
      } catch (err) {
        console.error('[v0] Error fetching stats:', err);
        setError(err instanceof Error ? err.message : 'Gagal memuat data');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [status]);

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (status === 'unauthenticated') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Silakan login terlebih dahulu</p>
          <a href="/login">
            <Button>Login</Button>
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Leaf className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-bold text-foreground">Sampah Organik</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium">{session?.user?.name}</p>
              <p className="text-xs text-muted-foreground">{session?.user?.email}</p>
            </div>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Title */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-foreground mb-2">Dashboard Member</h2>
          <p className="text-muted-foreground">Kelola setor sampah dan reward poin Anda</p>
        </div>

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Stats Cards */}
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : stats ? (
          <>
            <div className="grid md:grid-cols-4 gap-4 mb-8">
              {/* Total Points */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Poin</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <Award className="w-8 h-8 text-primary" />
                    <div className="text-3xl font-bold">{stats.totalPoints}</div>
                  </div>
                </CardContent>
              </Card>

              {/* Available Points */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Poin Tersedia</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <TrendingUp className="w-8 h-8 text-green-600" />
                    <div className="text-3xl font-bold">{stats.availablePoints}</div>
                  </div>
                </CardContent>
              </Card>

              {/* Total Deposits */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Setor</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <Droplets className="w-8 h-8 text-blue-600" />
                    <div className="text-3xl font-bold">{stats.totalDeposits}</div>
                  </div>
                </CardContent>
              </Card>

              {/* Pending Rewards */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Reward Pending</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <Leaf className="w-8 h-8 text-amber-600" />
                    <div className="text-3xl font-bold">{stats.pendingRewards}</div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Tabs */}
            <Tabs defaultValue="deposits" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="deposits">Setor Sampah</TabsTrigger>
                <TabsTrigger value="rewards">Reward Claim</TabsTrigger>
                <TabsTrigger value="profile">Profil</TabsTrigger>
              </TabsList>

              {/* Deposits Tab */}
              <TabsContent value="deposits" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Setor Sampah Baru</CardTitle>
                    <CardDescription>Masukkan data setor sampah organik Anda</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button className="bg-primary hover:bg-primary/90">
                      + Setor Sampah Baru
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Riwayat Setor</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground text-sm">Belum ada setor sampah</p>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Rewards Tab */}
              <TabsContent value="rewards" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Tukar Poin</CardTitle>
                    <CardDescription>Tukarkan poin Anda dengan reward</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button className="bg-primary hover:bg-primary/90">
                      + Klaim Reward
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Riwayat Reward</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground text-sm">Belum ada klaim reward</p>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Profile Tab */}
              <TabsContent value="profile" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Profil Member</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <label className="text-sm font-medium">Nama</label>
                      <p className="text-muted-foreground">{session?.user?.name}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Email</label>
                      <p className="text-muted-foreground">{session?.user?.email}</p>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </>
        ) : null}
      </main>
    </div>
  );
}
