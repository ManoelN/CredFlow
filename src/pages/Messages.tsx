import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import Card, { CardHeader, CardContent } from '../components/Card';
import Button from '../components/Button';
import { MessageCircle, Send, User as UserIcon, Search, Clock } from 'lucide-react';

interface Message {
  id: string;
  sender_type: 'customer' | 'store';
  message: string;
  read: boolean;
  created_at: string;
}

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
}

interface Conversation {
  customer: Customer;
  lastMessage: Message | null;
  unreadCount: number;
}

export default function Messages() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageSubscription = useRef<any>(null);

  useEffect(() => {
    loadConversations();

    return () => {
      if (messageSubscription.current) {
        messageSubscription.current.unsubscribe();
      }
    };
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (selectedCustomer) {
      markMessagesAsRead();
    }
  }, [messages, selectedCustomer]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadConversations = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: storeData } = await supabase
        .from('stores')
        .select('id')
        .eq('owner_id', user.id)
        .maybeSingle();

      if (!storeData) return;

      const { data: allMessages } = await supabase
        .from('messages')
        .select(`
          *,
          customer:customers(id, name, email, phone)
        `)
        .eq('store_id', storeData.id)
        .order('created_at', { ascending: false });

      if (!allMessages) {
        setLoading(false);
        return;
      }

      const conversationsMap = new Map<string, Conversation>();

      allMessages.forEach((msg: any) => {
        const customerId = msg.customer.id;

        if (!conversationsMap.has(customerId)) {
          const unreadCount = allMessages.filter(
            (m: any) =>
              m.customer.id === customerId &&
              m.sender_type === 'customer' &&
              !m.read
          ).length;

          conversationsMap.set(customerId, {
            customer: msg.customer,
            lastMessage: msg,
            unreadCount,
          });
        }
      });

      setConversations(Array.from(conversationsMap.values()));

      setupRealtimeSubscription(storeData.id);
    } catch (error) {
      console.error('Error loading conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (customer: Customer) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: storeData } = await supabase
        .from('stores')
        .select('id')
        .eq('owner_id', user.id)
        .maybeSingle();

      if (!storeData) return;

      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('store_id', storeData.id)
        .eq('customer_id', customer.id)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Error loading messages:', error);
        return;
      }

      setMessages(data || []);
      setSelectedCustomer(customer);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const setupRealtimeSubscription = (storeId: string) => {
    messageSubscription.current = supabase
      .channel('store-messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `store_id=eq.${storeId}`,
        },
        (payload) => {
          const newMsg = payload.new as Message & { customer_id: string };

          if (selectedCustomer && newMsg.customer_id === selectedCustomer.id) {
            setMessages((current) => [...current, newMsg]);
          }

          loadConversations();
        }
      )
      .subscribe();
  };

  const markMessagesAsRead = async () => {
    if (!selectedCustomer) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: storeData } = await supabase
      .from('stores')
      .select('id')
      .eq('owner_id', user.id)
      .maybeSingle();

    if (!storeData) return;

    const unreadMessages = messages.filter(
      (msg) => msg.sender_type === 'customer' && !msg.read
    );

    if (unreadMessages.length === 0) return;

    const { error } = await supabase
      .from('messages')
      .update({ read: true })
      .eq('store_id', storeData.id)
      .eq('customer_id', selectedCustomer.id)
      .eq('sender_type', 'customer')
      .eq('read', false);

    if (error) {
      console.error('Error marking messages as read:', error);
    } else {
      loadConversations();
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedCustomer) return;

    setSending(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: storeData } = await supabase
        .from('stores')
        .select('id')
        .eq('owner_id', user.id)
        .maybeSingle();

      if (!storeData) return;

      const { error } = await supabase.from('messages').insert({
        store_id: storeData.id,
        customer_id: selectedCustomer.id,
        sender_type: 'store',
        message: newMessage.trim(),
        read: false,
      });

      if (error) throw error;

      setNewMessage('');
      loadConversations();
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Erro ao enviar mensagem. Tente novamente.');
    } finally {
      setSending(false);
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const timeStr = date.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (date.toDateString() === today.toDateString()) {
      return `Hoje às ${timeStr}`;
    } else if (date.toDateString() === yesterday.toDateString()) {
      return `Ontem às ${timeStr}`;
    } else {
      return `${date.toLocaleDateString('pt-BR')} às ${timeStr}`;
    }
  };

  const filteredConversations = conversations.filter((conv) =>
    conv.customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    conv.customer.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalUnread = conversations.reduce((sum, conv) => sum + conv.unreadCount, 0);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="text-gray-600 text-sm">Carregando mensagens...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Mensagens dos Clientes</h1>
        <p className="mt-1 text-gray-600">
          Converse com seus clientes {totalUnread > 0 && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 ml-2">
              {totalUnread} {totalUnread === 1 ? 'nova' : 'novas'}
            </span>
          )}
        </p>
      </div>

      <div className="grid grid-cols-12 gap-6 h-[calc(100vh-240px)]">
        <div className="col-span-4">
          <Card className="h-full flex flex-col">
            <CardHeader className="border-b border-gray-200">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar cliente..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </CardHeader>

            <CardContent className="flex-1 overflow-y-auto p-0">
              {filteredConversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center p-6">
                  <MessageCircle className="h-12 w-12 text-gray-300 mb-3" />
                  <p className="text-gray-600 font-medium mb-1">Nenhuma conversa</p>
                  <p className="text-sm text-gray-500">
                    {searchTerm ? 'Nenhum cliente encontrado' : 'Aguarde mensagens dos seus clientes'}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-200">
                  {filteredConversations.map((conv) => (
                    <button
                      key={conv.customer.id}
                      onClick={() => loadMessages(conv.customer)}
                      className={`w-full p-4 text-left hover:bg-gray-50 transition-colors ${
                        selectedCustomer?.id === conv.customer.id ? 'bg-blue-50' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                          <UserIcon className="h-5 w-5 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <h4 className="font-semibold text-gray-900 truncate">
                              {conv.customer.name}
                            </h4>
                            {conv.unreadCount > 0 && (
                              <span className="flex-shrink-0 inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-500 text-white text-xs font-bold">
                                {conv.unreadCount}
                              </span>
                            )}
                          </div>
                          {conv.lastMessage && (
                            <>
                              <p className="text-sm text-gray-600 truncate mb-1">
                                {conv.lastMessage.sender_type === 'store' ? 'Você: ' : ''}
                                {conv.lastMessage.message}
                              </p>
                              <p className="text-xs text-gray-500 flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {formatTime(conv.lastMessage.created_at)}
                              </p>
                            </>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="col-span-8">
          {!selectedCustomer ? (
            <Card className="h-full">
              <CardContent className="flex flex-col items-center justify-center h-full text-center">
                <MessageCircle className="h-16 w-16 text-gray-300 mb-4" />
                <p className="text-gray-600 font-medium mb-2">Selecione uma conversa</p>
                <p className="text-sm text-gray-500 max-w-md">
                  Escolha um cliente na lista ao lado para ver e responder suas mensagens
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card className="h-full flex flex-col">
              <CardHeader className="border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
                <div className="flex items-center gap-3">
                  <div className="flex-shrink-0 w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
                    <UserIcon className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{selectedCustomer.name}</h3>
                    <p className="text-sm text-gray-600">{selectedCustomer.email}</p>
                    {selectedCustomer.phone && (
                      <p className="text-sm text-gray-600">Tel: {selectedCustomer.phone}</p>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center">
                    <MessageCircle className="h-16 w-16 text-gray-300 mb-4" />
                    <p className="text-gray-600 font-medium mb-2">Nenhuma mensagem ainda</p>
                    <p className="text-sm text-gray-500 max-w-md">
                      Inicie uma conversa com {selectedCustomer.name}
                    </p>
                  </div>
                ) : (
                  <>
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.sender_type === 'store' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`flex gap-3 max-w-[70%] ${
                            message.sender_type === 'store' ? 'flex-row-reverse' : 'flex-row'
                          }`}
                        >
                          <div
                            className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                              message.sender_type === 'store'
                                ? 'bg-blue-600'
                                : 'bg-gray-400'
                            }`}
                          >
                            <UserIcon className="h-4 w-4 text-white" />
                          </div>

                          <div className="flex flex-col">
                            <div
                              className={`rounded-2xl px-4 py-2 ${
                                message.sender_type === 'store'
                                  ? 'bg-blue-600 text-white rounded-br-none'
                                  : 'bg-gray-200 text-gray-900 rounded-bl-none'
                              }`}
                            >
                              <p className="text-sm whitespace-pre-wrap break-words">
                                {message.message}
                              </p>
                            </div>
                            <p
                              className={`text-xs text-gray-500 mt-1 ${
                                message.sender_type === 'store' ? 'text-right' : 'text-left'
                              }`}
                            >
                              {formatTime(message.created_at)}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </>
                )}
              </CardContent>

              <div className="border-t border-gray-200 p-4 bg-gray-50">
                <div className="flex gap-3">
                  <textarea
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                    placeholder="Digite sua mensagem..."
                    rows={2}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                    disabled={sending}
                  />
                  <Button
                    variant="primary"
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim() || sending}
                    className="self-end"
                  >
                    <Send className="h-5 w-5" />
                  </Button>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Pressione Enter para enviar, Shift + Enter para quebrar linha
                </p>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
