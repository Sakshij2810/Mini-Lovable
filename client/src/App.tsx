import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { Toaster } from "sonner";

import Home from "./views/Home/Home";
import Dashboard from "./views/Dashboard/Dashboard";

import { REACT_APP_NAV_ROUTES } from "./router/AppNavigation";
import { useCurrentUser } from "./hooks/useAuth";
import PageLayout from "./layouts/PageLayout";

// ---------------------------- App Route ----------------------------

export function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const { data, isPending, isError } = useCurrentUser();

  // Our API response contains { user: ... }
  const user = data?.user ?? null;

  if (isError && location.pathname !== "/") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-red-500">
          Unable to verify your session. Please refresh the page.
        </p>
      </div>
    );
  }

  if (isPending) {
    return (
      <div className="fixed top-0 left-0 w-full z-[9999]">
        <div className="h-1 bg-black animate-pulse w-full" />
      </div>
    );
  }

  return (
    <>
      <Toaster
        position="top-right"
        richColors
        closeButton
        duration={3000}
        theme="dark"
      />

      <Routes>
        {/* Public route */}
        {/* ------------------- Home ------------------- */}
        <Route
          path="/"
          element={
            user ? (
              <Navigate to={REACT_APP_NAV_ROUTES.dashboard} replace />
            ) : (
              <Home />
            )
          }
        />

        {/* Shared authenticated layout */}

        <Route
          element={
            user ? <PageLayout user={user} /> : <Navigate to="/" replace />
          }
        >
          {/* ------------------- Dashboard ------------------- */}
          <Route
            path={REACT_APP_NAV_ROUTES.dashboard}
            element={<Dashboard user={user!} />}
          />
        </Route>
      </Routes>
    </>
  );
}

export default App;
