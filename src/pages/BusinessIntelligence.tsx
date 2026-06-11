import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';
import Button from '../components/Button';
import { PhysicalBusinessModel, BusinessMetric, Prediction, Recommendation } from '../services/physicalModel';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { TrendingUp, TrendingDown, AlertTriangle, Activity, Lightbulb, Calculator, Target, Database } from 'lucide-react';
import BusinessSimulator from '../components/BusinessSimulator';

export default function BusinessIntelligence() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<BusinessMetric[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [systemState, setSystemState] = useState<'stable' | 'warning' | 'unstable'>('stable');
  const [healthScore, setHealthScore] = useState(0);
  const [storeId, setStoreId] = useState<string>('');
  const [predictionDays, setPredictionDays] = useState(30);

  useEffect(() => {
    if (user) {
      loadBusinessIntelligence();
    }
  }, [user, predictionDays]);

  const loadMockData = () => {
    setLoading(true);

    const mockMetrics: BusinessMetric[] = [];
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 90);

    let currentCash = 10000;

    for (let i = 0; i < 90; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);

      const dayOfWeek = date.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

      const baseSales = isWeekend ? 800 : 1500;
      const salesVariation = Math.random() * 400 - 200;
      const dailySales = Math.max(0, baseSales + salesVariation);

      const baseCosts = dailySales * 0.4;
      const costVariation = Math.random() * 100 - 50;
      const dailyCosts = Math.max(0, baseCosts + costVariation);

      const dailyLosses = Math.random() * 200;

      currentCash = currentCash + dailySales - dailyCosts - dailyLosses;

      mockMetrics.push({
        id: `mock-${i}`,
        store_id: 'mock-store',
        date: date.toISOString(),
        cash_balance: currentCash,
        daily_sales: dailySales,
        daily_costs: dailyCosts,
        daily_losses: dailyLosses,
        created_at: date.toISOString(),
      });
    }

    setMetrics(mockMetrics);

    const model = new PhysicalBusinessModel(mockMetrics);
    const futurePredictions = model.predictFuture(predictionDays);
    setPredictions(futurePredictions);

    if (futurePredictions.length > 0) {
      setSystemState(futurePredictions[0].system_state);
    }

    const recs = model.generateRecommendations();
    setRecommendations(recs);

    const health = model.calculateHealthScore();
    setHealthScore(health.score);

    setLoading(false);
  };

  const loadBusinessIntelligence = async () => {
    try {
      setLoading(true);

      const { data: storeData } = await supabase
        .from('stores')
        .select('id')
        .eq('owner_id', user?.id)
        .maybeSingle();

      if (!storeData) {
        setLoading(false);
        return;
      }

      setStoreId(storeData.id);

      const { data: metricsData, error: metricsError } = await supabase
        .from('business_metrics')
        .select('*')
        .eq('store_id', storeData.id)
        .order('date', { ascending: true })
        .limit(90);

      if (metricsError) throw metricsError;

      let processedMetrics = metricsData || [];

      if (processedMetrics.length === 0) {
        await generateInitialMetrics(storeData.id);

        const { data: newMetrics } = await supabase
          .from('business_metrics')
          .select('*')
          .eq('store_id', storeData.id)
          .order('date', { ascending: true })
          .limit(90);

        processedMetrics = newMetrics || [];
      }

      setMetrics(processedMetrics);

      if (processedMetrics.length > 0) {
        const model = new PhysicalBusinessModel(processedMetrics);

        const futurePredictions = model.predictFuture(predictionDays);
        setPredictions(futurePredictions);

        if (futurePredictions.length > 0) {
          setSystemState(futurePredictions[0].system_state);
        }

        const recs = model.generateRecommendations();
        setRecommendations(recs);

        const health = model.calculateHealthScore();
        setHealthScore(health.score);

        await savePredictions(storeData.id, futurePredictions);
        await saveRecommendations(storeData.id, recs);
      }

      setLoading(false);
    } catch (error) {
      console.error('Erro ao carregar inteligência de negócio:', error);
      setLoading(false);
    }
  };

  const generateInitialMetrics = async (storeId: string) => {
    const { data: salesData } = await supabase
      .from('sales')
      .select('created_at, total_amount')
      .eq('store_id', storeId)
      .order('created_at', { ascending: true });

    if (!salesData || salesData.length === 0) {
      const mockMetrics: any[] = [];
      const today = new Date();

      for (let i = 30; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);

        const baseValue = 1000 + Math.random() * 500;
        const trend = i < 15 ? -20 : 0;

        mockMetrics.push({
          store_id: storeId,
          date: date.toISOString().split('T')[0],
          cash_balance: 10000 - (i * 50) + Math.random() * 200,
          daily_sales: baseValue + trend + Math.random() * 200,
          daily_costs: baseValue * 0.7 + Math.random() * 100,
          daily_losses: baseValue * 0.1 + Math.random() * 50,
          fixed_costs_monthly: 3000,
          inventory_value: 5000 + Math.random() * 1000,
        });
      }

      await supabase.from('business_metrics').insert(mockMetrics);
      return;
    }

    const dailyMetrics = new Map<string, { sales: number; count: number }>();

    salesData.forEach(sale => {
      const date = new Date(sale.created_at).toISOString().split('T')[0];
      const existing = dailyMetrics.get(date) || { sales: 0, count: 0 };
      dailyMetrics.set(date, {
        sales: existing.sales + sale.total_amount,
        count: existing.count + 1,
      });
    });

    const metricsToInsert: any[] = [];
    let cumulativeCash = 10000;

    dailyMetrics.forEach((value, date) => {
      const dailySales = value.sales;
      const dailyCosts = dailySales * 0.65;
      const dailyLosses = dailySales * 0.08;
      const netFlow = dailySales - dailyCosts - dailyLosses;
      cumulativeCash += netFlow;

      metricsToInsert.push({
        store_id: storeId,
        date,
        cash_balance: cumulativeCash,
        daily_sales: dailySales,
        daily_costs: dailyCosts,
        daily_losses: dailyLosses,
        fixed_costs_monthly: 3000,
        inventory_value: 5000,
      });
    });

    if (metricsToInsert.length > 0) {
      await supabase.from('business_metrics').insert(metricsToInsert);
    }
  };

  const savePredictions = async (storeId: string, predictions: Prediction[]) => {
    const predictionsToSave = predictions.map(p => ({
      store_id: storeId,
      prediction_date: p.date,
      predicted_cash: p.predicted_cash,
      system_state: p.system_state,
      days_until_collapse: p.days_until_collapse,
    }));

    await supabase.from('business_predictions').delete().eq('store_id', storeId);
    await supabase.from('business_predictions').insert(predictionsToSave);
  };

  const saveRecommendations = async (storeId: string, recommendations: Recommendation[]) => {
    await supabase
      .from('business_recommendations')
      .update({ is_active: false })
      .eq('store_id', storeId);

    const recsToSave = recommendations.map(r => ({
      store_id: storeId,
      recommendation_type: r.type,
      priority: r.priority,
      message: r.message,
      impact_estimate: r.impact_estimate,
      is_active: true,
    }));

    if (recsToSave.length > 0) {
      await supabase.from('business_recommendations').insert(recsToSave);
    }
  };

  const getStateIcon = (state: string) => {
    switch (state) {
      case 'stable':
        return <TrendingUp className="w-5 h-5 text-green-600" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-yellow-600" />;
      case 'unstable':
        return <TrendingDown className="w-5 h-5 text-red-600" />;
      default:
        return <Activity className="w-5 h-5 text-gray-600" />;
    }
  };

  const getStateBadgeColor = (state: string) => {
    switch (state) {
      case 'stable':
        return 'bg-green-100 text-green-800';
      case 'warning':
        return 'bg-yellow-100 text-yellow-800';
      case 'unstable':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStateLabel = (state: string) => {
    switch (state) {
      case 'stable':
        return 'Estável';
      case 'warning':
        return 'Alerta';
      case 'unstable':
        return 'Instável';
      default:
        return 'Desconhecido';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'medium':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const formatDateForChart = (dateStr: string) => {
    const date = new Date(dateStr);
    if (predictionDays > 180) {
      return date.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
    } else if (predictionDays > 90) {
      return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
    } else {
      return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    }
  };

  const sampleRate = predictionDays > 365 ? Math.floor(predictionDays / 50) : predictionDays > 180 ? 7 : predictionDays > 90 ? 3 : 1;

  const chartData = [
    ...metrics.map((m, idx) => ({
      date: formatDateForChart(m.date),
      caixa: m.cash_balance,
      type: 'real' as const,
      show: idx % Math.max(1, Math.floor(metrics.length / 30)) === 0,
    })).filter(d => d.show),
    ...predictions.map((p, idx) => ({
      date: formatDateForChart(p.date),
      caixa: p.predicted_cash,
      type: 'prediction' as const,
      show: idx % sampleRate === 0,
    })).filter(d => d.show),
  ];

  const flowChartData = metrics.slice(-30).map(m => ({
    date: formatDateForChart(m.date),
    vendas: m.daily_sales,
    custos: m.daily_costs,
    perdas: m.daily_losses,
    liquido: m.daily_sales - m.daily_costs - m.daily_losses,
  }));

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (metrics.length === 0 && !loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Inteligência Financeira</h1>
            <p className="text-gray-600 mt-1">Análise física do seu negócio baseada em dados</p>
          </div>
        </div>

        <Card className="p-12 text-center">
          <Database className="w-20 h-20 mx-auto text-gray-400 mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Nenhum Dado Disponível</h2>
          <p className="text-gray-600 mb-6">
            Não há dados históricos para análise. Clique no botão abaixo para carregar dados de demonstração e ver o sistema em ação.
          </p>
          <Button onClick={loadMockData} className="flex items-center mx-auto">
            <Database className="w-5 h-5 mr-2" />
            Carregar Dados de Demonstração
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Inteligência Financeira</h1>
            <p className="text-gray-600 mt-1">Análise física do seu negócio baseada em dados</p>
          </div>
          <div className="flex items-center space-x-2">
            <select
              value={predictionDays}
              onChange={(e) => setPredictionDays(Number(e.target.value))}
              className="border rounded-lg px-4 py-2 text-sm font-medium"
            >
              <optgroup label="Curto Prazo">
                <option value={7}>7 dias</option>
                <option value={15}>15 dias</option>
                <option value={30}>30 dias (1 mês)</option>
                <option value={60}>60 dias (2 meses)</option>
                <option value={90}>90 dias (3 meses)</option>
                <option value={180}>180 dias (6 meses)</option>
              </optgroup>
              <optgroup label="Longo Prazo">
                <option value={365}>1 ano</option>
                <option value={730}>2 anos</option>
                <option value={1095}>3 anos</option>
                <option value={1460}>4 anos</option>
                <option value={1825}>5 anos</option>
                <option value={3650}>10 anos</option>
              </optgroup>
            </select>
            <Button onClick={loadMockData} variant="secondary" className="flex items-center">
              <Database className="w-4 h-4 mr-2" />
              Carregar Demo
            </Button>
            <Button onClick={loadBusinessIntelligence}>
              Atualizar
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Estado do Sistema</p>
                <div className={`mt-2 inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStateBadgeColor(systemState)}`}>
                  {getStateIcon(systemState)}
                  <span className="ml-2">{getStateLabel(systemState)}</span>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Score de Saúde</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{healthScore}</p>
                <p className="text-xs text-gray-500 mt-1">de 100</p>
              </div>
              <Target className={`w-12 h-12 ${healthScore >= 70 ? 'text-green-600' : healthScore >= 40 ? 'text-yellow-600' : 'text-red-600'}`} />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Caixa Atual</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                    metrics[metrics.length - 1]?.cash_balance || 0
                  )}
                </p>
              </div>
              <Activity className="w-12 h-12 text-blue-600" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Dias até Colapso</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {predictions[0]?.days_until_collapse !== null ? predictions[0]?.days_until_collapse : '∞'}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {predictions[0]?.days_until_collapse === null ? 'Sustentável' : 'dias'}
                </p>
              </div>
              {predictions[0]?.days_until_collapse === null ? (
                <TrendingUp className="w-12 h-12 text-green-600" />
              ) : (
                <AlertTriangle className="w-12 h-12 text-red-600" />
              )}
            </div>
          </Card>
        </div>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Evolução do Caixa</h2>
            <span className="text-sm text-gray-500">
              Projeção: {predictionDays >= 365 ? `${(predictionDays / 365).toFixed(0)} ${predictionDays >= 730 ? 'anos' : 'ano'}` : `${predictionDays} dias`}
            </span>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorCaixa" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                angle={predictionDays > 180 ? -45 : 0}
                textAnchor={predictionDays > 180 ? "end" : "middle"}
                height={predictionDays > 180 ? 80 : 30}
                interval="preserveStartEnd"
              />
              <YAxis />
              <Tooltip
                formatter={(value: number) =>
                  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
                }
              />
              <Legend />
              <Area
                type="monotone"
                dataKey="caixa"
                stroke="#3B82F6"
                fill="url(#colorCaixa)"
                name="Saldo em Caixa"
              />
            </AreaChart>
          </ResponsiveContainer>
          <div className="mt-4 flex items-center justify-center space-x-4 text-sm">
            <div className="flex items-center">
              <div className="w-3 h-3 bg-blue-600 rounded-full mr-2"></div>
              <span className="text-gray-600">Histórico Real</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 bg-blue-400 rounded-full mr-2"></div>
              <span className="text-gray-600">Previsão</span>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Fluxo Diário (últimos 30 dias)</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={flowChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip
                formatter={(value: number) =>
                  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
                }
              />
              <Legend />
              <Line type="monotone" dataKey="vendas" stroke="#10B981" name="Vendas" strokeWidth={2} />
              <Line type="monotone" dataKey="custos" stroke="#EF4444" name="Custos" strokeWidth={2} />
              <Line type="monotone" dataKey="perdas" stroke="#F59E0B" name="Perdas" strokeWidth={2} />
              <Line type="monotone" dataKey="liquido" stroke="#3B82F6" name="Fluxo Líquido" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {recommendations.length > 0 && (
          <Card className="p-6">
            <div className="flex items-center mb-4">
              <Lightbulb className="w-6 h-6 text-yellow-500 mr-2" />
              <h2 className="text-xl font-semibold text-gray-900">Recomendações Inteligentes</h2>
            </div>
            <div className="space-y-3">
              {recommendations.map((rec, idx) => (
                <div
                  key={idx}
                  className={`p-4 rounded-lg border-2 ${getPriorityColor(rec.priority)}`}
                >
                  <div className="flex items-start justify-between">
                    <p className="text-sm font-medium">{rec.message}</p>
                    {rec.impact_estimate > 0 && (
                      <span className="text-xs font-bold whitespace-nowrap ml-4">
                        +{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(rec.impact_estimate)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        <Card className="p-6">
          <div className="flex items-center mb-4">
            <Calculator className="w-6 h-6 text-blue-600 mr-2" />
            <h2 className="text-xl font-semibold text-gray-900">Simulador de Cenários</h2>
          </div>
          {metrics.length > 0 && (
            <BusinessSimulator metrics={metrics} predictionDays={predictionDays} />
          )}
        </Card>
    </div>
  );
}
