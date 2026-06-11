import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import Card, { CardHeader, CardContent } from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import SubscriptionManager from '../components/SubscriptionManager';
import { Settings as SettingsIcon, Save, DollarSign, Bell, Calendar, CreditCard, Crown } from 'lucide-react';

interface StoreSettings {
  id?: string;
  store_id: string;
  interest_rate: number;
  late_fee: number;
  late_fee_percentage: number;
  days_before_reminder: number;
  days_after_overdue: number;
  enable_whatsapp_notifications: boolean;
  enable_email_notifications: boolean;
  enable_auto_late_fees: boolean;
  max_installments: number;
  min_installment_value: number;
}

export default function Settings() {
  const [activeTab, setActiveTab] = useState<'general' | 'subscription'>('general');
  const [settings, setSettings] = useState<StoreSettings>({
    store_id: '',
    interest_rate: 0.033,
    late_fee: 0,
    late_fee_percentage: 2.0,
    days_before_reminder: 3,
    days_after_overdue: 1,
    enable_whatsapp_notifications: true,
    enable_email_notifications: true,
    enable_auto_late_fees: true,
    max_installments: 12,
    min_installment_value: 10.00,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: storeData } = await supabase
        .from('stores')
        .select('id')
        .eq('owner_id', user.id)
        .maybeSingle();

      if (!storeData) return;

      const { data: settingsData, error } = await supabase
        .from('store_settings')
        .select('*')
        .eq('store_id', storeData.id)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;

      if (settingsData) {
        setSettings(settingsData);
      } else {
        setSettings(prev => ({ ...prev, store_id: storeData.id }));
      }
    } catch (error) {
      console.error('Error loading settings:', error);
      alert('Erro ao carregar configurações');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if (settings.id) {
        const { error } = await supabase
          .from('store_settings')
          .update({
            ...settings,
            updated_at: new Date().toISOString(),
          })
          .eq('id', settings.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('store_settings')
          .insert([settings]);

        if (error) throw error;
      }

      alert('Configurações salvas com sucesso!');
      await loadSettings();
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Erro ao salvar configurações');
    } finally {
      setSaving(false);
    }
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
        <h1 className="text-3xl font-bold text-gray-900">Configurações</h1>
        <p className="mt-1 text-gray-600">Configure as regras da sua loja e assinatura</p>
      </div>

      <div className="border-b border-gray-200">
        <nav className="flex gap-8">
          <button
            onClick={() => setActiveTab('general')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'general'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <SettingsIcon className="h-4 w-4" />
              Configurações Gerais
            </div>
          </button>
          <button
            onClick={() => setActiveTab('subscription')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'subscription'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <Crown className="h-4 w-4" />
              Minha Assinatura
            </div>
          </button>
        </nav>
      </div>

      {activeTab === 'general' ? (
        <div className="grid gap-6">
        <Card>
          <CardHeader
            icon={<DollarSign className="h-5 w-5" />}
            title="Multas e Juros"
            subtitle="Configure os valores cobrados por atraso"
          />
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Taxa de Juros (% ao dia)
                </label>
                <Input
                  type="number"
                  step="0.001"
                  value={settings.interest_rate}
                  onChange={(e) => setSettings({ ...settings, interest_rate: parseFloat(e.target.value) || 0 })}
                  placeholder="0.033"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Exemplo: 0.033 = 0,033% ao dia = 1% ao mês
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Multa Fixa (R$)
                </label>
                <Input
                  type="number"
                  step="0.01"
                  value={settings.late_fee}
                  onChange={(e) => setSettings({ ...settings, late_fee: parseFloat(e.target.value) || 0 })}
                  placeholder="0.00"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Valor fixo cobrado por atraso
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Multa Percentual (%)
                </label>
                <Input
                  type="number"
                  step="0.1"
                  value={settings.late_fee_percentage}
                  onChange={(e) => setSettings({ ...settings, late_fee_percentage: parseFloat(e.target.value) || 0 })}
                  placeholder="2.0"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Porcentagem sobre o valor da parcela
                </p>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="enable_auto_late_fees"
                  checked={settings.enable_auto_late_fees}
                  onChange={(e) => setSettings({ ...settings, enable_auto_late_fees: e.target.checked })}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="enable_auto_late_fees" className="ml-2 block text-sm text-gray-700">
                  Aplicar multas e juros automaticamente
                </label>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            icon={<Bell className="h-5 w-5" />}
            title="Notificações"
            subtitle="Configure os lembretes para seus clientes"
          />
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Lembrete antes do vencimento (dias)
                </label>
                <Input
                  type="number"
                  value={settings.days_before_reminder}
                  onChange={(e) => setSettings({ ...settings, days_before_reminder: parseInt(e.target.value) || 0 })}
                  placeholder="3"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Quantos dias antes enviar o lembrete
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Lembrete após vencimento (dias)
                </label>
                <Input
                  type="number"
                  value={settings.days_after_overdue}
                  onChange={(e) => setSettings({ ...settings, days_after_overdue: parseInt(e.target.value) || 0 })}
                  placeholder="1"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Quantos dias após enviar aviso de atraso
                </p>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="enable_whatsapp"
                  checked={settings.enable_whatsapp_notifications}
                  onChange={(e) => setSettings({ ...settings, enable_whatsapp_notifications: e.target.checked })}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="enable_whatsapp" className="ml-2 block text-sm text-gray-700">
                  Enviar notificações por WhatsApp
                </label>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="enable_email"
                  checked={settings.enable_email_notifications}
                  onChange={(e) => setSettings({ ...settings, enable_email_notifications: e.target.checked })}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="enable_email" className="ml-2 block text-sm text-gray-700">
                  Enviar notificações por Email
                </label>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            icon={<CreditCard className="h-5 w-5" />}
            title="Políticas de Parcelamento"
            subtitle="Defina as regras para vendas parceladas"
          />
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Número máximo de parcelas
                </label>
                <Input
                  type="number"
                  value={settings.max_installments}
                  onChange={(e) => setSettings({ ...settings, max_installments: parseInt(e.target.value) || 1 })}
                  placeholder="12"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Limite de parcelas por venda
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Valor mínimo da parcela (R$)
                </label>
                <Input
                  type="number"
                  step="0.01"
                  value={settings.min_installment_value}
                  onChange={(e) => setSettings({ ...settings, min_installment_value: parseFloat(e.target.value) || 0 })}
                  placeholder="10.00"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Valor mínimo aceito por parcela
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

          <div className="flex justify-end">
            <Button
              variant="primary"
              onClick={handleSave}
              disabled={saving}
            >
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Salvando...' : 'Salvar Configurações'}
            </Button>
          </div>
        </div>
      ) : (
        <SubscriptionManager />
      )}
    </div>
  );
}
