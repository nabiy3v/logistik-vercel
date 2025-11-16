// components/ProtectedRoute.tsx
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { pb } from '../pocketbase';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const navigate = useNavigate();

  useEffect(() => {
    // Auth holatini tekshirish
    if (!pb.authStore.isValid) {
      navigate('/login');
    }
  }, [navigate]);

  // Agar token valid bo'lmasa, loading ko'rsatish
  if (!pb.authStore.isValid) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return <>{children}</>;
};

export default ProtectedRoute;