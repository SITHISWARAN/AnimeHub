import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AppShell } from './components/layout/AppShell.jsx';
import { SmoothScrollProvider } from './components/motion/SmoothScrollProvider.jsx';
import { Container } from './components/ui/index.js';
import { AuthProvider } from './context/AuthContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { WishlistProvider } from './context/WishlistContext.jsx';
import { HomePage } from './pages/HomePage.jsx';

const AboutPage = lazy(() =>
  import('./pages/AboutPage.jsx').then((m) => ({ default: m.AboutPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage.jsx').then((m) => ({ default: m.AdminPage }))
);
const AnimeDetailPage = lazy(() =>
  import('./pages/AnimeDetailPage.jsx').then((m) => ({ default: m.AnimeDetailPage }))
);
const AnimeDiscoverPage = lazy(() =>
  import('./pages/AnimeDiscoverPage.jsx').then((m) => ({ default: m.AnimeDiscoverPage }))
);
const CartPage = lazy(() =>
  import('./pages/CartPage.jsx').then((m) => ({ default: m.CartPage }))
);
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage.jsx').then((m) => ({ default: m.CheckoutPage }))
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage.jsx').then((m) => ({ default: m.LoginPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage.jsx').then((m) => ({ default: m.NotFoundPage }))
);
const OrdersPage = lazy(() =>
  import('./pages/OrdersPage.jsx').then((m) => ({ default: m.OrdersPage }))
);
const ProductDetailPage = lazy(() =>
  import('./pages/ProductDetailPage.jsx').then((m) => ({ default: m.ProductDetailPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage.jsx').then((m) => ({ default: m.RegisterPage }))
);
const StorePage = lazy(() =>
  import('./pages/StorePage.jsx').then((m) => ({ default: m.StorePage }))
);
const WishlistPage = lazy(() =>
  import('./pages/WishlistPage.jsx').then((m) => ({ default: m.WishlistPage }))
);

function RouteLoadingFallback() {
  return (
    <Container className="py-16">
      <div className="space-y-4 animate-pulse" aria-label="Loading view">
        <div className="h-3.5 w-36 bg-[var(--bg-subtle)]" />
        <div className="h-9 w-72 bg-[var(--bg-subtle)]" />
        <div className="h-48 border border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
      </div>
    </Container>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <SmoothScrollProvider>
                <BrowserRouter>
                  <Suspense fallback={<RouteLoadingFallback />}>
                    <Routes>
                      <Route element={<AppShell />}>
                        <Route index element={<HomePage />} />
                        <Route path="/anime" element={<AnimeDiscoverPage />} />
                        <Route path="/anime/:id" element={<AnimeDetailPage />} />
                        <Route path="/store" element={<StorePage />} />
                        <Route path="/store/:slug" element={<ProductDetailPage />} />
                        <Route path="/cart" element={<CartPage />} />
                        <Route path="/checkout" element={<CheckoutPage />} />
                        <Route path="/wishlist" element={<WishlistPage />} />
                        <Route path="/orders" element={<OrdersPage />} />
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/register" element={<RegisterPage />} />
                        <Route path="/admin" element={<AdminPage />} />
                        <Route path="/about" element={<AboutPage />} />
                        <Route path="*" element={<NotFoundPage />} />
                      </Route>
                    </Routes>
                  </Suspense>
                </BrowserRouter>
              </SmoothScrollProvider>
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
