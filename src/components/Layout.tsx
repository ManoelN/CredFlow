import { ReactNode, useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import {
  LayoutDashboard,
  Users,
  ShoppingCart,
  DollarSign,
  FileText,
  Brain,
  Menu,
  X,
  LogOut,
  Settings,
  Wrench,
  CreditCard,
  Receipt,
  Package,
  Tags,
  MessageCircle,
  ChevronDown,
  ChevronRight,
  Lightbulb,
  Eye
} from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
  currentPage: string;
  onNavigate: (page: string) => void;
}

export default function Layout({ children, currentPage, onNavigate }: LayoutProps) {
  const { user, store, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({ customers: true });

  useEffect(() => {
    if (store?.id) {
      fetchUnreadCount();

      const channel = supabase
        .channel('store-messages-count')
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'messages'
        }, () => {
          fetchUnreadCount();
        })
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [store?.id]);

  const fetchUnreadCount = async () => {
    if (!store?.id) return;

    try {
      const { count } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('store_id', store.id)
        .eq('sender_type', 'customer')
        .eq('read', false);

      setUnreadCount(count || 0);
    } catch (error) {
      console.error('Error fetching unread count:', error);
    }
  };

  const toggleMenu = (menuId: string) => {
    setExpandedMenus(prev => ({ ...prev, [menuId]: !prev[menuId] }));
  };

  const navigation = [
    { name: 'Dashboard', icon: LayoutDashboard, page: 'dashboard' },
    {
      name: 'Clientes',
      icon: Users,
      page: 'customers',
      subItems: [
        { name: 'Análise Crédito', icon: FileText, page: 'credit' }
      ]
    },
    { name: 'Produtos', icon: Package, page: 'products' },
    { name: 'Vendas', icon: ShoppingCart, page: 'sales' },
    { name: 'Financeiro', icon: DollarSign, page: 'financial' },
    { name: 'Pagamentos', icon: CreditCard, page: 'payment-settings' },
    { name: 'Transações', icon: Receipt, page: 'transactions' },
    { name: 'Mensagens', icon: MessageCircle, page: 'messages', badge: unreadCount },
    { name: 'Insights', icon: Brain, page: 'insights' },
    { name: 'Inteligência Financeira', icon: Lightbulb, page: 'intelligence' },
    { name: 'Inteligência Estratégica', icon: Eye, page: 'strategic-intelligence' },
    { name: 'Relatórios', icon: FileText, page: 'reports' },
    { name: 'Planos', icon: Tags, page: 'pricing' },
    { name: 'Configurações', icon: Settings, page: 'settings' },
    { name: 'Admin', icon: Wrench, page: 'admin' },
  ];

  const handleNavigation = (page: string) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 fixed w-full z-30 top-0">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-24">
            <div className="flex items-center">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
              >
                {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
              <div className="flex items-center ml-4 lg:ml-0">
                <img
                  src="/chatgpt_image_21_de_jan._de_2026,_16_03_02.png"
                  alt="CrediFlow"
                  className="h-20"
                />
                <div className="ml-3">
                  <p className="text-base text-gray-500">Gestão inteligente de crédito e cobranças</p>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-gray-900">{store?.name}</p>
                <p className="text-xs text-gray-500">{user?.email}</p>
              </div>
              <button
                onClick={handleSignOut}
                className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-gray-200">
            <div className="px-2 pt-2 pb-3 space-y-1">
              {navigation.map((item) => (
                <div key={item.name}>
                  <button
                    onClick={() => {
                      if ('subItems' in item && item.subItems) {
                        toggleMenu(item.page);
                      } else {
                        handleNavigation(item.page);
                      }
                    }}
                    className={`relative w-full flex items-center px-3 py-2 rounded-md text-base font-medium ${
                      currentPage === item.page
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                  >
                    <item.icon className="mr-3 h-5 w-5" />
                    {item.name}
                    {item.badge && item.badge > 0 && (
                      <span className="ml-auto flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white">
                        {item.badge > 9 ? '9+' : item.badge}
                      </span>
                    )}
                    {'subItems' in item && item.subItems && (
                      <span className="ml-auto">
                        {expandedMenus[item.page] ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </span>
                    )}
                  </button>
                  {'subItems' in item && item.subItems && expandedMenus[item.page] && (
                    <div className="ml-4 mt-1 space-y-1">
                      {item.subItems.map((subItem) => (
                        <button
                          key={subItem.name}
                          onClick={() => handleNavigation(subItem.page)}
                          className={`w-full flex items-center px-3 py-2 rounded-md text-sm font-medium ${
                            currentPage === subItem.page
                              ? 'bg-blue-50 text-blue-700'
                              : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                          }`}
                        >
                          <subItem.icon className="mr-3 h-4 w-4" />
                          {subItem.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </nav>

      <div className="flex pt-36">
        <div className="hidden lg:flex lg:flex-shrink-0">
          <div className="flex flex-col w-64 border-r border-gray-200 bg-white">
            <div className="flex flex-col flex-grow pt-5 pb-4 overflow-y-auto">
              <nav className="mt-5 flex-1 px-2 space-y-1">
                {navigation.map((item) => (
                  <div key={item.name}>
                    <button
                      onClick={() => {
                        if ('subItems' in item && item.subItems) {
                          toggleMenu(item.page);
                          if (!expandedMenus[item.page]) {
                            handleNavigation(item.page);
                          }
                        } else {
                          handleNavigation(item.page);
                        }
                      }}
                      className={`relative w-full group flex items-center px-2 py-2 text-sm font-medium rounded-md ${
                        currentPage === item.page
                          ? 'bg-blue-50 text-blue-700'
                          : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                      }`}
                    >
                      <item.icon className="mr-3 h-5 w-5" />
                      {item.name}
                      {item.badge && item.badge > 0 && (
                        <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white">
                          {item.badge > 9 ? '9+' : item.badge}
                        </span>
                      )}
                      {'subItems' in item && item.subItems && (
                        <span className="ml-auto">
                          {expandedMenus[item.page] ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </span>
                      )}
                    </button>
                    {'subItems' in item && item.subItems && expandedMenus[item.page] && (
                      <div className="ml-4 mt-1 space-y-1">
                        {item.subItems.map((subItem) => (
                          <button
                            key={subItem.name}
                            onClick={() => handleNavigation(subItem.page)}
                            className={`w-full flex items-center px-2 py-2 text-sm font-medium rounded-md ${
                              currentPage === subItem.page
                                ? 'bg-blue-50 text-blue-700'
                                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                            }`}
                          >
                            <subItem.icon className="mr-3 h-4 w-4" />
                            {subItem.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </nav>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <main className="flex-1">
            <div className="py-6">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {children}
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
