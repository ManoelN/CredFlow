import { useState, useEffect, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import Card, { CardHeader, CardContent } from '../../components/Card';
import Button from '../../components/Button';
import { MessageCircle, Send, Store, User as UserIcon } from 'lucide-react';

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
  store_id: string;
}

interface StoreInfo {
  name: string;
  phone: string;
}

export default function CustomerChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [storeInfo, setStoreInfo] = useState<StoreInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageSubscription = useRef<any>(null);

  useEffect(() => {
    loadData();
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
    if (customer) {
      markMessagesAsRead();
    }
  }, [messages, customer]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: customerData } = await supabase
        .from('customers')
        .select('id, name, store_id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!customerData) return;

      setCustomer(customerData);

      const { data: store } = await supabase
        .from('stores')
        .select('name, phone')
        .eq('id', customerData.store_id)
        .single();

      setStoreInfo(store);

      await loadMessages(customerData.id);

      setupRealtimeSubscription(customerData.id);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (customerId: string) => {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error loading messages:', error);
      return;
    }

    setMessages(data || []);
  };

  const setupRealtimeSubscription = (customerId: string) => {
    messageSubscription.current = supabase
      .channel('customer-messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `customer_id=eq.${customerId}`,
        },
        (payload) => {
          setMessages((current) => [...current, payload.new as Message]);
        }
      )
      .subscribe();
  };

  const markMessagesAsRead = async () => {
    if (!customer) return;

    const unreadMessages = messages.filter(
      (msg) => msg.sender_type === 'store' && !msg.read
    );

    if (unreadMessages.length === 0) return;

    const { error } = await supabase
      .from('messages')
      .update({ read: true })
      .eq('customer_id', customer.id)
      .eq('sender_type', 'store')
      .eq('read', false);

    if (error) {
      console.error('Error marking messages as read:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !customer) return;

    setSending(true);
    try {
      const { error } = await supabase.from('messages').insert({
        store_id: customer.store_id,
        customer_id: customer.id,
        sender_type: 'customer',
        message: newMessage.trim(),
        read: false,
      });

      if (error) throw error;

      setNewMessage('');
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

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="text-gray-600 text-sm">Carregando chat...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Chat com a Loja</h1>
        <p className="mt-1 text-gray-600">Converse diretamente com {storeInfo?.name || 'sua loja'}</p>
      </div>

      <Card className="h-[calc(100vh-280px)] flex flex-col">
        <CardHeader className="border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0 w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
              <Store className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">{storeInfo?.name || 'Loja'}</h3>
              {storeInfo?.phone && (
                <p className="text-sm text-gray-600">Telefone: {storeInfo.phone}</p>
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
                Comece uma conversa com a loja. Tire dúvidas sobre suas compras, pagamentos ou qualquer outra questão.
              </p>
            </div>
          ) : (
            <>
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.sender_type === 'customer' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`flex gap-3 max-w-[70%] ${
                      message.sender_type === 'customer' ? 'flex-row-reverse' : 'flex-row'
                    }`}
                  >
                    <div
                      className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                        message.sender_type === 'customer'
                          ? 'bg-blue-600'
                          : 'bg-gray-400'
                      }`}
                    >
                      {message.sender_type === 'customer' ? (
                        <UserIcon className="h-4 w-4 text-white" />
                      ) : (
                        <Store className="h-4 w-4 text-white" />
                      )}
                    </div>

                    <div className="flex flex-col">
                      <div
                        className={`rounded-2xl px-4 py-2 ${
                          message.sender_type === 'customer'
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
                          message.sender_type === 'customer' ? 'text-right' : 'text-left'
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

      <Card className="bg-blue-50 border-blue-200">
        <CardContent>
          <div className="flex items-start gap-3">
            <MessageCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-800">
              <p className="font-medium mb-1">Dicas para usar o chat:</p>
              <ul className="space-y-1 text-blue-700">
                <li>• Seja claro e educado em suas mensagens</li>
                <li>• Use o chat para tirar dúvidas sobre compras e pagamentos</li>
                <li>• Para urgências, ligue diretamente para a loja</li>
                <li>• O horário de atendimento pode variar conforme a loja</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
