import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import Card, { CardHeader, CardContent } from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import { CreditCard, Trash2, Plus, Building2, DollarSign, CheckCircle, XCircle, Eye, EyeOff } from 'lucide-react';

interface BankAccount {
  id?: string;
  store_id: string;
  account_type: 'pix' | 'bank_account' | 'checking' | 'savings';
  bank_name?: string;
  bank_code?: string;
  agency?: string;
  account_number?: string;
  pix_key?: string;
  pix_key_type?: 'cpf' | 'cnpj' | 'email' | 'phone' | 'random';
  account_holder_name: string;
  account_holder_document: string;
  is_default: boolean;
  is_active: boolean;
}

interface GatewayConfig {
  id?: string;
  store_id: string;
  gateway_type: 'mercadopago' | 'stripe' | 'pagseguro' | 'asaas';
  is_active: boolean;
  api_key?: string;
  api_secret?: string;
  webhook_secret?: string;
  config_data?: any;
}

export default function PaymentSettings() {
  const [storeId, setStoreId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [gateways, setGateways] = useState<GatewayConfig[]>([]);
  const [showNewAccount, setShowNewAccount] = useState(false);
  const [showNewGateway, setShowNewGateway] = useState(false);
  const [showApiKeys, setShowApiKeys] = useState<{ [key: string]: boolean }>({});

  const [newAccount, setNewAccount] = useState<BankAccount>({
    store_id: '',
    account_type: 'pix',
    account_holder_name: '',
    account_holder_document: '',
    is_default: false,
    is_active: true,
  });

  const [newGateway, setNewGateway] = useState<GatewayConfig>({
    store_id: '',
    gateway_type: 'mercadopago',
    is_active: true,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: storeData } = await supabase
        .from('stores')
        .select('id')
        .eq('owner_id', user.id)
        .maybeSingle();

      if (!storeData) return;

      setStoreId(storeData.id);
      setNewAccount(prev => ({ ...prev, store_id: storeData.id }));
      setNewGateway(prev => ({ ...prev, store_id: storeData.id }));

      const { data: accountsData } = await supabase
        .from('store_bank_accounts')
        .select('*')
        .eq('store_id', storeData.id)
        .order('is_default', { ascending: false });

      if (accountsData) setBankAccounts(accountsData);

      const { data: gatewaysData } = await supabase
        .from('payment_gateway_config')
        .select('*')
        .eq('store_id', storeData.id);

      if (gatewaysData) setGateways(gatewaysData);

    } catch (error) {
      console.error('Error loading data:', error);
      alert('Erro ao carregar configurações de pagamento');
    } finally {
      setLoading(false);
    }
  };

  const handleAddAccount = async () => {
    try {
      if (!storeId) {
        alert('Store não identificada. Recarregue a página.');
        return;
      }

      if (!newAccount.account_holder_name || !newAccount.account_holder_document) {
        alert('Preencha os campos obrigatórios');
        return;
      }

      if (newAccount.account_type === 'pix' && !newAccount.pix_key) {
        alert('Informe a chave PIX');
        return;
      }

      const accountToInsert = {
        ...newAccount,
        store_id: storeId
      };

      console.log('Tentando inserir conta:', accountToInsert);

      const { data, error } = await supabase
        .from('store_bank_accounts')
        .insert([accountToInsert])
        .select();

      if (error) {
        console.error('Erro detalhado:', error);
        alert(`Erro ao adicionar conta bancária: ${error.message}`);
        return;
      }

      console.log('Conta adicionada com sucesso:', data);
      alert('Conta bancária adicionada com sucesso!');
      setShowNewAccount(false);
      setNewAccount({
        store_id: storeId,
        account_type: 'pix',
        account_holder_name: '',
        account_holder_document: '',
        is_default: false,
        is_active: true,
      });
      await loadData();
    } catch (error) {
      console.error('Error adding account:', error);
      alert('Erro ao adicionar conta bancária');
    }
  };

  const handleDeleteAccount = async (id: string) => {
    if (!confirm('Deseja realmente excluir esta conta?')) return;

    try {
      const { error } = await supabase
        .from('store_bank_accounts')
        .delete()
        .eq('id', id);

      if (error) throw error;

      alert('Conta bancária excluída com sucesso!');
      await loadData();
    } catch (error) {
      console.error('Error deleting account:', error);
      alert('Erro ao excluir conta bancária');
    }
  };

  const handleToggleDefault = async (id: string) => {
    try {
      await supabase
        .from('store_bank_accounts')
        .update({ is_default: false })
        .eq('store_id', storeId);

      const { error } = await supabase
        .from('store_bank_accounts')
        .update({ is_default: true })
        .eq('id', id);

      if (error) throw error;

      await loadData();
    } catch (error) {
      console.error('Error setting default:', error);
      alert('Erro ao definir conta padrão');
    }
  };

  const handleAddGateway = async () => {
    try {
      if (!storeId) {
        alert('Store não identificada. Recarregue a página.');
        return;
      }

      if (!newGateway.api_key) {
        alert('Informe a chave API');
        return;
      }

      const gatewayToInsert = {
        ...newGateway,
        store_id: storeId
      };

      const { error } = await supabase
        .from('payment_gateway_config')
        .insert([gatewayToInsert]);

      if (error) {
        console.error('Erro ao adicionar gateway:', error);
        alert(`Erro ao configurar gateway de pagamento: ${error.message}`);
        return;
      }

      alert('Gateway de pagamento configurado com sucesso!');
      setShowNewGateway(false);
      setNewGateway({
        store_id: storeId,
        gateway_type: 'mercadopago',
        is_active: true,
      });
      await loadData();
    } catch (error) {
      console.error('Error adding gateway:', error);
      alert('Erro ao configurar gateway de pagamento');
    }
  };

  const handleToggleGateway = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('payment_gateway_config')
        .update({ is_active: !currentStatus })
        .eq('id', id);

      if (error) throw error;

      await loadData();
    } catch (error) {
      console.error('Error toggling gateway:', error);
      alert('Erro ao alterar status do gateway');
    }
  };

  const handleDeleteGateway = async (id: string) => {
    if (!confirm('Deseja realmente excluir esta configuração?')) return;

    try {
      const { error } = await supabase
        .from('payment_gateway_config')
        .delete()
        .eq('id', id);

      if (error) throw error;

      alert('Gateway excluído com sucesso!');
      await loadData();
    } catch (error) {
      console.error('Error deleting gateway:', error);
      alert('Erro ao excluir gateway');
    }
  };

  const getGatewayName = (type: string) => {
    const names: { [key: string]: string } = {
      mercadopago: 'Mercado Pago',
      stripe: 'Stripe',
      pagseguro: 'PagSeguro',
      asaas: 'Asaas'
    };
    return names[type] || type;
  };

  const getGatewayInfo = (type: string) => {
    const info: { [key: string]: { fees: string; docs: string } } = {
      mercadopago: {
        fees: 'PIX: ~1% | Cartão: 3.99%',
        docs: 'https://www.mercadopago.com.br/developers'
      },
      stripe: {
        fees: 'Cartão: 3.9% + R$0,39',
        docs: 'https://stripe.com/docs'
      },
      pagseguro: {
        fees: 'PIX: 0.99% | Cartão: 3.99%',
        docs: 'https://dev.pagseguro.uol.com.br/'
      },
      asaas: {
        fees: 'PIX: R$1,00 | Cartão: 2.99%',
        docs: 'https://docs.asaas.com/'
      }
    };
    return info[type] || { fees: 'N/A', docs: '#' };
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
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Configurações de Pagamento</h1>
        <p className="mt-1 text-gray-600">Configure como você receberá seus pagamentos</p>
      </div>

      <Card>
        <CardHeader
          icon={<Building2 className="h-5 w-5" />}
          title="Contas Bancárias e PIX"
          subtitle="Cadastre suas contas para receber pagamentos"
        />
        <CardContent>
          <div className="space-y-4">
            {bankAccounts.map((account) => (
              <div key={account.id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {account.account_type === 'pix' ? 'PIX' : 'Conta Bancária'}
                      </span>
                      {account.is_default && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Padrão
                        </span>
                      )}
                    </div>
                    <h3 className="font-semibold text-gray-900">{account.account_holder_name}</h3>
                    <p className="text-sm text-gray-600">{account.account_holder_document}</p>

                    {account.account_type === 'pix' && (
                      <div className="mt-2">
                        <p className="text-sm text-gray-700">
                          <span className="font-medium">Chave PIX:</span> {account.pix_key}
                        </p>
                        <p className="text-xs text-gray-500">
                          Tipo: {account.pix_key_type?.toUpperCase()}
                        </p>
                      </div>
                    )}

                    {account.account_type !== 'pix' && (
                      <div className="mt-2 text-sm text-gray-700">
                        <p><span className="font-medium">Banco:</span> {account.bank_name} ({account.bank_code})</p>
                        <p><span className="font-medium">Agência:</span> {account.agency}</p>
                        <p><span className="font-medium">Conta:</span> {account.account_number}</p>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    {!account.is_default && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleToggleDefault(account.id!)}
                      >
                        Definir como Padrão
                      </Button>
                    )}
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleDeleteAccount(account.id!)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}

            {bankAccounts.length === 0 && !showNewAccount && (
              <div className="text-center py-8 text-gray-500">
                <Building2 className="h-12 w-12 mx-auto mb-2 opacity-20" />
                <p>Nenhuma conta bancária cadastrada</p>
              </div>
            )}

            {showNewAccount && (
              <div className="border border-gray-300 rounded-lg p-4 bg-white">
                <h3 className="font-semibold text-gray-900 mb-4">Nova Conta Bancária</h3>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tipo de Conta
                    </label>
                    <select
                      value={newAccount.account_type}
                      onChange={(e) => setNewAccount({ ...newAccount, account_type: e.target.value as any })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="pix">PIX</option>
                      <option value="checking">Conta Corrente</option>
                      <option value="savings">Poupança</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Nome do Titular *
                      </label>
                      <Input
                        value={newAccount.account_holder_name}
                        onChange={(e) => setNewAccount({ ...newAccount, account_holder_name: e.target.value })}
                        placeholder="Nome completo"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        CPF/CNPJ *
                      </label>
                      <Input
                        value={newAccount.account_holder_document}
                        onChange={(e) => setNewAccount({ ...newAccount, account_holder_document: e.target.value })}
                        placeholder="000.000.000-00"
                      />
                    </div>
                  </div>

                  {newAccount.account_type === 'pix' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Tipo de Chave PIX
                        </label>
                        <select
                          value={newAccount.pix_key_type || 'cpf'}
                          onChange={(e) => setNewAccount({ ...newAccount, pix_key_type: e.target.value as any })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="cpf">CPF</option>
                          <option value="cnpj">CNPJ</option>
                          <option value="email">Email</option>
                          <option value="phone">Telefone</option>
                          <option value="random">Chave Aleatória</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Chave PIX *
                        </label>
                        <Input
                          value={newAccount.pix_key || ''}
                          onChange={(e) => setNewAccount({ ...newAccount, pix_key: e.target.value })}
                          placeholder="Digite sua chave PIX"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Banco
                          </label>
                          <Input
                            value={newAccount.bank_name || ''}
                            onChange={(e) => setNewAccount({ ...newAccount, bank_name: e.target.value })}
                            placeholder="Nome do banco"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Código do Banco
                          </label>
                          <Input
                            value={newAccount.bank_code || ''}
                            onChange={(e) => setNewAccount({ ...newAccount, bank_code: e.target.value })}
                            placeholder="001, 237, etc"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Agência
                          </label>
                          <Input
                            value={newAccount.agency || ''}
                            onChange={(e) => setNewAccount({ ...newAccount, agency: e.target.value })}
                            placeholder="0000"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Número da Conta
                          </label>
                          <Input
                            value={newAccount.account_number || ''}
                            onChange={(e) => setNewAccount({ ...newAccount, account_number: e.target.value })}
                            placeholder="00000-0"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="is_default"
                      checked={newAccount.is_default}
                      onChange={(e) => setNewAccount({ ...newAccount, is_default: e.target.checked })}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="is_default" className="ml-2 block text-sm text-gray-700">
                      Definir como conta padrão
                    </label>
                  </div>

                  <div className="flex gap-2 justify-end">
                    <Button
                      variant="secondary"
                      onClick={() => setShowNewAccount(false)}
                    >
                      Cancelar
                    </Button>
                    <Button
                      variant="primary"
                      onClick={handleAddAccount}
                    >
                      Salvar Conta
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {!showNewAccount && (
              <Button
                variant="secondary"
                onClick={() => setShowNewAccount(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Conta Bancária
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader
          icon={<CreditCard className="h-5 w-5" />}
          title="Gateways de Pagamento Online"
          subtitle="Conecte plataformas de pagamento para receber automaticamente"
        />
        <CardContent>
          <div className="space-y-4">
            {gateways.map((gateway) => {
              const info = getGatewayInfo(gateway.gateway_type);
              const showKey = showApiKeys[gateway.id!];

              return (
                <div key={gateway.id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                          {getGatewayName(gateway.gateway_type)}
                        </span>
                        {gateway.is_active ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Ativo
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                            <XCircle className="h-3 w-3 mr-1" />
                            Inativo
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-gray-600 mb-2">
                        <span className="font-medium">Taxas:</span> {info.fees}
                      </p>

                      <div className="text-sm text-gray-700">
                        <p className="font-medium mb-1">Chave API:</p>
                        <div className="flex items-center gap-2">
                          <code className="bg-white px-2 py-1 rounded border border-gray-300 text-xs flex-1">
                            {showKey ? gateway.api_key : '••••••••••••••••'}
                          </code>
                          <button
                            onClick={() => setShowApiKeys(prev => ({ ...prev, [gateway.id!]: !showKey }))}
                            className="p-1 hover:bg-gray-200 rounded"
                          >
                            {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>

                      <a
                        href={info.docs}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:underline mt-2 inline-block"
                      >
                        Ver documentação →
                      </a>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant={gateway.is_active ? "secondary" : "primary"}
                        size="sm"
                        onClick={() => handleToggleGateway(gateway.id!, gateway.is_active)}
                      >
                        {gateway.is_active ? 'Desativar' : 'Ativar'}
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleDeleteGateway(gateway.id!)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}

            {gateways.length === 0 && !showNewGateway && (
              <div className="text-center py-8 text-gray-500">
                <CreditCard className="h-12 w-12 mx-auto mb-2 opacity-20" />
                <p>Nenhum gateway configurado</p>
                <p className="text-sm mt-1">Configure um gateway para receber pagamentos online automaticamente</p>
              </div>
            )}

            {showNewGateway && (
              <div className="border border-gray-300 rounded-lg p-4 bg-white">
                <h3 className="font-semibold text-gray-900 mb-4">Novo Gateway de Pagamento</h3>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Gateway
                    </label>
                    <select
                      value={newGateway.gateway_type}
                      onChange={(e) => setNewGateway({ ...newGateway, gateway_type: e.target.value as any })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="mercadopago">Mercado Pago (Recomendado)</option>
                      <option value="stripe">Stripe</option>
                      <option value="pagseguro">PagSeguro</option>
                      <option value="asaas">Asaas</option>
                    </select>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm">
                    <p className="font-medium text-blue-900 mb-1">
                      {getGatewayName(newGateway.gateway_type)}
                    </p>
                    <p className="text-blue-700 mb-2">
                      {getGatewayInfo(newGateway.gateway_type).fees}
                    </p>
                    <a
                      href={getGatewayInfo(newGateway.gateway_type).docs}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      Ver documentação para obter as credenciais →
                    </a>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Chave API / Token *
                    </label>
                    <Input
                      value={newGateway.api_key || ''}
                      onChange={(e) => setNewGateway({ ...newGateway, api_key: e.target.value })}
                      placeholder="Cole sua chave API aqui"
                      type="password"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Esta chave será armazenada de forma segura
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      API Secret (opcional)
                    </label>
                    <Input
                      value={newGateway.api_secret || ''}
                      onChange={(e) => setNewGateway({ ...newGateway, api_secret: e.target.value })}
                      placeholder="Secret key (se aplicável)"
                      type="password"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Webhook Secret (opcional)
                    </label>
                    <Input
                      value={newGateway.webhook_secret || ''}
                      onChange={(e) => setNewGateway({ ...newGateway, webhook_secret: e.target.value })}
                      placeholder="Secret para validar webhooks"
                      type="password"
                    />
                  </div>

                  <div className="flex gap-2 justify-end">
                    <Button
                      variant="secondary"
                      onClick={() => setShowNewGateway(false)}
                    >
                      Cancelar
                    </Button>
                    <Button
                      variant="primary"
                      onClick={handleAddGateway}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Conectar Gateway
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {!showNewGateway && (
              <Button
                variant="secondary"
                onClick={() => setShowNewGateway(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Gateway
              </Button>
            )}
          </div>

          <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
            <div className="flex items-start gap-3">
              <DollarSign className="h-5 w-5 text-amber-600 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium text-amber-900 mb-1">Como funciona?</p>
                <ul className="text-amber-800 space-y-1 list-disc list-inside">
                  <li>Configure um gateway e receba pagamentos online automaticamente</li>
                  <li>O dinheiro vai direto para sua conta, não passa pelo CrediFlow</li>
                  <li>Você paga apenas as taxas do gateway escolhido</li>
                  <li>Pagamentos são confirmados automaticamente via webhook</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
