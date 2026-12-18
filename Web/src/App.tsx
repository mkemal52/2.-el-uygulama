import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { ListingDetailPage } from './pages/ListingDetailPage';
import { ListingFormPage } from './pages/ListingFormPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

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
            <div className="flex min-h-screen flex-col">
              <Navbar />
              <main className="flex-1">
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/ilan/:id" element={<ListingDetailPage />} />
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
                    path="/favoriler"
                    element={
                      <ProtectedRoute>
                        <FavoritesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/giris" element={<LoginPage />} />
                  <Route path="/kayit" element={<RegisterPage />} />
                </Routes>
              </main>
              <footer className="border-t border-[var(--border)] py-5 text-center text-xs text-[var(--muted)]">
                MaküPazar — Burdur MAKÜ Öğrenci İkinci El Pazaryeri (Web Prototip v1)
              </footer>
            </div>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
