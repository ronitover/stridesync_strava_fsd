import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navbar from './Navbar';
import GoalMiniBar from './GoalMiniBar';
import Confetti from './Confetti';
import { useGoals } from '../context/GoalContext';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const { celebrating } = useGoals();
  const location = useLocation();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center">
        <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-brand border-r-transparent" aria-label="Loading" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  return (
    <div className="min-h-screen">
      <Navbar />
      <GoalMiniBar />
      <main className="mx-auto max-w-[1100px] px-4 py-6 md:py-8">
        <div key={location.pathname} className="motion-safe:animate-[fade-in_150ms_ease-out]">
          <Outlet />
        </div>
      </main>
      {celebrating && <Confetti />}
    </div>
  );
}
