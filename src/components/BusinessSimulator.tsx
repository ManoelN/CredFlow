import { useState } from 'react';
import { PhysicalBusinessModel, BusinessMetric, Simulation } from '../services/physicalModel';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { PlayCircle, RotateCcw, TrendingUp, TrendingDown, Users, Clock, DollarSign, Package, AlertCircle, Settings, Calculator } from 'lucide-react';
import Button from './Button';
import Card from './Card';
import Input from './Input';

interface BusinessSimulatorProps {
  metrics: BusinessMetric[];
  predictionDays: number;
}

interface OperationalParams {
  employees: number;
  averageSalary: number;
  workHoursPerDay: number;
  fixedCostsMonthly: number;
  averageSalePrice: number;
  dailySalesVolume: number;
  defaultRate: number;
  rentCost: number;
  utilitiesCost: number;
  marketingBudget: number;
}

export default function BusinessSimulator({ metrics, predictionDays }: BusinessSimulatorProps) {
  const [priceChange, setPriceChange] = useState(0);
  const [costChange, setCostChange] = useState(0);
  const [lossChange, setLossChange] = useState(0);
  const [simulation, setSimulation] = useState<Simulation | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const avgMetrics = metrics.length > 0 ? {
    dailySales: metrics.reduce((sum, m) => sum + m.daily_sales, 0) / metrics.length,
    dailyCosts: metrics.reduce((sum, m) => sum + m.daily_costs, 0) / metrics.length,
    dailyLosses: metrics.reduce((sum, m) => sum + m.daily_losses, 0) / metrics.length,
  } : { dailySales: 1500, dailyCosts: 600, dailyLosses: 150 };

  const [operationalParams, setOperationalParams] = useState<OperationalParams>({
    employees: 3,
    averageSalary: 2000,
    workHoursPerDay: 8,
    fixedCostsMonthly: avgMetrics.dailyCosts * 30,
    averageSalePrice: 50,
    dailySalesVolume: Math.round(avgMetrics.dailySales / 50),
    defaultRate: (avgMetrics.dailyLosses / avgMetrics.dailySales) * 100,
    rentCost: 3000,
    utilitiesCost: 800,
    marketingBudget: 1500,
  });

  const calculateImpactFromOperational = () => {
    const currentMonthlySalaryCost = operationalParams.employees * operationalParams.averageSalary;
    const avgMonthlyCosts = avgMetrics.dailyCosts * 30;

    const salaryImpact = ((currentMonthlySalaryCost / avgMonthlyCosts) - 1) * 100;

    const newDailySales = operationalParams.dailySalesVolume * operationalParams.averageSalePrice;
    const salesImpact = ((newDailySales / avgMetrics.dailySales) - 1) * 100;

    const lossImpact = operationalParams.defaultRate - ((avgMetrics.dailyLosses / avgMetrics.dailySales) * 100);

    const totalFixedCosts = operationalParams.rentCost + operationalParams.utilitiesCost + operationalParams.marketingBudget + currentMonthlySalaryCost;
    const currentFixedCosts = avgMonthlyCosts;
    const costImpactFromFixed = ((totalFixedCosts / currentFixedCosts) - 1) * 100;

    setPriceChange(Math.round(salesImpact));
    setCostChange(Math.round(costImpactFromFixed));
    setLossChange(Math.round(lossImpact));
  };

  const runSimulation = () => {
    const model = new PhysicalBusinessModel(metrics);
    const sim = model.simulateScenario(priceChange, costChange, lossChange, predictionDays);
    setSimulation(sim);
    setShowResults(true);
  };

  const resetSimulation = () => {
    setPriceChange(0);
    setCostChange(0);
    setLossChange(0);
    setSimulation(null);
    setShowResults(false);
  };

  const quickScenarios = [
    {
      name: 'Reduzir Perdas 50%',
      price: 0,
      cost: 0,
      loss: -50,
      color: 'bg-green-100 text-green-800 border-green-300',
    },
    {
      name: 'Aumentar Preço 10%',
      price: 10,
      cost: 0,
      loss: 0,
      color: 'bg-blue-100 text-blue-800 border-blue-300',
    },
    {
      name: 'Reduzir Custos 15%',
      price: 0,
      cost: -15,
      loss: 0,
      color: 'bg-purple-100 text-purple-800 border-purple-300',
    },
    {
      name: 'Cenário Combinado',
      price: 5,
      cost: -10,
      loss: -30,
      color: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    },
  ];

  const applyQuickScenario = (scenario: typeof quickScenarios[0]) => {
    setPriceChange(scenario.price);
    setCostChange(scenario.cost);
    setLossChange(scenario.loss);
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

  const model = new PhysicalBusinessModel(metrics);
  const originalPredictions = model.predictFuture(predictionDays);

  const sampleRate = predictionDays > 365 ? Math.floor(predictionDays / 50) : predictionDays > 180 ? 7 : predictionDays > 90 ? 3 : 1;

  const chartData = showResults && simulation
    ? [
        ...originalPredictions.map((p, idx) => ({
          date: formatDateForChart(p.date),
          original: p.predicted_cash,
          simulado: null,
          show: idx % sampleRate === 0,
        })).filter(d => d.show),
        ...simulation.predictions.map((p, idx) => ({
          date: formatDateForChart(p.date),
          original: originalPredictions[idx]?.predicted_cash || null,
          simulado: p.predicted_cash,
          show: idx % sampleRate === 0,
        })).filter(d => d.show),
      ]
    : originalPredictions.map((p, idx) => ({
        date: formatDateForChart(p.date),
        original: p.predicted_cash,
        simulado: null,
        show: idx % sampleRate === 0,
      })).filter(d => d.show);

  const monthlyPayroll = operationalParams.employees * operationalParams.averageSalary;
  const totalMonthlyFixedCosts = operationalParams.rentCost + operationalParams.utilitiesCost + operationalParams.marketingBudget + monthlyPayroll;
  const projectedMonthlySales = operationalParams.dailySalesVolume * operationalParams.averageSalePrice * 30;
  const projectedMonthlyLosses = (projectedMonthlySales * operationalParams.defaultRate) / 100;
  const projectedNetMonthly = projectedMonthlySales - totalMonthlyFixedCosts - projectedMonthlyLosses;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">Simulador de Cenários</h2>
        <Button
          onClick={() => setShowAdvanced(!showAdvanced)}
          variant="secondary"
          className="flex items-center text-sm"
        >
          <Settings className="w-4 h-4 mr-2" />
          {showAdvanced ? 'Modo Simples' : 'Modo Avançado'}
        </Button>
      </div>

      {showAdvanced ? (
        <>
          <Card className="p-6 bg-gradient-to-br from-blue-50 to-purple-50">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <Settings className="w-5 h-5 mr-2 text-blue-600" />
              Parâmetros Operacionais Personalizados
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div>
                <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                  <Users className="w-4 h-4 mr-2 text-blue-600" />
                  Número de Funcionários
                </label>
                <Input
                  type="number"
                  value={operationalParams.employees}
                  onChange={(e) => setOperationalParams({ ...operationalParams, employees: Number(e.target.value) })}
                  min="0"
                />
              </div>

              <div>
                <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                  <DollarSign className="w-4 h-4 mr-2 text-green-600" />
                  Salário Médio (R$)
                </label>
                <Input
                  type="number"
                  value={operationalParams.averageSalary}
                  onChange={(e) => setOperationalParams({ ...operationalParams, averageSalary: Number(e.target.value) })}
                  min="0"
                  step="100"
                />
              </div>

              <div>
                <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                  <Clock className="w-4 h-4 mr-2 text-purple-600" />
                  Horas/Dia por Funcionário
                </label>
                <Input
                  type="number"
                  value={operationalParams.workHoursPerDay}
                  onChange={(e) => setOperationalParams({ ...operationalParams, workHoursPerDay: Number(e.target.value) })}
                  min="1"
                  max="24"
                />
              </div>

              <div>
                <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                  <DollarSign className="w-4 h-4 mr-2 text-orange-600" />
                  Preço Médio de Venda (R$)
                </label>
                <Input
                  type="number"
                  value={operationalParams.averageSalePrice}
                  onChange={(e) => setOperationalParams({ ...operationalParams, averageSalePrice: Number(e.target.value) })}
                  min="0"
                  step="0.01"
                />
              </div>

              <div>
                <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                  <Package className="w-4 h-4 mr-2 text-teal-600" />
                  Volume de Vendas/Dia
                </label>
                <Input
                  type="number"
                  value={operationalParams.dailySalesVolume}
                  onChange={(e) => setOperationalParams({ ...operationalParams, dailySalesVolume: Number(e.target.value) })}
                  min="0"
                />
              </div>

              <div>
                <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                  <AlertCircle className="w-4 h-4 mr-2 text-red-600" />
                  Taxa de Inadimplência (%)
                </label>
                <Input
                  type="number"
                  value={operationalParams.defaultRate}
                  onChange={(e) => setOperationalParams({ ...operationalParams, defaultRate: Number(e.target.value) })}
                  min="0"
                  max="100"
                  step="0.1"
                />
              </div>

              <div>
                <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                  <DollarSign className="w-4 h-4 mr-2 text-gray-600" />
                  Custo de Aluguel (R$/mês)
                </label>
                <Input
                  type="number"
                  value={operationalParams.rentCost}
                  onChange={(e) => setOperationalParams({ ...operationalParams, rentCost: Number(e.target.value) })}
                  min="0"
                  step="100"
                />
              </div>

              <div>
                <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                  <DollarSign className="w-4 h-4 mr-2 text-yellow-600" />
                  Contas (água, luz, etc.) (R$/mês)
                </label>
                <Input
                  type="number"
                  value={operationalParams.utilitiesCost}
                  onChange={(e) => setOperationalParams({ ...operationalParams, utilitiesCost: Number(e.target.value) })}
                  min="0"
                  step="50"
                />
              </div>

              <div>
                <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                  <TrendingUp className="w-4 h-4 mr-2 text-pink-600" />
                  Orçamento Marketing (R$/mês)
                </label>
                <Input
                  type="number"
                  value={operationalParams.marketingBudget}
                  onChange={(e) => setOperationalParams({ ...operationalParams, marketingBudget: Number(e.target.value) })}
                  min="0"
                  step="100"
                />
              </div>
            </div>

            <div className="mt-6 p-4 bg-white rounded-lg border-2 border-blue-300">
              <h4 className="font-semibold text-gray-900 mb-3">Resumo Financeiro Projetado (Mensal)</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-gray-600">Folha de Pagamento</p>
                  <p className="font-bold text-gray-900">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(monthlyPayroll)}
                  </p>
                </div>
                <div>
                  <p className="text-gray-600">Custos Fixos Totais</p>
                  <p className="font-bold text-orange-600">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalMonthlyFixedCosts)}
                  </p>
                </div>
                <div>
                  <p className="text-gray-600">Receita Projetada</p>
                  <p className="font-bold text-green-600">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(projectedMonthlySales)}
                  </p>
                </div>
                <div>
                  <p className="text-gray-600">Lucro Líquido Projetado</p>
                  <p className={`font-bold ${projectedNetMonthly >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(projectedNetMonthly)}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <Button onClick={calculateImpactFromOperational} className="flex items-center">
                <Calculator className="w-4 h-4 mr-2" />
                Calcular Impacto nos Cenários
              </Button>
            </div>
          </Card>
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {quickScenarios.map((scenario, idx) => (
              <button
                key={idx}
                onClick={() => applyQuickScenario(scenario)}
                className={`p-3 rounded-lg border-2 text-sm font-medium transition-all hover:shadow-md ${scenario.color}`}
              >
                {scenario.name}
              </button>
            ))}
          </div>
        </>
      )}

      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Ajustes de Cenário</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Mudança no Preço (%)
            </label>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <input
                  type="range"
                  min="-30"
                  max="30"
                  step="1"
                  value={priceChange}
                  onChange={(e) => setPriceChange(Number(e.target.value))}
                  className="flex-1"
                />
                <span className={`text-lg font-bold w-16 text-center ${priceChange > 0 ? 'text-green-600' : priceChange < 0 ? 'text-red-600' : 'text-gray-600'}`}>
                  {priceChange > 0 ? '+' : ''}{priceChange}%
                </span>
              </div>
              <Input
                type="number"
                value={priceChange}
                onChange={(e) => setPriceChange(Number(e.target.value))}
                min="-100"
                max="100"
                placeholder="Digite o valor"
                className="text-center font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Mudança nos Custos (%)
            </label>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <input
                  type="range"
                  min="-30"
                  max="30"
                  step="1"
                  value={costChange}
                  onChange={(e) => setCostChange(Number(e.target.value))}
                  className="flex-1"
                />
                <span className={`text-lg font-bold w-16 text-center ${costChange > 0 ? 'text-red-600' : costChange < 0 ? 'text-green-600' : 'text-gray-600'}`}>
                  {costChange > 0 ? '+' : ''}{costChange}%
                </span>
              </div>
              <Input
                type="number"
                value={costChange}
                onChange={(e) => setCostChange(Number(e.target.value))}
                min="-100"
                max="100"
                placeholder="Digite o valor"
                className="text-center font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Mudança nas Perdas (%)
            </label>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <input
                  type="range"
                  min="-50"
                  max="50"
                  step="1"
                  value={lossChange}
                  onChange={(e) => setLossChange(Number(e.target.value))}
                  className="flex-1"
                />
                <span className={`text-lg font-bold w-16 text-center ${lossChange > 0 ? 'text-red-600' : lossChange < 0 ? 'text-green-600' : 'text-gray-600'}`}>
                  {lossChange > 0 ? '+' : ''}{lossChange}%
                </span>
              </div>
              <Input
                type="number"
                value={lossChange}
                onChange={(e) => setLossChange(Number(e.target.value))}
                min="-100"
                max="100"
                placeholder="Digite o valor"
                className="text-center font-semibold"
              />
            </div>
          </div>
        </div>
      </Card>

      <div className="flex space-x-3">
        <Button onClick={runSimulation} className="flex items-center">
          <PlayCircle className="w-4 h-4 mr-2" />
          Simular Cenário
        </Button>
        <Button onClick={resetSimulation} variant="secondary" className="flex items-center">
          <RotateCcw className="w-4 h-4 mr-2" />
          Resetar
        </Button>
      </div>

      {showResults && simulation && (
        <>
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-blue-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Resultado da Simulação: {simulation.name}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-lg p-4 shadow-sm">
                <p className="text-sm text-gray-600">Caixa Original</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                    simulation.impact_summary.original_final_cash
                  )}
                </p>
              </div>

              <div className="bg-white rounded-lg p-4 shadow-sm">
                <p className="text-sm text-gray-600">Caixa Simulado</p>
                <p className="text-2xl font-bold text-blue-600 mt-1">
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                    simulation.impact_summary.simulated_final_cash
                  )}
                </p>
              </div>

              <div className="bg-white rounded-lg p-4 shadow-sm">
                <p className="text-sm text-gray-600">Diferença</p>
                <div className="flex items-center mt-1">
                  {simulation.impact_summary.improvement > 0 ? (
                    <TrendingUp className="w-5 h-5 text-green-600 mr-1" />
                  ) : (
                    <TrendingDown className="w-5 h-5 text-red-600 mr-1" />
                  )}
                  <p className={`text-2xl font-bold ${simulation.impact_summary.improvement > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {simulation.impact_summary.improvement > 0 ? '+' : ''}
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                      simulation.impact_summary.improvement
                    )}
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-lg p-4 shadow-sm">
                <p className="text-sm text-gray-600">Melhoria</p>
                <p className={`text-2xl font-bold mt-1 ${simulation.impact_summary.improvement_percent > 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {simulation.impact_summary.improvement_percent > 0 ? '+' : ''}
                  {simulation.impact_summary.improvement_percent.toFixed(1)}%
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Comparação Visual</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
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
                <Line
                  type="monotone"
                  dataKey="original"
                  stroke="#94A3B8"
                  strokeWidth={2}
                  name="Cenário Original"
                  strokeDasharray="5 5"
                />
                <Line
                  type="monotone"
                  dataKey="simulado"
                  stroke="#3B82F6"
                  strokeWidth={3}
                  name="Cenário Simulado"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
