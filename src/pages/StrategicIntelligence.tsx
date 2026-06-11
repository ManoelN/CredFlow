import React, { useState, useEffect } from 'react';
import { TrendingUp, AlertTriangle, Target, Activity, Brain, Zap, Eye, Rocket, Shield } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Card } from '../components/Card';
import { Button } from '../components/Button';

interface MarketIntelligence {
  id: string;
  analysis_type: string;
  title: string;
  summary: string;
  confidence_score: number;
  impact_level: string;
  analyzed_at: string;
  full_analysis: any;
}

interface StrategicRecommendation {
  id: string;
  category: string;
  priority: string;
  title: string;
  description: string;
  expected_impact: string;
  action_items: string[];
  metrics: any;
  status: string;
  created_at: string;
}

interface MarketAlert {
  id: string;
  alert_type: string;
  severity: string;
  title: string;
  message: string;
  data: any;
  action_required: boolean;
  read_at: string | null;
  created_at: string;
}

interface AgentActivity {
  id: string;
  activity_type: string;
  description: string;
  status: string;
  processing_time_ms: number;
  created_at: string;
}

export default function StrategicIntelligence() {
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [storeId, setStoreId] = useState<string | null>(null);

  const [insights, setInsights] = useState<MarketIntelligence[]>([]);
  const [recommendations, setRecommendations] = useState<StrategicRecommendation[]>([]);
  const [alerts, setAlerts] = useState<MarketAlert[]>([]);
  const [activities, setActivities] = useState<AgentActivity[]>([]);

  const [selectedTab, setSelectedTab] = useState<'overview' | 'insights' | 'recommendations' | 'alerts' | 'activity'>('overview');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: storeData } = await supabase
        .from('stores')
        .select('id')
        .eq('owner_id', user.id)
        .single();

      if (storeData) {
        setStoreId(storeData.id);
        await Promise.all([
          loadInsights(storeData.id),
          loadRecommendations(storeData.id),
          loadAlerts(storeData.id),
          loadActivities(storeData.id),
        ]);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadInsights = async (storeId: string) => {
    const { data } = await supabase
      .from('market_intelligence')
      .select('*')
      .eq('store_id', storeId)
      .order('analyzed_at', { ascending: false })
      .limit(10);

    if (data) setInsights(data);
  };

  const loadRecommendations = async (storeId: string) => {
    const { data } = await supabase
      .from('strategic_recommendations')
      .select('*')
      .eq('store_id', storeId)
      .order('created_at', { ascending: false })
      .limit(10);

    if (data) setRecommendations(data);
  };

  const loadAlerts = async (storeId: string) => {
    const { data } = await supabase
      .from('market_alerts')
      .select('*')
      .eq('store_id', storeId)
      .order('created_at', { ascending: false })
      .limit(10);

    if (data) setAlerts(data);
  };

  const loadActivities = async (storeId: string) => {
    const { data } = await supabase
      .from('agent_activity_log')
      .select('*')
      .eq('store_id', storeId)
      .order('created_at', { ascending: false })
      .limit(15);

    if (data) setActivities(data);
  };

  const runAnalysis = async () => {
    if (!storeId) return;

    setAnalyzing(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/autonomous-market-analysis`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ store_id: storeId, force: true }),
        }
      );

      const result = await response.json();

      if (result.success) {
        await loadData();
        alert('Análise completa! Novos insights, recomendações e alertas foram gerados.');
      } else {
        alert('Erro ao executar análise: ' + result.error);
      }
    } catch (error) {
      console.error('Error running analysis:', error);
      alert('Erro ao executar análise');
    } finally {
      setAnalyzing(false);
    }
  };

  const markAlertAsRead = async (alertId: string) => {
    await supabase
      .from('market_alerts')
      .update({ read_at: new Date().toISOString() })
      .eq('id', alertId);

    if (storeId) loadAlerts(storeId);
  };

  const updateRecommendationStatus = async (recId: string, status: string) => {
    await supabase
      .from('strategic_recommendations')
      .update({ status })
      .eq('id', recId);

    if (storeId) loadRecommendations(storeId);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'text-red-600 bg-red-50';
      case 'high': return 'text-orange-600 bg-orange-50';
      case 'medium': return 'text-yellow-600 bg-yellow-50';
      case 'low': return 'text-green-600 bg-green-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-600 bg-red-50 border-red-200';
      case 'warning': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'info': return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'critical': return 'text-red-600';
      case 'high': return 'text-orange-600';
      case 'medium': return 'text-yellow-600';
      case 'low': return 'text-green-600';
      default: return 'text-gray-600';
    }
  };

  const unreadAlerts = alerts.filter(a => !a.read_at).length;
  const pendingRecommendations = recommendations.filter(r => r.status === 'pending').length;
  const lastActivity = activities[0];

  if (loading) {
    return (
      <div className="p-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Activity className="h-12 w-12 text-blue-600 mx-auto mb-4 animate-pulse" />
            <p className="text-gray-600">Carregando inteligência estratégica...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Eye className="h-8 w-8 text-blue-600" />
              <h1 className="text-3xl font-bold text-gray-900">Inteligência Estratégica</h1>
            </div>
            <p className="text-gray-600">
              Visão completa do seu negócio com análise autônoma de mercado, tendências e recomendações estratégicas
            </p>
          </div>
          <Button
            onClick={runAnalysis}
            disabled={analyzing}
            className="flex items-center gap-2"
          >
            {analyzing ? (
              <>
                <Activity className="h-5 w-5 animate-spin" />
                Analisando...
              </>
            ) : (
              <>
                <Brain className="h-5 w-5" />
                Executar Análise Completa
              </>
            )}
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm mb-1">Insights de Mercado</p>
                <p className="text-3xl font-bold">{insights.length}</p>
              </div>
              <TrendingUp className="h-10 w-10 text-blue-200" />
            </div>
          </Card>

          <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm mb-1">Recomendações</p>
                <p className="text-3xl font-bold">{recommendations.length}</p>
                {pendingRecommendations > 0 && (
                  <p className="text-xs text-purple-200 mt-1">{pendingRecommendations} pendentes</p>
                )}
              </div>
              <Target className="h-10 w-10 text-purple-200" />
            </div>
          </Card>

          <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-100 text-sm mb-1">Alertas Ativos</p>
                <p className="text-3xl font-bold">{alerts.length}</p>
                {unreadAlerts > 0 && (
                  <p className="text-xs text-orange-200 mt-1">{unreadAlerts} não lidos</p>
                )}
              </div>
              <AlertTriangle className="h-10 w-10 text-orange-200" />
            </div>
          </Card>

          <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm mb-1">Agente IA</p>
                <p className="text-lg font-bold">Ativo</p>
                {lastActivity && (
                  <p className="text-xs text-green-200 mt-1">
                    Última análise: {new Date(lastActivity.created_at).toLocaleDateString()}
                  </p>
                )}
              </div>
              <Brain className="h-10 w-10 text-green-200" />
            </div>
          </Card>
        </div>

        <div className="mb-6 border-b border-gray-200">
          <div className="flex gap-6">
            {(['overview', 'insights', 'recommendations', 'alerts', 'activity'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setSelectedTab(tab)}
                className={`pb-3 px-1 border-b-2 transition-colors ${
                  selectedTab === tab
                    ? 'border-blue-600 text-blue-600 font-medium'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab === 'overview' && 'Visão Geral'}
                {tab === 'insights' && 'Insights de Mercado'}
                {tab === 'recommendations' && 'Recomendações'}
                {tab === 'alerts' && `Alertas ${unreadAlerts > 0 ? `(${unreadAlerts})` : ''}`}
                {tab === 'activity' && 'Atividade do Agente'}
              </button>
            ))}
          </div>
        </div>

        {selectedTab === 'overview' && (
          <div className="space-y-6">
            <Card>
              <div className="flex items-center gap-3 mb-4">
                <Rocket className="h-6 w-6 text-blue-600" />
                <h2 className="text-xl font-semibold">Principais Recomendações</h2>
              </div>
              <div className="space-y-3">
                {recommendations.slice(0, 3).map((rec) => (
                  <div key={rec.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${getPriorityColor(rec.priority)}`}>
                            {rec.priority.toUpperCase()}
                          </span>
                          <span className="text-xs text-gray-500">{rec.category}</span>
                        </div>
                        <h3 className="font-semibold text-gray-900">{rec.title}</h3>
                        <p className="text-sm text-gray-600 mt-1">{rec.description}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => updateRecommendationStatus(rec.id, 'in_progress')}
                      >
                        Iniciar Implementação
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <div className="flex items-center gap-3 mb-4">
                  <AlertTriangle className="h-6 w-6 text-orange-600" />
                  <h2 className="text-xl font-semibold">Alertas Recentes</h2>
                </div>
                <div className="space-y-2">
                  {alerts.slice(0, 4).map((alert) => (
                    <div
                      key={alert.id}
                      className={`border rounded-lg p-3 ${getSeverityColor(alert.severity)}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-medium text-sm">{alert.title}</h4>
                          <p className="text-xs mt-1 opacity-90">{alert.message}</p>
                        </div>
                        {!alert.read_at && (
                          <button
                            onClick={() => markAlertAsRead(alert.id)}
                            className="text-xs underline ml-2"
                          >
                            Marcar lido
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card>
                <div className="flex items-center gap-3 mb-4">
                  <TrendingUp className="h-6 w-6 text-green-600" />
                  <h2 className="text-xl font-semibold">Insights Recentes</h2>
                </div>
                <div className="space-y-2">
                  {insights.slice(0, 4).map((insight) => (
                    <div key={insight.id} className="border border-gray-200 rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs text-gray-500">{insight.analysis_type}</span>
                        <span className={`text-xs font-medium ${getImpactColor(insight.impact_level)}`}>
                          {insight.impact_level} impact
                        </span>
                      </div>
                      <h4 className="font-medium text-sm text-gray-900">{insight.title}</h4>
                      <p className="text-xs text-gray-600 mt-1">{insight.summary}</p>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        )}

        {selectedTab === 'insights' && (
          <div className="space-y-4">
            {insights.map((insight) => (
              <Card key={insight.id}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                        {insight.analysis_type}
                      </span>
                      <span className={`text-sm font-medium ${getImpactColor(insight.impact_level)}`}>
                        Impacto: {insight.impact_level}
                      </span>
                      <span className="text-xs text-gray-500">
                        Confiança: {insight.confidence_score}%
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">{insight.title}</h3>
                    <p className="text-gray-600 mt-2">{insight.summary}</p>
                  </div>
                </div>

                {insight.full_analysis?.key_insights && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <h4 className="font-medium text-sm text-gray-900 mb-2">Principais Insights:</h4>
                    <ul className="space-y-1">
                      {insight.full_analysis.key_insights.map((item: string, idx: number) => (
                        <li key={idx} className="text-sm text-gray-600 flex items-start gap-2">
                          <Zap className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {insight.full_analysis?.opportunities && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <h4 className="font-medium text-sm text-green-700 mb-2">Oportunidades:</h4>
                    <ul className="space-y-1">
                      {insight.full_analysis.opportunities.map((item: string, idx: number) => (
                        <li key={idx} className="text-sm text-gray-600 flex items-start gap-2">
                          <Target className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {insight.full_analysis?.threats && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <h4 className="font-medium text-sm text-red-700 mb-2">Ameaças:</h4>
                    <ul className="space-y-1">
                      {insight.full_analysis.threats.map((item: string, idx: number) => (
                        <li key={idx} className="text-sm text-gray-600 flex items-start gap-2">
                          <Shield className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mt-3 text-xs text-gray-500">
                  Analisado em: {new Date(insight.analyzed_at).toLocaleString()}
                </div>
              </Card>
            ))}
          </div>
        )}

        {selectedTab === 'recommendations' && (
          <div className="space-y-4">
            {recommendations.map((rec) => (
              <Card key={rec.id}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getPriorityColor(rec.priority)}`}>
                        {rec.priority.toUpperCase()}
                      </span>
                      <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                        {rec.category}
                      </span>
                      <span className={`px-2 py-1 rounded text-xs ${
                        rec.status === 'completed' ? 'bg-green-100 text-green-700' :
                        rec.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {rec.status}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">{rec.title}</h3>
                    <p className="text-gray-600 mt-2">{rec.description}</p>

                    <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm font-medium text-blue-900">Impacto Esperado:</p>
                      <p className="text-sm text-blue-800 mt-1">{rec.expected_impact}</p>
                    </div>
                  </div>
                </div>

                {rec.action_items && rec.action_items.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <h4 className="font-medium text-sm text-gray-900 mb-2">Plano de Ação:</h4>
                    <ul className="space-y-2">
                      {rec.action_items.map((item: string, idx: number) => (
                        <li key={idx} className="text-sm text-gray-600 flex items-start gap-2">
                          <div className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-medium flex-shrink-0 mt-0.5">
                            {idx + 1}
                          </div>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {rec.metrics && Object.keys(rec.metrics).length > 0 && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <h4 className="font-medium text-sm text-gray-900 mb-2">Métricas:</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {Object.entries(rec.metrics).map(([key, value]) => (
                        <div key={key} className="bg-gray-50 rounded p-2">
                          <p className="text-xs text-gray-600 capitalize">{key.replace(/_/g, ' ')}</p>
                          <p className="text-sm font-semibold text-gray-900 mt-1">
                            {typeof value === 'number' ? value.toLocaleString() : value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-4 flex gap-2">
                  {rec.status === 'pending' && (
                    <Button
                      size="sm"
                      onClick={() => updateRecommendationStatus(rec.id, 'in_progress')}
                    >
                      Iniciar Implementação
                    </Button>
                  )}
                  {rec.status === 'in_progress' && (
                    <Button
                      size="sm"
                      onClick={() => updateRecommendationStatus(rec.id, 'completed')}
                    >
                      Marcar como Concluída
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => updateRecommendationStatus(rec.id, 'dismissed')}
                  >
                    Descartar
                  </Button>
                </div>

                <div className="mt-3 text-xs text-gray-500">
                  Criada em: {new Date(rec.created_at).toLocaleString()}
                </div>
              </Card>
            ))}
          </div>
        )}

        {selectedTab === 'alerts' && (
          <div className="space-y-4">
            {alerts.map((alert) => (
              <Card key={alert.id} className={`border-l-4 ${getSeverityColor(alert.severity)}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getSeverityColor(alert.severity)}`}>
                        {alert.severity.toUpperCase()}
                      </span>
                      <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                        {alert.alert_type}
                      </span>
                      {alert.action_required && (
                        <span className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs font-medium">
                          AÇÃO NECESSÁRIA
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">{alert.title}</h3>
                    <p className="text-gray-600 mt-2">{alert.message}</p>

                    {alert.data && Object.keys(alert.data).length > 0 && (
                      <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                        <p className="text-xs font-medium text-gray-700 mb-2">Detalhes:</p>
                        <pre className="text-xs text-gray-600 whitespace-pre-wrap">
                          {JSON.stringify(alert.data, null, 2)}
                        </pre>
                      </div>
                    )}

                    <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
                      <span>Criado: {new Date(alert.created_at).toLocaleString()}</span>
                      {alert.read_at && <span>Lido: {new Date(alert.read_at).toLocaleString()}</span>}
                    </div>
                  </div>

                  {!alert.read_at && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => markAlertAsRead(alert.id)}
                    >
                      Marcar como Lido
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}

        {selectedTab === 'activity' && (
          <div className="space-y-3">
            {activities.map((activity) => (
              <Card key={activity.id} className="flex items-start gap-4">
                <div className={`p-2 rounded-lg ${
                  activity.status === 'success' ? 'bg-green-100' :
                  activity.status === 'failed' ? 'bg-red-100' :
                  'bg-yellow-100'
                }`}>
                  <Activity className={`h-5 w-5 ${
                    activity.status === 'success' ? 'text-green-600' :
                    activity.status === 'failed' ? 'text-red-600' :
                    'text-yellow-600'
                  }`} />
                </div>

                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs font-medium">
                      {activity.activity_type}
                    </span>
                    <span className={`px-2 py-1 rounded text-xs ${
                      activity.status === 'success' ? 'bg-green-100 text-green-700' :
                      activity.status === 'failed' ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {activity.status}
                    </span>
                  </div>

                  <p className="text-sm text-gray-900">{activity.description}</p>

                  <div className="mt-2 flex items-center gap-4 text-xs text-gray-500">
                    <span>{new Date(activity.created_at).toLocaleString()}</span>
                    {activity.processing_time_ms && (
                      <span>Tempo: {(activity.processing_time_ms / 1000).toFixed(2)}s</span>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
