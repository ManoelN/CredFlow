import { useState, useEffect, FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Customer, CustomerScore } from '../types';
import { IntelligenceService } from '../services/intelligence';
import { subscriptionService } from '../services/subscriptionService';
import Card, { CardContent } from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import Modal from '../components/Modal';
import ScoreBadge from '../components/ScoreBadge';
import { Plus, Search, Eye, Edit, Trash2, Phone, Mail, MapPin, Crown, FileCheck } from 'lucide-react';

export default function Customers() {
  const { store } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [viewingCustomer, setViewingCustomer] = useState<Customer | null>(null);
  const [customerScores, setCustomerScores] = useState<Map<string, CustomerScore>>(new Map());
  const [customerLimit, setCustomerLimit] = useState<{ canCreate: boolean; current: number; limit: number | null } | null>(null);

  console.log('🏪 Customers - Store atual:', store);

  const [formData, setFormData] = useState({
    name: '',
    cpf_cnpj: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    state: '',
    zip_code: '',
    status: 'active' as 'active' | 'inactive' | 'blocked',
    notes: '',
    createPortalAccess: false,
    password: '',
  });

  const [createdCredentials, setCreatedCredentials] = useState<{ email: string; password: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (store) {
      loadCustomers();
      checkCustomerLimit();
    } else {
      setLoading(false);
    }
  }, [store]);

  const checkCustomerLimit = async () => {
    if (!store) return;
    try {
      const limit = await subscriptionService.checkCustomerLimit(store.id);
      setCustomerLimit(limit);
    } catch (error) {
      console.error('Error checking customer limit:', error);
    }
  };

  useEffect(() => {
    const filtered = customers.filter(customer =>
      customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer.phone.includes(searchTerm) ||
      customer.cpf_cnpj?.includes(searchTerm)
    );
    setFilteredCustomers(filtered);
  }, [searchTerm, customers]);

  const loadCustomers = async () => {
    if (!store) return;

    try {
      const [customersRes, salesRes, installmentsRes, paymentsRes] = await Promise.all([
        supabase.from('customers').select('*').eq('store_id', store.id).order('created_at', { ascending: false }),
        supabase.from('sales').select('id, customer_id, total_amount, status').eq('store_id', store.id),
        supabase.from('installments').select('id, customer_id, amount, status, due_date, paid_date').eq('store_id', store.id),
        supabase.from('payments').select('id, installment_id, amount, payment_date').eq('store_id', store.id),
      ]);

      if (customersRes.error) throw customersRes.error;

      const customersData = customersRes.data || [];
      const salesData = salesRes.data || [];
      const installmentsData = installmentsRes.data || [];
      const paymentsData = paymentsRes.data || [];

      const scoresMap = new Map<string, CustomerScore>();
      customersData.forEach(customer => {
        const score = IntelligenceService.calculateCustomerScore(
          customer,
          salesData,
          installmentsData,
          paymentsData
        );
        scoresMap.set(customer.id, score);
      });

      setCustomers(customersData);
      setFilteredCustomers(customersData);
      setCustomerScores(scoresMap);
    } catch (error) {
      console.error('Error loading customers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (customer?: Customer) => {
    if (!customer && customerLimit && !customerLimit.canCreate) {
      alert(`Você atingiu o limite de ${customerLimit.limit} clientes do seu plano. Acesse Configurações > Minha Assinatura para fazer upgrade.`);
      return;
    }

    if (customer) {
      setEditingCustomer(customer);
      setFormData({
        name: customer.name,
        cpf_cnpj: customer.cpf_cnpj || '',
        phone: customer.phone,
        email: customer.email || '',
        address: customer.address || '',
        city: customer.city || '',
        state: customer.state || '',
        zip_code: customer.zip_code || '',
        status: customer.status,
        notes: customer.notes || '',
        createPortalAccess: false,
        password: '',
      });
    } else {
      setEditingCustomer(null);
      setFormData({
        name: '',
        cpf_cnpj: '',
        phone: '',
        email: '',
        address: '',
        city: '',
        state: '',
        zip_code: '',
        status: 'active',
        notes: '',
        createPortalAccess: false,
        password: '',
      });
    }
    setCreatedCredentials(null);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingCustomer(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!store) {
      alert('Erro: Loja não encontrada. Faça login novamente.');
      return;
    }

    if (!formData.name.trim()) {
      alert('Nome é obrigatório');
      return;
    }

    if (!formData.phone.trim()) {
      alert('Telefone é obrigatório');
      return;
    }

    console.log('Iniciando criação de cliente...', formData);
    console.log('Store ID:', store.id);

    setSubmitting(true);

    try {
      if (editingCustomer) {
        const { error } = await supabase
          .from('customers')
          .update({
            name: formData.name,
            cpf_cnpj: formData.cpf_cnpj,
            phone: formData.phone,
            email: formData.email,
            address: formData.address,
            city: formData.city,
            state: formData.state,
            zip_code: formData.zip_code,
            status: formData.status,
            notes: formData.notes,
          })
          .eq('id', editingCustomer.id);

        if (error) throw error;
        alert('Cliente atualizado com sucesso!');
      } else {
        let userId = null;

        if (formData.createPortalAccess) {
          console.log('Criando acesso ao portal...');
          if (!formData.email) {
            alert('E-mail é obrigatório para criar acesso ao portal');
            setSubmitting(false);
            return;
          }
          if (!formData.password || formData.password.length < 6) {
            alert('Senha deve ter pelo menos 6 caracteres');
            setSubmitting(false);
            return;
          }

          console.log('Obtendo sessão atual...');
          const { data: { session }, error: sessionError } = await supabase.auth.getSession();

          if (sessionError) {
            console.error('Erro ao obter sessão:', sessionError);
            alert('Erro ao obter sessão. Faça login novamente.');
            setSubmitting(false);
            return;
          }

          const token = session?.access_token;
          console.log('Token obtido:', token ? 'Sim' : 'Não');
          console.log('Token length:', token?.length);

          if (!token) {
            alert('Erro: sessão inválida. Faça login novamente.');
            setSubmitting(false);
            return;
          }

          console.log('Chamando Edge Function create-customer-user...');
          console.log('URL:', `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-customer-user`);

          const response = await fetch(
            `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-customer-user`,
            {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${token}`,
                'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                email: formData.email,
                password: formData.password,
              }),
            }
          );

          let result;
          try {
            result = await response.json();
            console.log('Resposta da Edge Function:', result);
          } catch (e) {
            console.error('Erro ao fazer parse da resposta:', e);
            alert(`Erro ao criar acesso ao portal: Resposta inválida do servidor (Status ${response.status})`);
            setSubmitting(false);
            return;
          }

          if (!response.ok) {
            console.error('Erro da Edge Function:', result);
            console.error('Status:', response.status);
            alert(`Erro ao criar acesso ao portal: ${result.error || result.message || `Status ${response.status}`}\n\nTente desmarcar a opção "Criar acesso ao Portal" e criar o cliente primeiro. O acesso pode ser adicionado depois.`);
            setSubmitting(false);
            return;
          }

          userId = result.userId;
          console.log('Usuário criado com ID:', userId);

          setCreatedCredentials({
            email: formData.email,
            password: formData.password,
          });
        }

        console.log('Inserindo cliente no banco de dados...');
        const { data: insertedData, error } = await supabase
          .from('customers')
          .insert({
            name: formData.name,
            cpf_cnpj: formData.cpf_cnpj,
            phone: formData.phone,
            email: formData.email,
            address: formData.address,
            city: formData.city,
            state: formData.state,
            zip_code: formData.zip_code,
            status: formData.status,
            notes: formData.notes,
            store_id: store.id,
            user_id: userId,
          })
          .select();

        if (error) {
          console.error('Erro ao inserir cliente:', error);
          throw error;
        }

        console.log('Cliente criado com sucesso:', insertedData);
        alert('Cliente criado com sucesso!');
      }

      await loadCustomers();
      await checkCustomerLimit();

      if (!formData.createPortalAccess || editingCustomer) {
        handleCloseModal();
      }
    } catch (error: any) {
      console.error('Error saving customer:', error);
      alert(`Erro ao salvar cliente: ${error.message || error.toString() || 'Erro desconhecido'}`);
    } finally {
      setSubmitting(false);
    }
  };

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let password = '';
    for (let i = 0; i < 8; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData({ ...formData, password });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este cliente?')) return;

    try {
      const { error } = await supabase
        .from('customers')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await loadCustomers();
    } catch (error) {
      console.error('Error deleting customer:', error);
      alert('Erro ao excluir cliente');
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      active: 'bg-green-100 text-green-800',
      inactive: 'bg-gray-100 text-gray-800',
      blocked: 'bg-red-100 text-red-800',
    };
    const labels = {
      active: 'Ativo',
      inactive: 'Inativo',
      blocked: 'Bloqueado',
    };
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${styles[status as keyof typeof styles]}`}>
        {labels[status as keyof typeof labels]}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Clientes</h1>
          <p className="mt-1 text-gray-600">Gerencie sua base de clientes</p>
          {customerLimit && (
            <div className="mt-2 flex items-center gap-2">
              <span className="text-sm text-gray-600">
                {customerLimit.current} de {customerLimit.limit === null ? '∞' : customerLimit.limit} clientes
              </span>
              {!customerLimit.canCreate && (
                <span className="text-sm text-orange-600 font-medium flex items-center gap-1">
                  <Crown className="h-4 w-4" />
                  Limite Atingido
                </span>
              )}
            </div>
          )}
        </div>
        <Button
          onClick={() => handleOpenModal()}
          disabled={customerLimit ? !customerLimit.canCreate : false}
        >
          <Plus className="h-5 w-5 mr-2" />
          Novo Cliente
        </Button>
      </div>

      <Card>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por nome, telefone ou CPF/CNPJ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </CardContent>
      </Card>

      {filteredCustomers.length === 0 && !searchTerm && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent>
            <div className="text-center py-12">
              <Plus className="h-16 w-16 text-blue-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Nenhum cliente cadastrado</h3>
              <p className="text-gray-600 mb-4">
                Comece adicionando seu primeiro cliente para gerenciar vendas e parcelas.
              </p>
              <Button onClick={() => handleOpenModal()}>
                <Plus className="h-5 w-5 mr-2" />
                Cadastrar Primeiro Cliente
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {filteredCustomers.length === 0 && searchTerm && (
        <Card>
          <CardContent>
            <div className="text-center py-12">
              <Search className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Nenhum cliente encontrado</h3>
              <p className="text-gray-600">
                Nenhum resultado para "{searchTerm}"
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCustomers.map((customer) => {
          const score = customerScores.get(customer.id);
          return (
            <Card key={customer.id}>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-start">
                    <h3 className="text-lg font-semibold text-gray-900">{customer.name}</h3>
                    {getStatusBadge(customer.status)}
                  </div>

                  {score && (
                    <div className="pb-2 border-b border-gray-100">
                      <ScoreBadge score={score.score} size="sm" />
                    </div>
                  )}

                <div className="space-y-2 text-sm text-gray-600">
                  {customer.phone && (
                    <div className="flex items-center">
                      <Phone className="h-4 w-4 mr-2" />
                      {customer.phone}
                    </div>
                  )}
                  {customer.email && (
                    <div className="flex items-center">
                      <Mail className="h-4 w-4 mr-2" />
                      {customer.email}
                    </div>
                  )}
                  {customer.city && (
                    <div className="flex items-center">
                      <MapPin className="h-4 w-4 mr-2" />
                      {customer.city} - {customer.state}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-3 border-t">
                  <Button size="sm" variant="secondary" onClick={() => setViewingCustomer(customer)} title="Visualizar">
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => handleOpenModal(customer)} title="Editar">
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent('navigate', { detail: 'credit' }));
                    }}
                    title="Análise de Crédito"
                    className="bg-blue-50 hover:bg-blue-100 text-blue-700"
                  >
                    <FileCheck className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => handleDelete(customer.id)} title="Excluir">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
          );
        })}
      </div>

      {filteredCustomers.length === 0 && (
        <Card>
          <CardContent>
            <div className="text-center py-12">
              <p className="text-gray-500">Nenhum cliente encontrado</p>
            </div>
          </CardContent>
        </Card>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingCustomer ? 'Editar Cliente' : 'Novo Cliente'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Nome Completo"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
            <Input
              label="CPF / CNPJ"
              value={formData.cpf_cnpj}
              onChange={(e) => setFormData({ ...formData, cpf_cnpj: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Telefone / WhatsApp"
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              required
            />
            <Input
              label="E-mail"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>

          <Input
            label="Endereço"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              label="Cidade"
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
            />
            <Input
              label="Estado"
              value={formData.state}
              onChange={(e) => setFormData({ ...formData, state: e.target.value })}
              maxLength={2}
            />
            <Input
              label="CEP"
              value={formData.zip_code}
              onChange={(e) => setFormData({ ...formData, zip_code: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="active">Ativo</option>
              <option value="inactive">Inativo</option>
              <option value="blocked">Bloqueado</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Observações</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {!editingCustomer && (
            <div className="border-t pt-4 space-y-4">
              <div className="space-y-2">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="createPortalAccess"
                    checked={formData.createPortalAccess}
                    onChange={(e) => setFormData({ ...formData, createPortalAccess: e.target.checked })}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="createPortalAccess" className="ml-2 block text-sm font-medium text-gray-700">
                    Criar acesso ao Portal do Cliente
                  </label>
                </div>
                <p className="text-xs text-gray-500 ml-6">
                  Você pode criar o cliente agora e adicionar o acesso ao portal depois, se preferir
                </p>
              </div>

              {formData.createPortalAccess && (
                <div className="ml-6 space-y-3 bg-blue-50 p-4 rounded-lg">
                  <p className="text-sm text-blue-800 font-medium">
                    O cliente poderá acessar o portal e visualizar suas parcelas
                  </p>
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <Input
                        label="Senha de acesso"
                        type="text"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        placeholder="Mínimo 6 caracteres"
                        required={formData.createPortalAccess}
                      />
                    </div>
                    <div className="pt-6">
                      <Button type="button" variant="secondary" onClick={generatePassword}>
                        Gerar
                      </Button>
                    </div>
                  </div>
                  <p className="text-xs text-gray-600">
                    Guarde essa senha para informar ao cliente. E-mail: {formData.email || 'informe o e-mail acima'}
                  </p>
                </div>
              )}
            </div>
          )}

          {createdCredentials && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 space-y-2">
              <p className="font-medium text-green-900">Cliente criado com sucesso!</p>
              <p className="text-sm text-green-800">Credenciais de acesso ao Portal do Cliente:</p>
              <div className="bg-white p-3 rounded border border-green-200 space-y-1">
                <p className="text-sm"><span className="font-medium">E-mail:</span> {createdCredentials.email}</p>
                <p className="text-sm"><span className="font-medium">Senha:</span> {createdCredentials.password}</p>
              </div>
              <p className="text-xs text-green-700">
                Envie essas informações ao cliente para que ele possa acessar o portal.
              </p>
            </div>
          )}

          <div className="flex space-x-3">
            <Button type="submit" fullWidth disabled={submitting}>
              {submitting ? 'Salvando...' : editingCustomer ? 'Atualizar' : 'Criar Cliente'}
            </Button>
            <Button type="button" variant="secondary" fullWidth onClick={handleCloseModal} disabled={submitting}>
              {createdCredentials ? 'Fechar' : 'Cancelar'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={!!viewingCustomer}
        onClose={() => setViewingCustomer(null)}
        title="Detalhes do Cliente"
      >
        {viewingCustomer && (
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium text-gray-600">Nome</p>
              <p className="text-base text-gray-900">{viewingCustomer.name}</p>
            </div>
            {viewingCustomer.cpf_cnpj && (
              <div>
                <p className="text-sm font-medium text-gray-600">CPF / CNPJ</p>
                <p className="text-base text-gray-900">{viewingCustomer.cpf_cnpj}</p>
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-gray-600">Telefone</p>
              <p className="text-base text-gray-900">{viewingCustomer.phone}</p>
            </div>
            {viewingCustomer.email && (
              <div>
                <p className="text-sm font-medium text-gray-600">E-mail</p>
                <p className="text-base text-gray-900">{viewingCustomer.email}</p>
              </div>
            )}
            {viewingCustomer.address && (
              <div>
                <p className="text-sm font-medium text-gray-600">Endereço</p>
                <p className="text-base text-gray-900">{viewingCustomer.address}</p>
                {viewingCustomer.city && (
                  <p className="text-base text-gray-900">
                    {viewingCustomer.city} - {viewingCustomer.state} - {viewingCustomer.zip_code}
                  </p>
                )}
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-gray-600">Status</p>
              <div className="mt-1">{getStatusBadge(viewingCustomer.status)}</div>
            </div>
            {viewingCustomer.notes && (
              <div>
                <p className="text-sm font-medium text-gray-600">Observações</p>
                <p className="text-base text-gray-900">{viewingCustomer.notes}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
