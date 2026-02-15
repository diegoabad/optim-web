import { Suspense, lazy } from "react";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppProvider } from "@/context/AppContext";
import { AuthProvider } from "@/context/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { MainLayout } from "@/components/layout/MainLayout";
import { AdminRoute } from "@/components/AdminRoute";

const Index = lazy(() => import("./pages/Index"));
const AltaRotacionPage = lazy(() => import("./pages/AltaRotacionPage"));
const PoissonPage = lazy(() => import("./pages/PoissonPage"));
const CEPPage = lazy(() => import("./pages/CEPPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const AdminUsersPage = lazy(() => import("./pages/AdminUsersPage"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

function PageFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </div>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <AuthProvider>
        <AppProvider>
          <TooltipProvider>
            <ToastContainer
              position="top-right"
              autoClose={4000}
              hideProgressBar={false}
              newestOnTop
              closeOnClick
              rtl={false}
              pauseOnFocusLoss
              draggable
              pauseOnHover
              theme="dark"
              style={{ top: "5rem", right: "1.5rem" }}
            />
            <Routes>
              <Route path="/login" element={<Suspense fallback={<PageFallback />}><LoginPage /></Suspense>} />
              <Route path="/register" element={<Suspense fallback={<PageFallback />}><RegisterPage /></Suspense>} />
              <Route
                element={
                  <ProtectedRoute>
                    <MainLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/" element={<Suspense fallback={<PageFallback />}><Index /></Suspense>} />
                <Route path="/pdp" element={<Suspense fallback={<PageFallback />}><AltaRotacionPage /></Suspense>} />
                <Route path="/poisson" element={<Suspense fallback={<PageFallback />}><PoissonPage /></Suspense>} />
                <Route path="/cep" element={<Suspense fallback={<PageFallback />}><CEPPage /></Suspense>} />
                <Route path="/profile" element={<Suspense fallback={<PageFallback />}><ProfilePage /></Suspense>} />
                <Route
                  path="/admin"
                  element={
                    <AdminRoute>
                      <Suspense fallback={<PageFallback />}><AdminUsersPage /></Suspense>
                    </AdminRoute>
                  }
                />
              </Route>
              <Route path="*" element={<Suspense fallback={<PageFallback />}><NotFound /></Suspense>} />
            </Routes>
          </TooltipProvider>
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  </QueryClientProvider>
);

export default App;
