// components/PublicRoute.tsx
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { pb } from '../pocketbase';

interface PublicRouteProps {
  children: React.ReactNode;
}

const PublicRoute: React.FC<PublicRouteProps> = ({ children }) => {
  const navigate = useNavigate();

  useEffect(() => {
    // Agar allaqachon tizimga kirgan bo'lsa, cars sahifasiga yo'naltirish
    if (pb.authStore.isValid) {
      navigate('/cars');
    }
  }, [navigate]);

  // Agar auth bo'lsa, loading ko'rsatish (redirect bo'layotganida)
  if (pb.authStore.isValid) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="text-lg">Redirecting...</div>
      </div>
    );
  }

  return <>{children}</>;
};

export default PublicRoute;