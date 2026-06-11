import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Customer, Sale, Installment, Payment, CustomerScore, Insight, Recommendation, CashFlowPrediction } from '../types';
import { IntelligenceService, CustomerLifetimeValue, PortfolioHealth, SeasonalityAnalysis, DefaultPrediction, PaymentBehavior } from '../services/intelligence';
import { AIAdvisorService, AIPortfolioAnalysis } from '../services/aiAdvisor';
import { analyzeCustomerData } from '../services/geminiService';
import Card, { CardHeader, CardContent } from '../components/Card';
import InsightCard from '../components/InsightCard';
import ScoreBadge from '../components/ScoreBadge';
import Modal from '../components/Modal';
import AIChat from '../components/AIChat';
import { Brain, TrendingUp, Users, AlertTriangle, Target, Calendar, Activity, DollarSign, Shield, Zap, Clock, Star, Sparkles } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

export default function Insights() {
  const { store } = useAuth();
  const [loading, setLoading] = useState(true);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [showAIModal, setShowAIModal] = useState(false);

  const [customerScores, setCustomerScores] = useState<CustomerScore[]>([]);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [cashFlowPrediction, setCashFlowPrediction] = useState<CashFlowPrediction | null>(null);
  const [clvAnalysis, setClvAnalysis] = useState<CustomerLifetimeValue[]>([]);
  const [portfolioHealth, setPortfolioHealth] = useState<PortfolioHealth | null>(null);
  const [seasonality, setSeasonality] = useState<SeasonalityAnalysis | null>(null);
  const [defaultPredictions, setDefaultPredictions] = useState<DefaultPrediction[]>([]);
  const [paymentBehavior, setPaymentBehavior] = useState<PaymentBehavior[]>([]);
  const [aiAnalysis, setAiAnalysis] = useState<AIPortfolioAnalysis | null>(null);
  const [geminiAnalysis, setGeminiAnalysis] = useState<string>('');
  const [loadingGemini, setLoadingGemini] = useState(false);
  const [showGeminiModal, setShowGeminiModal] = useState(false);

  useEffect(() => {
    if (store) {
      loadData();
    } else {
      setLoading(false);
    }
  }, [store]);

  const loadData = async () => {
    if (!store) return;

    try {
      const [customersRes, salesRes, installmentsRes, paymentsRes] = await Promise.all([
        supabase.from('customers').select('*').eq('store_id', store.id),
        supabase.from('sales').select('*').eq('store_id', store.id),
        supabase.from('installments').select('*').eq('store_id', store.id),
        supabase.from('payments').select('*').eq('store_id', store.id),
      ]);

      const customersData = customersRes.data || [];
      const salesData = salesRes.data || [];
      const installmentsData = installmentsRes.data || [];
      const paymentsData = paymentsRes.data || [];

      setCustomers(customersData);
      setSales(salesData);
      setInstallments(installmentsData);
      setPayments(paymentsData);

      const scores = customersData.map(customer =>
        IntelligenceService.calculateCustomerScore(customer, salesData, installmentsData, paymentsData)
      );
      setCustomerScores(scores);

      const generatedInsights = IntelligenceService.generateInsights(
        customersData,
        salesData,
        installmentsData,
        paymentsData,
        scores
      );
      setInsights(generatedInsights);

      const generatedRecommendations = IntelligenceService.generateRecommendations(
        customersData,
        installmentsData,
        scores
      );
      setRecommendations(generatedRecommendations);

      const prediction = IntelligenceService.predictCashFlow(installmentsData);
      setCashFlowPrediction(prediction);

      const clv = IntelligenceService.calculateCustomerLifetimeValue(
        customersData,
        salesData,
        installmentsData,
        scores
      );
      setClvAnalysis(clv);

      const health = IntelligenceService.calculatePortfolioHealth(
        customersData,
        salesData,
        installmentsData,
        paymentsData,
        scores
      );
      setPortfolioHealth(health);

      const seasonalityData = IntelligenceService.analyzeSeasonality(
        salesData,
        paymentsData
      );
      setSeasonality(seasonalityData);

      const predictions = IntelligenceService.predictDefaultRisk(
        customersData,
        installmentsData,
        scores
      );
      setDefaultPredictions(predictions);

      const behavior = IntelligenceService.analyzePaymentBehavior(
        customersData,
        installmentsData,
        paymentsData
      );
      setPaymentBehavior(behavior);

      if (health && scores.length > 0) {
        const aiAnalysisResult = AIAdvisorService.generatePortfolioAnalysis(
          health,
          scores,
          predictions,
          behavior,
          customersData,
          salesData,
          installmentsData,
          paymentsData
        );
        setAiAnalysis(aiAnalysisResult);
      }
    } catch (error) {
      console.error('Error loading intelligence data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const handleInsightAction = (insight: Insight) => {
    if (insight.id === 'high-risk-customers') {
      window.dispatchEvent(new CustomEvent('navigate', { detail: 'customers' }));
    }
  };

  const generateGeminiAnalysis = async () => {
    if (!portfolioHealth) return;

    setLoadingGemini(true);
    try {
      const totalRevenue = sales.reduce((sum, sale) => sum + sale.total_amount, 0);
      const overdueSales = sales.filter(sale => sale.status === 'overdue').length;
      const avgTicket = sales.length > 0 ? totalRevenue / sales.length : 0;

      const analysis = await analyzeCustomerData(
        customers.length,
        portfolioHealth.metrics.activeCustomers,
        totalRevenue,
        overdueSales,
        avgTicket,
        {
          stars: segmentCounts.star,
          cows: segmentCounts.cash_cow,
          questions: segmentCounts.question_mark,
          problems: segmentCounts.dog
        }
      );

      setGeminiAnalysis(analysis);
      setShowGeminiModal(true);
    } catch (error) {
      console.error('Error generating Gemini analysis:', error);
      alert('Erro ao gerar análise com IA. Tente novamente.');
    } finally {
      setLoadingGemini(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const highRiskCustomers = customerScores.filter(s => s.riskLevel === 'high');
  const mediumRiskCustomers = customerScores.filter(s => s.riskLevel === 'medium');
  const lowRiskCustomers = customerScores.filter(s => s.riskLevel === 'low');

  const avgScore = customerScores.length > 0
    ? customerScores.reduce((sum, s) => sum + s.score, 0) / customerScores.length
    : 0;

  const SEGMENT_COLORS = {
    star: '#10b981',
    cash_cow: '#3b82f6',
    question_mark: '#f59e0b',
    dog: '#ef4444',
  };

  const segmentCounts = {
    star: clvAnalysis.filter(c => c.segment === 'star').length,
    cash_cow: clvAnalysis.filter(c => c.segment === 'cash_cow').length,
    question_mark: clvAnalysis.filter(c => c.segment === 'question_mark').length,
    dog: clvAnalysis.filter(c => c.segment === 'dog').length,
  };

  const segmentData = [
    { name: 'Estrelas', value: segmentCounts.star, color: SEGMENT_COLORS.star },
    { name: 'Vacas Leiteiras', value: segmentCounts.cash_cow, color: SEGMENT_COLORS.cash_cow },
    { name: 'Pontos de Interrogação', value: segmentCounts.question_mark, color: SEGMENT_COLORS.question_mark },
    { name: 'Abacaxis', value: segmentCounts.dog, color: SEGMENT_COLORS.dog },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-3">
        <Brain className="h-8 w-8 text-blue-600" />
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Inteligência e Insights</h1>
          <p className="mt-1 text-gray-600">Análises avançadas e preditivas do seu negócio</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {aiAnalysis && (
          <button
            onClick={() => setShowAIModal(true)}
            className="w-full p-6 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 rounded-lg shadow-lg transition-all duration-200 transform hover:scale-[1.02] border-2 border-blue-500"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center text-left">
                <div className="p-3 bg-white bg-opacity-20 rounded-lg mr-4">
                  <Brain className="h-8 w-8 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white mb-1">Consultor IA - Análise Estratégica</h2>
                  <p className="text-blue-100 text-sm">
                    Análise baseada em regras inteligentes
                  </p>
                  {aiAnalysis.criticalAlerts.length > 0 && (
                    <div className="mt-2 inline-flex items-center px-3 py-1 bg-red-500 text-white text-xs font-bold rounded-full">
                      <AlertTriangle className="h-3 w-3 mr-1" />
                      {aiAnalysis.criticalAlerts.length} {aiAnalysis.criticalAlerts.length === 1 ? 'Alerta' : 'Alertas'}
                    </div>
                  )}
                </div>
              </div>
              <div className="text-white">
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </div>
          </button>
        )}

        <button
          onClick={generateGeminiAnalysis}
          disabled={loadingGemini || !portfolioHealth}
          className="w-full p-6 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 rounded-lg shadow-lg transition-all duration-200 transform hover:scale-[1.02] border-2 border-purple-500 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center text-left">
              <div className="p-3 bg-white bg-opacity-20 rounded-lg mr-4">
                <Sparkles className={`h-8 w-8 text-white ${loadingGemini ? 'animate-pulse' : ''}`} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white mb-1">
                  {loadingGemini ? 'Gerando Análise...' : 'Análise com IA Real (Gemini)'}
                </h2>
                <p className="text-purple-100 text-sm">
                  {loadingGemini ? 'Aguarde alguns segundos...' : 'Insights contextuais e personalizados'}
                </p>
              </div>
            </div>
            <div className="text-white">
              {loadingGemini ? (
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
              ) : (
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              )}
            </div>
          </div>
        </button>
      </div>

      <Modal
        isOpen={showGeminiModal}
        onClose={() => setShowGeminiModal(false)}
        title="Análise com IA Real - Gemini"
        size="xl"
      >
        <div className="prose max-w-none">
          <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-lg border-l-4 border-purple-500 mb-4">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="h-5 w-5 text-purple-600" />
              <h3 className="font-bold text-purple-900 m-0">Análise Personalizada</h3>
            </div>
            <p className="text-sm text-purple-700 m-0">
              Esta análise foi gerada pela IA Gemini do Google com base nos dados reais do seu negócio.
            </p>
          </div>
          <div className="whitespace-pre-wrap text-gray-700 leading-relaxed">
            {geminiAnalysis}
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showAIModal}
        onClose={() => setShowAIModal(false)}
        title="Consultor IA - Análise Estratégica"
        size="xl"
      >
        {aiAnalysis && (
          <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
            <div className="p-4 bg-blue-50 rounded-lg border-l-4 border-blue-600">
              <h3 className="font-bold text-gray-900 mb-2 flex items-center">
                <Activity className="h-5 w-5 mr-2 text-blue-600" />
                Avaliação Geral
              </h3>
              <p className="text-gray-700 leading-relaxed">{aiAnalysis.overallAssessment}</p>
            </div>

            {aiAnalysis.criticalAlerts.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-bold text-red-900 flex items-center text-lg">
                  <AlertTriangle className="h-5 w-5 mr-2" />
                  Alertas Críticos ({aiAnalysis.criticalAlerts.length})
                </h3>
                {aiAnalysis.criticalAlerts.map(alert => (
                  <div key={alert.id} className="p-4 bg-red-50 rounded-lg border-l-4 border-red-600">
                    <h4 className="font-bold text-red-900 mb-3">{alert.title}</h4>

                    <div className="space-y-3 text-sm">
                      <div>
                        <p className="font-semibold text-red-800">Situação:</p>
                        <p className="text-gray-700">{alert.situation}</p>
                      </div>

                      <div>
                        <p className="font-semibold text-red-800">Por quê:</p>
                        <p className="text-gray-700">{alert.reasoning}</p>
                      </div>

                      <div>
                        <p className="font-semibold text-red-800">Consequência:</p>
                        <p className="text-gray-700">{alert.consequence}</p>
                      </div>

                      <div>
                        <p className="font-semibold text-red-800 mb-2">Ações Recomendadas:</p>
                        <ul className="space-y-1 ml-4 list-disc">
                          {alert.recommendations.map((rec, idx) => (
                            <li key={idx} className="text-gray-700">{rec}</li>
                          ))}
                        </ul>
                      </div>

                      {alert.estimatedImpact && (
                        <div className="p-3 bg-white rounded border border-red-200">
                          <p className="font-semibold text-green-800">Impacto Estimado:</p>
                          <p className="text-gray-700">{alert.estimatedImpact}</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {aiAnalysis.actionPlan.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-bold text-orange-900 flex items-center text-lg">
                  <Target className="h-5 w-5 mr-2" />
                  Plano de Ação ({aiAnalysis.actionPlan.length})
                </h3>
                {aiAnalysis.actionPlan.map(action => (
                  <div key={action.id} className="p-4 bg-orange-50 rounded-lg border-l-4 border-orange-600">
                    <h4 className="font-bold text-orange-900 mb-3">{action.title}</h4>

                    <div className="space-y-3 text-sm">
                      <div>
                        <p className="font-semibold text-orange-800">Situação:</p>
                        <p className="text-gray-700">{action.situation}</p>
                      </div>

                      <div>
                        <p className="font-semibold text-orange-800">Por quê:</p>
                        <p className="text-gray-700">{action.reasoning}</p>
                      </div>

                      <div>
                        <p className="font-semibold text-orange-800 mb-2">Ações Recomendadas:</p>
                        <ul className="space-y-1 ml-4 list-disc">
                          {action.recommendations.map((rec, idx) => (
                            <li key={idx} className="text-gray-700">{rec}</li>
                          ))}
                        </ul>
                      </div>

                      {action.affectedCustomers && action.affectedCustomers.length > 0 && (
                        <div className="p-2 bg-white rounded border border-orange-200">
                          <p className="font-semibold text-sm text-gray-700">
                            Clientes: {action.affectedCustomers.join(', ')}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {aiAnalysis.opportunities.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-bold text-green-900 flex items-center text-lg">
                  <Zap className="h-5 w-5 mr-2" />
                  Oportunidades de Crescimento ({aiAnalysis.opportunities.length})
                </h3>
                {aiAnalysis.opportunities.map(opp => (
                  <div key={opp.id} className="p-4 bg-green-50 rounded-lg border-l-4 border-green-600">
                    <h4 className="font-bold text-green-900 mb-3">{opp.title}</h4>

                    <div className="space-y-3 text-sm">
                      <div>
                        <p className="font-semibold text-green-800">Oportunidade:</p>
                        <p className="text-gray-700">{opp.situation}</p>
                      </div>

                      <div>
                        <p className="font-semibold text-green-800 mb-2">Como aproveitar:</p>
                        <ul className="space-y-1 ml-4 list-disc">
                          {opp.recommendations.map((rec, idx) => (
                            <li key={idx} className="text-gray-700">{rec}</li>
                          ))}
                        </ul>
                      </div>

                      {opp.estimatedImpact && (
                        <div className="p-3 bg-white rounded border border-green-200">
                          <p className="font-semibold text-green-800">Potencial:</p>
                          <p className="text-gray-700">{opp.estimatedImpact}</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {aiAnalysis.prioritizedCustomers.length > 0 && (
              <div>
                <h3 className="font-bold text-gray-900 mb-3 flex items-center text-lg">
                  <Users className="h-5 w-5 mr-2" />
                  Clientes Prioritários para Ação
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {aiAnalysis.prioritizedCustomers.slice(0, 6).map(pc => (
                    <div key={pc.customerId} className={`p-3 rounded-lg border-l-4 ${
                      pc.priority === 'critical' ? 'bg-red-50 border-red-600' :
                      pc.priority === 'high' ? 'bg-orange-50 border-orange-600' :
                      'bg-yellow-50 border-yellow-600'
                    }`}>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="font-bold text-gray-900">{pc.customerName}</p>
                          <p className="text-xs text-gray-600 mt-1">{pc.reason}</p>
                          <p className="text-sm text-gray-700 mt-2 font-medium">{pc.suggestedAction}</p>
                        </div>
                        <div className="ml-3 text-right">
                          <p className={`text-xs font-bold uppercase ${
                            pc.priority === 'critical' ? 'text-red-700' :
                            pc.priority === 'high' ? 'text-orange-700' :
                            'text-yellow-700'
                          }`}>
                            {pc.priority === 'critical' ? 'Crítico' :
                             pc.priority === 'high' ? 'Alto' : 'Médio'}
                          </p>
                          <p className="text-sm font-bold text-gray-900 mt-1">
                            {formatCurrency(pc.potentialLoss)}
                          </p>
                          <p className="text-xs text-gray-600">risco</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {portfolioHealth && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-purple-600" />
              <div>
                <h3 className="text-xl font-bold text-gray-900">Chat com IA - Consultor de Negócios</h3>
                <p className="text-sm text-gray-600">Faça perguntas sobre seus clientes, estratégias e análises financeiras</p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <AIChat
              businessData={{
                totalCustomers: customers.length,
                totalRevenue: sales.reduce((sum, sale) => sum + sale.total_amount, 0),
                overdueSales: sales.filter(sale => sale.status === 'overdue').length,
                segments: {
                  stars: segmentCounts.star,
                  cows: segmentCounts.cash_cow,
                  questions: segmentCounts.question_mark,
                  problems: segmentCounts.dog
                }
              }}
            />
          </CardContent>
        </Card>
      )}

      {portfolioHealth && (
        <Card className={`border-2 ${
          portfolioHealth.healthLevel === 'excellent' ? 'border-green-300 bg-green-50' :
          portfolioHealth.healthLevel === 'good' ? 'border-blue-300 bg-blue-50' :
          portfolioHealth.healthLevel === 'warning' ? 'border-orange-300 bg-orange-50' :
          'border-red-300 bg-red-50'
        }`}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Activity className={`h-6 w-6 mr-2 ${
                  portfolioHealth.healthLevel === 'excellent' ? 'text-green-600' :
                  portfolioHealth.healthLevel === 'good' ? 'text-blue-600' :
                  portfolioHealth.healthLevel === 'warning' ? 'text-orange-600' :
                  'text-red-600'
                }`} />
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Score de Saúde do Portfólio</h3>
                  <p className="text-sm text-gray-600">Indicador geral da saúde financeira do seu negócio</p>
                </div>
              </div>
              <div className="text-center">
                <p className={`text-5xl font-bold ${
                  portfolioHealth.healthLevel === 'excellent' ? 'text-green-700' :
                  portfolioHealth.healthLevel === 'good' ? 'text-blue-700' :
                  portfolioHealth.healthLevel === 'warning' ? 'text-orange-700' :
                  'text-red-700'
                }`}>
                  {portfolioHealth.overallScore}
                </p>
                <p className={`text-sm font-medium mt-1 uppercase ${
                  portfolioHealth.healthLevel === 'excellent' ? 'text-green-600' :
                  portfolioHealth.healthLevel === 'good' ? 'text-blue-600' :
                  portfolioHealth.healthLevel === 'warning' ? 'text-orange-600' :
                  'text-red-600'
                }`}>
                  {portfolioHealth.healthLevel === 'excellent' ? 'Excelente' :
                   portfolioHealth.healthLevel === 'good' ? 'Bom' :
                   portfolioHealth.healthLevel === 'warning' ? 'Atenção' : 'Crítico'}
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-4">
              <div className="text-center p-3 bg-white rounded-lg border">
                <Shield className="h-5 w-5 text-blue-600 mx-auto mb-2" />
                <p className="text-sm font-medium text-gray-600">Diversificação</p>
                <p className="text-xl font-bold text-gray-900">{portfolioHealth.diversificationScore}%</p>
              </div>
              <div className="text-center p-3 bg-white rounded-lg border">
                <Target className="h-5 w-5 text-green-600 mx-auto mb-2" />
                <p className="text-sm font-medium text-gray-600">Eficiência</p>
                <p className="text-xl font-bold text-gray-900">{portfolioHealth.collectionEfficiency}%</p>
              </div>
              <div className="text-center p-3 bg-white rounded-lg border">
                <TrendingUp className="h-5 w-5 text-purple-600 mx-auto mb-2" />
                <p className="text-sm font-medium text-gray-600">Crescimento</p>
                <p className="text-xl font-bold text-gray-900">{portfolioHealth.growthRate > 0 ? '+' : ''}{portfolioHealth.growthRate}%</p>
              </div>
              <div className="text-center p-3 bg-white rounded-lg border">
                <AlertTriangle className="h-5 w-5 text-orange-600 mx-auto mb-2" />
                <p className="text-sm font-medium text-gray-600">Risco</p>
                <p className="text-xl font-bold text-gray-900">{portfolioHealth.riskConcentration}%</p>
              </div>
              <div className="text-center p-3 bg-white rounded-lg border">
                <Users className="h-5 w-5 text-indigo-600 mx-auto mb-2" />
                <p className="text-sm font-medium text-gray-600">Clientes Ativos</p>
                <p className="text-xl font-bold text-gray-900">{portfolioHealth.metrics.activeCustomers}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-green-200 bg-green-50">
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-800">Score Médio</p>
                <p className="mt-2 text-3xl font-bold text-green-900">{Math.round(avgScore)}</p>
              </div>
              <div className="p-3 bg-green-100 rounded-full">
                <Target className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <div className="text-center">
              <p className="text-sm font-medium text-gray-600">Baixo Risco</p>
              <p className="mt-2 text-2xl font-bold text-green-600">{lowRiskCustomers.length}</p>
              <p className="text-xs text-gray-500 mt-1">clientes</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <div className="text-center">
              <p className="text-sm font-medium text-gray-600">Médio Risco</p>
              <p className="mt-2 text-2xl font-bold text-orange-600">{mediumRiskCustomers.length}</p>
              <p className="text-xs text-gray-500 mt-1">clientes</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <div className="text-center">
              <p className="text-sm font-medium text-gray-600">Alto Risco</p>
              <p className="mt-2 text-2xl font-bold text-red-600">{highRiskCustomers.length}</p>
              <p className="text-xs text-gray-500 mt-1">clientes</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {cashFlowPrediction && (
        <Card>
          <CardHeader>
            <div className="flex items-center">
              <Calendar className="h-5 w-5 text-blue-600 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900">Previsão de Fluxo de Caixa</h3>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <p className="text-sm font-medium text-blue-800">Próximos 7 dias</p>
                <p className="mt-2 text-2xl font-bold text-blue-900">
                  {formatCurrency(cashFlowPrediction.next7Days)}
                </p>
              </div>
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <p className="text-sm font-medium text-blue-800">Próximos 15 dias</p>
                <p className="mt-2 text-2xl font-bold text-blue-900">
                  {formatCurrency(cashFlowPrediction.next15Days)}
                </p>
              </div>
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <p className="text-sm font-medium text-blue-800">Próximos 30 dias</p>
                <p className="mt-2 text-2xl font-bold text-blue-900">
                  {formatCurrency(cashFlowPrediction.next30Days)}
                </p>
              </div>
            </div>
            <div className="mt-4 p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-700">
                <strong>Acurácia da Previsão:</strong> {cashFlowPrediction.predictedVsRealized.accuracy.toFixed(1)}%
                {' '}(baseado nos últimos 30 dias)
              </p>
              <p className="text-xs text-gray-500 mt-1">
                As previsões são ajustadas automaticamente com base no histórico de recebimento.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {insights.length > 0 && (
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
            <AlertTriangle className="h-5 w-5 text-orange-600 mr-2" />
            Insights Automáticos
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {insights.map(insight => (
              <InsightCard
                key={insight.id}
                insight={insight}
                onAction={() => handleInsightAction(insight)}
              />
            ))}
          </div>
        </div>
      )}

      {recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center">
              <Target className="h-5 w-5 text-purple-600 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900">Recomendações</h3>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recommendations.map(rec => {
                const impactColors = {
                  high: 'border-l-red-500 bg-red-50',
                  medium: 'border-l-orange-500 bg-orange-50',
                  low: 'border-l-blue-500 bg-blue-50',
                };

                return (
                  <div
                    key={rec.id}
                    className={`border-l-4 p-4 ${impactColors[rec.impact]}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900">{rec.title}</h4>
                        <p className="text-sm text-gray-700 mt-1">{rec.description}</p>
                        <div className="flex items-center mt-2 space-x-3">
                          <span className="text-xs px-2 py-1 bg-gray-200 rounded">
                            {rec.category === 'risk' && 'Gestão de Risco'}
                            {rec.category === 'collection' && 'Cobrança'}
                            {rec.category === 'payment_terms' && 'Condições de Pagamento'}
                            {rec.category === 'operational' && 'Operacional'}
                          </span>
                          <span className={`text-xs font-medium ${
                            rec.impact === 'high' ? 'text-red-600' :
                            rec.impact === 'medium' ? 'text-orange-600' :
                            'text-blue-600'
                          }`}>
                            Impacto {rec.impact === 'high' ? 'Alto' : rec.impact === 'medium' ? 'Médio' : 'Baixo'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {clvAnalysis.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <div className="flex items-center">
                <Star className="h-5 w-5 text-yellow-600 mr-2" />
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Matriz de Segmentação CLV</h3>
                  <p className="text-sm text-gray-600">Customer Lifetime Value - Valor Vitalício do Cliente</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={segmentData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => `${entry.name}: ${entry.value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {segmentData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                  <p className="text-xs font-medium text-green-800">Estrelas</p>
                  <p className="text-sm text-green-600">Alto Valor + Baixo Risco</p>
                  <p className="text-lg font-bold text-green-900">{segmentCounts.star}</p>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <p className="text-xs font-medium text-blue-800">Vacas Leiteiras</p>
                  <p className="text-sm text-blue-600">Médio Valor + Baixo Risco</p>
                  <p className="text-lg font-bold text-blue-900">{segmentCounts.cash_cow}</p>
                </div>
                <div className="p-3 bg-orange-50 rounded-lg border border-orange-200">
                  <p className="text-xs font-medium text-orange-800">Pontos de Interrogação</p>
                  <p className="text-sm text-orange-600">Alto Valor + Alto Risco</p>
                  <p className="text-lg font-bold text-orange-900">{segmentCounts.question_mark}</p>
                </div>
                <div className="p-3 bg-red-50 rounded-lg border border-red-200">
                  <p className="text-xs font-medium text-red-800">Abacaxis</p>
                  <p className="text-sm text-red-600">Baixo Valor + Alto Risco</p>
                  <p className="text-lg font-bold text-red-900">{segmentCounts.dog}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center">
                <DollarSign className="h-5 w-5 text-green-600 mr-2" />
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Top 5 CLV</h3>
                  <p className="text-sm text-gray-600">Clientes com maior valor vitalício</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {clvAnalysis
                  .sort((a, b) => b.clv - a.clv)
                  .slice(0, 5)
                  .map(clv => {
                    const customer = customers.find(c => c.id === clv.customerId);
                    return (
                      <div key={clv.customerId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">{customer?.name}</p>
                          <p className="text-xs text-gray-600">
                            {clv.segment === 'star' && 'Estrela'}
                            {clv.segment === 'cash_cow' && 'Vaca Leiteira'}
                            {clv.segment === 'question_mark' && 'Ponto de Interrogação'}
                            {clv.segment === 'dog' && 'Abacaxi'}
                            {' • Frequência: '}
                            {clv.purchaseFrequency.toFixed(1)} compras/mês
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-green-700">{formatCurrency(clv.clv)}</p>
                          <p className="text-xs text-gray-500">CLV</p>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {defaultPredictions.length > 0 && (
        <Card className="border-red-200">
          <CardHeader className="bg-red-50">
            <div className="flex items-center">
              <Zap className="h-5 w-5 text-red-600 mr-2" />
              <div>
                <h3 className="text-lg font-semibold text-red-900">Análise Preditiva de Inadimplência</h3>
                <p className="text-sm text-red-700">Clientes com alta probabilidade de atraso nos próximos 30 dias</p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {defaultPredictions.slice(0, 5).map(pred => (
                <div key={pred.customerId} className="p-4 bg-red-50 rounded-lg border border-red-200">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900">{pred.customerName}</p>
                      <p className="text-sm text-red-700 mt-1">{pred.recommendedAction}</p>
                    </div>
                    <div className="text-center ml-4">
                      <div className={`text-2xl font-bold ${
                        pred.probabilityOfDefault >= 70 ? 'text-red-700' :
                        pred.probabilityOfDefault >= 50 ? 'text-orange-700' :
                        'text-yellow-700'
                      }`}>
                        {pred.probabilityOfDefault}%
                      </div>
                      <p className="text-xs text-gray-600">Risco</p>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {pred.riskFactors.map((factor, idx) => (
                      <span key={idx} className="text-xs px-2 py-1 bg-red-100 text-red-800 rounded">
                        {factor}
                      </span>
                    ))}
                  </div>
                  <p className="text-sm text-gray-700 mt-2">
                    <strong>Perda Estimada:</strong> {formatCurrency(pred.estimatedLoss)}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {seasonality && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <div className="flex items-center">
                <TrendingUp className="h-5 w-5 text-purple-600 mr-2" />
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Análise de Sazonalidade - Vendas</h3>
                  <p className="text-sm text-gray-600">Padrões de vendas por dia da semana</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={seasonality.salesByWeekday}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="weekday" />
                  <YAxis />
                  <RechartsTooltip />
                  <Bar dataKey="sales" fill="#8b5cf6" name="Vendas" />
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-4 p-3 bg-purple-50 rounded-lg">
                <p className="text-sm text-purple-900">
                  <strong>Melhor dia de vendas:</strong> {seasonality.bestSalesDay}
                </p>
                <p className="text-sm text-purple-700 mt-1">
                  Variação sazonal: {seasonality.seasonalTrends.avgVariation}%
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center">
                <DollarSign className="h-5 w-5 text-green-600 mr-2" />
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Análise de Sazonalidade - Pagamentos</h3>
                  <p className="text-sm text-gray-600">Padrões de recebimentos por dia da semana</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={seasonality.paymentsByWeekday}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="weekday" />
                  <YAxis />
                  <RechartsTooltip />
                  <Bar dataKey="payments" fill="#10b981" name="Pagamentos" />
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-4 p-3 bg-green-50 rounded-lg">
                <p className="text-sm text-green-900">
                  <strong>Melhor dia de recebimento:</strong> {seasonality.bestPaymentDay}
                </p>
                <p className="text-sm text-green-700 mt-1">
                  Otimize cobranças neste dia para melhor fluxo de caixa
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {paymentBehavior.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center">
              <Clock className="h-5 w-5 text-indigo-600 mr-2" />
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Análise de Comportamento de Pagamento</h3>
                <p className="text-sm text-gray-600">Padrões individuais de pagamento dos clientes</p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {paymentBehavior.slice(0, 6).map(behavior => (
                <div key={behavior.customerId} className={`p-4 rounded-lg border-2 ${
                  behavior.behaviorType === 'early_payer' ? 'bg-green-50 border-green-200' :
                  behavior.behaviorType === 'on_time' ? 'bg-blue-50 border-blue-200' :
                  behavior.behaviorType === 'late_payer' ? 'bg-red-50 border-red-200' :
                  'bg-orange-50 border-orange-200'
                }`}>
                  <p className="font-semibold text-gray-900">{behavior.customerName}</p>
                  <p className={`text-xs font-medium mt-1 uppercase ${
                    behavior.behaviorType === 'early_payer' ? 'text-green-700' :
                    behavior.behaviorType === 'on_time' ? 'text-blue-700' :
                    behavior.behaviorType === 'late_payer' ? 'text-red-700' :
                    'text-orange-700'
                  }`}>
                    {behavior.behaviorType === 'early_payer' && 'Pagador Antecipado'}
                    {behavior.behaviorType === 'on_time' && 'Pagador Pontual'}
                    {behavior.behaviorType === 'late_payer' && 'Pagador Atrasado'}
                    {behavior.behaviorType === 'inconsistent' && 'Inconsistente'}
                  </p>
                  <div className="mt-3 space-y-1">
                    <p className="text-sm text-gray-700">
                      <strong>Dia preferido:</strong> {behavior.preferredPaymentDay}
                    </p>
                    <p className="text-sm text-gray-700">
                      <strong>Média do mês:</strong> Dia {behavior.avgDayOfMonth}
                    </p>
                    <p className="text-sm text-gray-700">
                      <strong>Consistência:</strong> {behavior.paymentConsistency}%
                    </p>
                    <div className="flex gap-2 mt-2">
                      <span className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded">
                        {behavior.earlyPaymentRate}% antecipado
                      </span>
                      <span className="text-xs px-2 py-1 bg-red-100 text-red-800 rounded">
                        {behavior.latePaymentRate}% atrasado
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center">
            <Users className="h-5 w-5 text-blue-600 mr-2" />
            <h3 className="text-lg font-semibold text-gray-900">Top Clientes por Score</h3>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {customerScores
              .sort((a, b) => b.score - a.score)
              .slice(0, 10)
              .map(score => {
                const customer = customers.find(c => c.id === score.customerId);
                return (
                  <div key={score.customerId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{customer?.name}</p>
                      <p className="text-sm text-gray-600">
                        {score.latePayments} atrasos • {formatCurrency(score.totalPurchases)} em compras
                      </p>
                    </div>
                    <ScoreBadge score={score.score} size="sm" showLabel={false} />
                  </div>
                );
              })}
          </div>
        </CardContent>
      </Card>

      {highRiskCustomers.length > 0 && (
        <Card className="border-red-200">
          <CardHeader className="bg-red-50">
            <div className="flex items-center">
              <AlertTriangle className="h-5 w-5 text-red-600 mr-2" />
              <h3 className="text-lg font-semibold text-red-900">Clientes de Alto Risco</h3>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {highRiskCustomers.map(score => {
                const customer = customers.find(c => c.id === score.customerId);
                return (
                  <div key={score.customerId} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200">
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{customer?.name}</p>
                      <p className="text-sm text-red-600">
                        {score.latePayments} pagamentos atrasados •
                        Média de {Math.round(score.avgDaysLate)} dias de atraso
                      </p>
                    </div>
                    <ScoreBadge score={score.score} size="sm" />
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
