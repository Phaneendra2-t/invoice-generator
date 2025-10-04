import { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Invoices from './pages/Invoices';
import InvoiceDetail from './pages/InvoiceDetail';
import Payments from './pages/Payments';
import Reconciliation from './pages/Reconciliation';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    try {
      return localStorage.getItem('isAuthenticated') === 'true';
    } catch (error) {
      console.error('Error reading from localStorage:', error);
      return false;
    }
  });

  const login = () => {
    try {
      setIsAuthenticated(true);
      localStorage.setItem('isAuthenticated', 'true');
      localStorage.setItem('loginTime', new Date().toISOString());
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
  };

  const logout = () => {
    try {
      setIsAuthenticated(false);
      localStorage.removeItem('isAuthenticated');
      localStorage.removeItem('loginTime');
    } catch (error) {
      console.error('Error removing from localStorage:', error);
    }
  };

  // Auto-logout after 24 hours
  useEffect(() => {
    if (isAuthenticated) {
      try {
        const loginTime = localStorage.getItem('loginTime');
        if (loginTime) {
          const hoursSinceLogin = (new Date() - new Date(loginTime)) / (1000 * 60 * 60);
          if (hoursSinceLogin > 24) {
            logout();
          }
        }
      } catch (error) {
        console.error('Error checking login time:', error);
      }
    }
  }, [isAuthenticated]);

  return (
    <Routes>
      <Route path="/login" element={<Login onLogin={login} />} />
      
      {isAuthenticated ? (
        <Route path="/" element={<Layout onLogout={logout} />}>
          <Route index element={<Dashboard />} />
          <Route path="invoices" element={<Invoices />} />
          <Route path="invoices/:id" element={<InvoiceDetail />} />
          <Route path="payments" element={<Payments />} />
          <Route path="reconciliation" element={<Reconciliation />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      ) : (
        <Route path="*" element={<Navigate to="/login" replace />} />
      )}
    </Routes>
  );
}

export default App;
