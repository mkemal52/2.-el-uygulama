import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AppShell } from './components/AppShell';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';

// İlk açılışta yalnızca vitrin (HomePage) yüklenir; diğer sayfalar ihtiyaç anında indirilir.
const ListingDetailPage = lazy(() =>
  import('./pages/ListingDetailPage').then((m) => ({ default: m.ListingDetailPage }))
);
const ListingFormPage = lazy(() =>
  import('./pages/ListingFormPage').then((m) => ({ default: m.ListingFormPage }))
);
const FavoritesPage = lazy(() =>
  import('./pages/FavoritesPage').then((m) => ({ default: m.FavoritesPage }))
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const VerifyEmailPage = lazy(() =>
  import('./pages/VerifyEmailPage').then((m) => ({ default: m.VerifyEmailPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('./pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const SellerProfilePage = lazy(() =>
  import('./pages/SellerProfilePage').then((m) => ({ default: m.SellerProfilePage }))
);
const OffersPage = lazy(() =>
  import('./pages/OffersPage').then((m) => ({ default: m.OffersPage }))
);
const OrdersPage = lazy(() =>
  import('./pages/OrdersPage').then((m) => ({ default: m.OrdersPage }))
);
const MessagesPage = lazy(() =>
  import('./pages/MessagesPage').then((m) => ({ default: m.MessagesPage }))
);
const LeaderboardPage = lazy(() =>
  import('./pages/LeaderboardPage').then((m) => ({ default: m.LeaderboardPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const LegalPage = lazy(() =>
  import('./pages/LegalPage').then((m) => ({ default: m.LegalPage }))
);

function PageLoader() {
  return (
    <div className="flex min-h-[45vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--primary)]" />
    </div>
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 30_000,
      gcTime: 5 * 60_000,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/eposta-dogrula" element={<VerifyEmailPage />} />
                <Route path="/sifre-sifirla" element={<ResetPasswordPage />} />
                <Route
                  path="*"
                  element={
                    <AppShell>
                      <Suspense fallback={<PageLoader />}>
                        <Routes>
                          <Route path="/" element={<HomePage />} />
                          <Route path="/ilan/:id" element={<ListingDetailPage />} />
                          <Route path="/satici/:id" element={<SellerProfilePage />} />
                          <Route path="/siralama" element={<LeaderboardPage />} />
                          <Route
                            path="/ilan-ver"
                            element={
                              <ProtectedRoute>
                                <ListingFormPage />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/ilan/:id/duzenle"
                            element={
                              <ProtectedRoute>
                                <ListingFormPage />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/mesajlar"
                            element={
                              <ProtectedRoute>
                                <MessagesPage />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/siparisler"
                            element={
                              <ProtectedRoute>
                                <OrdersPage />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/teklifler"
                            element={
                              <ProtectedRoute>
                                <OffersPage />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/favoriler"
                            element={
                              <ProtectedRoute>
                                <FavoritesPage />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/profil"
                            element={
                              <ProtectedRoute>
                                <ProfilePage />
                              </ProtectedRoute>
                            }
                          />
                          <Route
                            path="/yonetim"
                            element={
                              <ProtectedRoute>
                                <AdminPage />
                              </ProtectedRoute>
                            }
                          />
                          <Route path="/giris" element={<LoginPage />} />
                          <Route path="/kayit" element={<RegisterPage />} />
                          <Route path="/sifremi-unuttum" element={<ForgotPasswordPage />} />
                          <Route path="/sozlesme" element={<LegalPage initialTab="sozlesme" />} />
                          <Route path="/kvkk" element={<LegalPage initialTab="kvkk" />} />
                          <Route path="/yasakli-urunler" element={<LegalPage initialTab="yasakli" />} />
                        </Routes>
                      </Suspense>
                    </AppShell>
                  }
                />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
