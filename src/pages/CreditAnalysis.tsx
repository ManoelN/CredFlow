import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import Card, { CardContent } from '../components/Card';
import Button from '../components/Button';
import { CreditApplicationForm } from '../components/CreditApplicationForm';
import {
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
  User,
  Eye
} from 'lucide-react';

interface CreditApplication {
  id: string;
  status: string;
  full_name: string;
  cpf: string;
  phone: string;
  email: string;
  monthly_income: number;
  purchase_amount: number;
  installments_count: number;
  installment_amount: number;
  requested_limit: number;
  approved_limit: number | null;
  approval_score: number | null;
  auto_approved: boolean;
  rejection_reason: string | null;
  created_at: string;
  analysis_date: string | null;
  customer: {
    name: string;
  } | null;
}

export default function CreditAnalysis() {
  const [applications, setApplications] = useState<CreditApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewForm, setShowNewForm] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState<CreditApplication | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [storeId, setStoreId] = useState<string>('');

  useEffect(() => {
    loadStoreAndApplications();
  }, [filterStatus]);

  const loadStoreAndApplications = async () => {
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

      let query = supabase
        .from('credit_applications')
        .select(`
          *,
          customer:customers(name)
        `)
        .eq('store_id', storeData.id)
        .order('created_at', { ascending: false });

      if (filterStatus !== 'all') {
        query = query.eq('status', filterStatus);
      }

      const { data } = await query;
      setApplications(data || []);
    } catch (error) {
      console.error('Error loading applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (applicationId: string, approvedLimit: number) => {
    try {
      const { error } = await supabase
        .from('credit_applications')
        .update({
          status: 'aprovado',
          approved_limit: approvedLimit,
          analysis_date: new Date().toISOString(),
        })
        .eq('id', applicationId);

      if (error) throw error;

      alert('Solicitação aprovada com sucesso!');
      await loadStoreAndApplications();
      setSelectedApplication(null);
    } catch (error) {
      console.error('Error approving application:', error);
      alert('Erro ao aprovar solicitação');
    }
  };

  const handleReject = async (applicationId: string, reason: string) => {
    try {
      const { error } = await supabase
        .from('credit_applications')
        .update({
          status: 'reprovado',
          rejection_reason: reason,
          analysis_date: new Date().toISOString(),
        })
        .eq('id', applicationId);

      if (error) throw error;

      alert('Solicitação reprovada.');
      await loadStoreAndApplications();
      setSelectedApplication(null);
    } catch (error) {
      console.error('Error rejecting application:', error);
      alert('Erro ao reprovar solicitação');
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      rascunho: { color: 'gray', icon: FileText, label: 'Rascunho' },
      em_analise: { color: 'blue', icon: Clock, label: 'Em Análise' },
      aprovado: { color: 'green', icon: CheckCircle, label: 'Aprovado' },
      reprovado: { color: 'red', icon: XCircle, label: 'Reprovado' },
    };

    const badge = badges[status as keyof typeof badges] || badges.em_analise;
    const Icon = badge.icon;

    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-${badge.color}-100 text-${badge.color}-800`}>
        <Icon className="h-3 w-3" />
        {badge.label}
      </span>
    );
  };

  const getScoreColor = (score: number | null) => {
    if (!score) return 'gray';
    if (score >= 70) return 'green';
    if (score >= 50) return 'yellow';
    return 'red';
  };

  const stats = {
    total: applications.length,
    em_analise: applications.filter(a => a.status === 'em_analise').length,
    aprovado: applications.filter(a => a.status === 'aprovado').length,
    reprovado: applications.filter(a => a.status === 'reprovado').length,
  };

  if (showNewForm) {
    return (
      <CreditApplicationForm
        storeId={storeId}
        onSuccess={() => {
          setShowNewForm(false);
          loadStoreAndApplications();
        }}
        onCancel={() => setShowNewForm(false)}
      />
    );
  }

  if (selectedApplication) {
    const app = selectedApplication;
    const incomeRatio = app.monthly_income / app.installment_amount;

    return (
      <Card>
        <CardContent>
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900">Detalhes da Solicitação</h2>
                <Button variant="secondary" onClick={() => setSelectedApplication(null)}>
                  Voltar
                </Button>
              </div>

              <div className="flex items-center gap-4">
                {getStatusBadge(app.status)}
                {app.auto_approved && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                    <TrendingUp className="h-3 w-3" />
                    Aprovação Automática
                  </span>
                )}
                {app.approval_score && (
                  <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-${getScoreColor(app.approval_score)}-100 text-${getScoreColor(app.approval_score)}-800`}>
                    Score: {app.approval_score}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">Dados Pessoais</h3>
                  <div className="space-y-2 text-sm">
                    <p><strong>Nome:</strong> {app.full_name}</p>
                    <p><strong>CPF:</strong> {app.cpf}</p>
                    <p><strong>Telefone:</strong> {app.phone}</p>
                    {app.email && <p><strong>E-mail:</strong> {app.email}</p>}
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">Dados Financeiros</h3>
                  <div className="space-y-2 text-sm">
                    <p><strong>Renda Mensal:</strong> {formatCurrency(app.monthly_income)}</p>
                    <p><strong>Valor da Compra:</strong> {formatCurrency(app.purchase_amount)}</p>
                    <p><strong>Parcelas:</strong> {app.installments_count}x de {formatCurrency(app.installment_amount)}</p>
                    <p><strong>Limite Solicitado:</strong> {formatCurrency(app.requested_limit)}</p>
                    {app.approved_limit && (
                      <p className="text-green-600 font-semibold"><strong>Limite Aprovado:</strong> {formatCurrency(app.approved_limit)}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="text-sm font-semibold text-blue-900 mb-2">Análise de Capacidade</h4>
                <div className="space-y-1 text-sm text-blue-800">
                  <p><strong>Razão Renda/Parcela:</strong> {incomeRatio.toFixed(2)}x</p>
                  <p>
                    {incomeRatio >= 3 ? (
                      <span className="text-green-700">✅ Excelente capacidade de pagamento (≥ 3x)</span>
                    ) : incomeRatio >= 2 ? (
                      <span className="text-yellow-700">⚠️ Capacidade moderada (2-3x)</span>
                    ) : (
                      <span className="text-red-700">❌ Capacidade insuficiente (&lt; 2x)</span>
                    )}
                  </p>
                </div>
              </div>

              {app.rejection_reason && (
                <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                  <h4 className="text-sm font-semibold text-red-900 mb-2">Motivo da Reprovação</h4>
                  <p className="text-sm text-red-800">{app.rejection_reason}</p>
                </div>
              )}

              {app.status === 'em_analise' && (
                <div className="flex gap-3 pt-4 border-t">
                  <Button
                    variant="primary"
                    onClick={() => {
                      const limit = prompt('Limite aprovado (R$):', app.requested_limit.toString());
                      if (limit) {
                        handleApprove(app.id, parseFloat(limit));
                      }
                    }}
                    icon={<CheckCircle className="h-4 w-4" />}
                  >
                    Aprovar
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      const reason = prompt('Motivo da reprovação:');
                      if (reason) {
                        handleReject(app.id, reason);
                      }
                    }}
                    icon={<XCircle className="h-4 w-4" />}
                  >
                    Reprovar
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
    );
  }

  return (
    <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-gray-900">Análise de Crédito</h1>
          <Button onClick={() => setShowNewForm(true)} icon={<FileText className="h-4 w-4" />}>
            Nova Solicitação
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent>
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <FileText className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <div className="flex items-center gap-3">
                <div className="p-3 bg-yellow-100 rounded-lg">
                  <Clock className="h-6 w-6 text-yellow-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Em Análise</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.em_analise}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <div className="flex items-center gap-3">
                <div className="p-3 bg-green-100 rounded-lg">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Aprovados</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.aprovado}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <div className="flex items-center gap-3">
                <div className="p-3 bg-red-100 rounded-lg">
                  <XCircle className="h-6 w-6 text-red-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Reprovados</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.reprovado}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardContent>
            <div className="flex items-center gap-2 mb-4">
              <label className="text-sm font-medium text-gray-700">Filtrar por status:</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Todos</option>
                <option value="rascunho">Rascunho</option>
                <option value="em_analise">Em Análise</option>
                <option value="aprovado">Aprovado</option>
                <option value="reprovado">Reprovado</option>
              </select>
            </div>

            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="text-gray-600 mt-4">Carregando...</p>
              </div>
            ) : applications.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">Nenhuma solicitação encontrada</p>
              </div>
            ) : (
              <div className="space-y-3">
                {applications.map((app) => (
                  <div
                    key={app.id}
                    className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow cursor-pointer"
                    onClick={() => setSelectedApplication(app)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <User className="h-5 w-5 text-gray-400" />
                          <h3 className="font-semibold text-gray-900">{app.full_name}</h3>
                          {getStatusBadge(app.status)}
                          {app.auto_approved && (
                            <span className="text-xs text-purple-600">Automático</span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                          <div>
                            <p className="text-xs text-gray-500">CPF</p>
                            <p className="font-medium">{app.cpf}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Renda</p>
                            <p className="font-medium">{formatCurrency(app.monthly_income)}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Compra</p>
                            <p className="font-medium">{formatCurrency(app.purchase_amount)}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Data</p>
                            <p className="font-medium">{formatDate(app.created_at)}</p>
                          </div>
                        </div>
                      </div>
                      <Eye className="h-5 w-5 text-gray-400" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
  );
}
