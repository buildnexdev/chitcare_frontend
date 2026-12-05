import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import GuarantorPage from '../GuarantorPage';

export default function GuarantorRegistrationPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const primed = useRef(false);

  useEffect(() => {
    if (primed.current) return;
    primed.current = true;
    navigate(location.pathname, { replace: true, state: { openCreate: true } });
  }, [location.pathname, navigate]);

  return <GuarantorPage />;
}
