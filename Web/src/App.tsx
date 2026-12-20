import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AppShell } from './components/AppShell';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { ListingDetailPage } from './pages/ListingDetailPage';
import { ListingFormPage } from './pages/ListingFormPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { VerifyEmailPage } from './pages/VerifyEmailPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { ProfilePage } from './pages/ProfilePage';
import { SellerProfilePage } from './pages/SellerProfilePage';
import { OffersPage } from './pages/OffersPage';
import { OrdersPage } from './pages/OrdersPage';
import { MessagesPage } from './pages/MessagesPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { AdminPage } from './pages/AdminPage';
import { LegalPage } from './pages/LegalPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/eposta-dogrula" element={<VerifyEmailPage />} />
              <Route path="/sifre-sifirla" element={<ResetPasswordPage />} />
              <Route
                path="*"
                element={
                  <AppShell>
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
                  </AppShell>
                }
              />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
