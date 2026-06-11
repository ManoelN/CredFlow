import { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import CustomerLayout from './components/CustomerLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import Sales from './pages/Sales';
import Financial from './pages/Financial';
import Insights from './pages/Insights';
import Reports from './pages/Reports';
import CustomerDashboard from './pages/customer/CustomerDashboard';
import CustomerInstallments from './pages/customer/CustomerInstallments';
import CustomerProfile from './pages/customer/CustomerProfile';
import CustomerLogin from './pages/customer/CustomerLogin';
import CustomerPurchases from './pages/customer/CustomerPurchases';
import CustomerNegotiations from './pages/customer/CustomerNegotiations';
import CustomerChat from './pages/customer/CustomerChat';
import AdminTools from './pages/AdminTools';
import Settings from './pages/Settings';
import PaymentSettings from './pages/PaymentSettings';
import Transactions from './pages/Transactions';
import Products from './pages/Products';
import Pricing from './pages/Pricing';
import Messages from './pages/Messages';
import CreditAnalysis from './pages/CreditAnalysis';
import BusinessIntelligence from './pages/BusinessIntelligence';
import StrategicIntelligence from './pages/StrategicIntelligence';

function AppContent() {
  const { user, userType, loading } = useAuth();
  const [showRegister, setShowRegister] = useState(false);
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [isCustomerPortal, setIsCustomerPortal] = useState(false);

  const handleNavigate = useCallback((page: string) => {
    const isCustomerPortalPage = page.startsWith('customer/');
    const targetPage = isCustomerPortalPage
      ? page.replace('customer/', '')
      : page;

    if (currentPage === targetPage && isCustomerPortal === isCustomerPortalPage) return;

    setIsCustomerPortal(isCustomerPortalPage);
    setCurrentPage(targetPage);
  }, [currentPage, isCustomerPortal]);

  useEffect(() => {
    if (window.location.pathname.includes('/customer')) {
      setIsCustomerPortal(true);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setCurrentPage('dashboard');
    }
  }, [user]);

  useEffect(() => {
    if (userType === 'customer') {
      setIsCustomerPortal(true);
    } else if (userType === 'store') {
      setIsCustomerPortal(false);
    }
  }, [userType]);

  useEffect(() => {
    const handleWindowNavigate = (event: Event) => {
      const customEvent = event as CustomEvent;
      handleNavigate(customEvent.detail);
    };

    window.addEventListener('navigate', handleWindowNavigate);
    return () => {
      window.removeEventListener('navigate', handleWindowNavigate);
    };
  }, [handleNavigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    if (isCustomerPortal) {
      return <CustomerLogin onSuccess={() => {}} />;
    }

    return showRegister ? (
      <Register onToggleLogin={() => setShowRegister(false)} />
    ) : (
      <Login onToggleRegister={() => setShowRegister(true)} />
    );
  }

  const renderCustomerPage = (page: string) => {
    switch (page) {
      case 'dashboard':
        return <CustomerDashboard />;
      case 'purchases':
        return <CustomerPurchases />;
      case 'installments':
        return <CustomerInstallments />;
      case 'negotiations':
        return <CustomerNegotiations />;
      case 'chat':
        return <CustomerChat />;
      case 'profile':
        return <CustomerProfile />;
      default:
        return <CustomerDashboard />;
    }
  };

  if (userType === 'customer') {
    return (
      <CustomerLayout>
        {renderCustomerPage(currentPage)}
      </CustomerLayout>
    );
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />;
      case 'customers':
        return <Customers />;
      case 'products':
        return <Products />;
      case 'sales':
        return <Sales />;
      case 'financial':
        return <Financial />;
      case 'insights':
        return <Insights />;
      case 'reports':
        return <Reports />;
      case 'pricing':
        return <Pricing />;
      case 'settings':
        return <Settings />;
      case 'payment-settings':
        return <PaymentSettings />;
      case 'transactions':
        return <Transactions />;
      case 'admin':
        return <AdminTools />;
      case 'messages':
        return <Messages />;
      case 'credit':
        return <CreditAnalysis />;
      case 'intelligence':
        return <BusinessIntelligence />;
      case 'strategic-intelligence':
        return <StrategicIntelligence />;
      default:
        return <Dashboard />;
    }
  };

  if (userType === 'store' || (!userType && user)) {
    return (
      <Layout currentPage={currentPage} onNavigate={handleNavigate}>
        {renderPage()}
      </Layout>
    );
  }

  return (
    <Layout currentPage={currentPage} onNavigate={handleNavigate}>
      {renderPage()}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
