import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import Button from './Button';
import Card, { CardContent } from './Card';
import Input from './Input';
import { CheckCircle, AlertCircle, ChevronLeft, ChevronRight, Save } from 'lucide-react';

interface CreditApplicationFormProps {
  storeId: string;
  customerId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

interface FormData {
  full_name: string;
  cpf: string;
  birth_date: string;
  mother_name: string;
  marital_status: string;
  phone: string;
  email: string;
  zip_code: string;
  address: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  residence_type: string;
  residence_time: string;
  employment_status: string;
  occupation: string;
  company_name: string;
  employment_time: string;
  monthly_income: string;
  reference1_name: string;
  reference1_phone: string;
  reference1_relationship: string;
  reference2_name: string;
  reference2_phone: string;
  reference2_relationship: string;
  purchase_amount: string;
  installments_count: string;
  requested_limit: string;
  authorized_credit_check: boolean;
  agreed_to_terms: boolean;
}

const INITIAL_FORM_DATA: FormData = {
  full_name: '',
  cpf: '',
  birth_date: '',
  mother_name: '',
  marital_status: '',
  phone: '',
  email: '',
  zip_code: '',
  address: '',
  number: '',
  complement: '',
  neighborhood: '',
  city: '',
  state: '',
  residence_type: '',
  residence_time: '',
  employment_status: '',
  occupation: '',
  company_name: '',
  employment_time: '',
  monthly_income: '',
  reference1_name: '',
  reference1_phone: '',
  reference1_relationship: '',
  reference2_name: '',
  reference2_phone: '',
  reference2_relationship: '',
  purchase_amount: '',
  installments_count: '',
  requested_limit: '',
  authorized_credit_check: false,
  agreed_to_terms: false,
};

export function CreditApplicationForm({ storeId, customerId, onSuccess, onCancel }: CreditApplicationFormProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<FormData>(INITIAL_FORM_DATA);
  const [loading, setLoading] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [autoSaveTimeout, setAutoSaveTimeout] = useState<NodeJS.Timeout | null>(null);

  const totalSteps = 6;

  useEffect(() => {
    if (customerId) {
      loadCustomerData();
    }
    loadDraft();
  }, [customerId, storeId]);

  useEffect(() => {
    if (autoSaveTimeout) {
      clearTimeout(autoSaveTimeout);
    }

    const timeout = setTimeout(() => {
      saveDraft();
    }, 2000);

    setAutoSaveTimeout(timeout);

    return () => {
      if (timeout) clearTimeout(timeout);
    };
  }, [formData]);

  const loadCustomerData = async () => {
    if (!customerId) return;

    const { data } = await supabase
      .from('customers')
      .select('*')
      .eq('id', customerId)
      .maybeSingle();

    if (data) {
      setFormData(prev => ({
        ...prev,
        full_name: data.name || '',
        cpf: data.cpf_cnpj || '',
        phone: data.phone || '',
        email: data.email || '',
        address: data.address || '',
        city: data.city || '',
        state: data.state || '',
        zip_code: data.zip_code || '',
      }));
    }
  };

  const loadDraft = async () => {
    const { data } = await supabase
      .from('credit_applications')
      .select('*')
      .eq('store_id', storeId)
      .eq('status', 'rascunho')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (data) {
      setDraftId(data.id);
      setFormData({
        full_name: data.full_name || '',
        cpf: data.cpf || '',
        birth_date: data.birth_date || '',
        mother_name: data.mother_name || '',
        marital_status: data.marital_status || '',
        phone: data.phone || '',
        email: data.email || '',
        zip_code: data.zip_code || '',
        address: data.address || '',
        number: data.number || '',
        complement: data.complement || '',
        neighborhood: data.neighborhood || '',
        city: data.city || '',
        state: data.state || '',
        residence_type: data.residence_type || '',
        residence_time: data.residence_time || '',
        employment_status: data.employment_status || '',
        occupation: data.occupation || '',
        company_name: data.company_name || '',
        employment_time: data.employment_time || '',
        monthly_income: data.monthly_income?.toString() || '',
        reference1_name: data.reference1_name || '',
        reference1_phone: data.reference1_phone || '',
        reference1_relationship: data.reference1_relationship || '',
        reference2_name: data.reference2_name || '',
        reference2_phone: data.reference2_phone || '',
        reference2_relationship: data.reference2_relationship || '',
        purchase_amount: data.purchase_amount?.toString() || '',
        installments_count: data.installments_count?.toString() || '',
        requested_limit: data.requested_limit?.toString() || '',
        authorized_credit_check: data.authorized_credit_check || false,
        agreed_to_terms: data.agreed_to_terms || false,
      });
    }
  };

  const saveDraft = async () => {
    if (!formData.full_name && !formData.cpf) return;

    try {
      const applicationData = {
        store_id: storeId,
        customer_id: customerId || null,
        status: 'rascunho',
        ...formData,
        monthly_income: formData.monthly_income ? parseFloat(formData.monthly_income) : null,
        purchase_amount: formData.purchase_amount ? parseFloat(formData.purchase_amount) : null,
        installments_count: formData.installments_count ? parseInt(formData.installments_count) : null,
        requested_limit: formData.requested_limit ? parseFloat(formData.requested_limit) : null,
      };

      if (draftId) {
        await supabase
          .from('credit_applications')
          .update(applicationData)
          .eq('id', draftId);
      } else {
        const { data } = await supabase
          .from('credit_applications')
          .insert(applicationData)
          .select()
          .single();

        if (data) {
          setDraftId(data.id);
        }
      }
    } catch (error) {
      console.error('Error saving draft:', error);
    }
  };

  const handleInputChange = (field: keyof FormData, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 1:
        return !!(formData.full_name && formData.cpf && formData.birth_date && formData.mother_name && formData.marital_status && formData.phone);
      case 2:
        return !!(formData.zip_code && formData.address && formData.number && formData.neighborhood && formData.city && formData.state && formData.residence_type && formData.residence_time);
      case 3:
        return !!(formData.employment_status && formData.employment_time && formData.monthly_income);
      case 4:
        return !!(formData.reference1_name && formData.reference1_phone && formData.reference1_relationship);
      case 5:
        return !!(formData.purchase_amount && formData.installments_count && formData.requested_limit);
      case 6:
        return !!(formData.authorized_credit_check && formData.agreed_to_terms);
      default:
        return true;
    }
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, totalSteps));
    } else {
      alert('Por favor, preencha todos os campos obrigatórios antes de continuar.');
    }
  };

  const handlePrevious = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const calculateScore = () => {
    const monthlyIncome = parseFloat(formData.monthly_income) || 0;
    const purchaseAmount = parseFloat(formData.purchase_amount) || 0;
    const installmentsCount = parseInt(formData.installments_count) || 1;
    const installmentAmount = purchaseAmount / installmentsCount;

    let score = 0;
    const incomeRatio = monthlyIncome / installmentAmount;

    if (incomeRatio >= 3) score += 40;
    else if (incomeRatio >= 2) score += 20;
    else if (incomeRatio >= 1.5) score += 10;

    if (formData.employment_time === 'mais_1_ano') score += 25;
    else if (formData.employment_time === '6_meses_a_1_ano') score += 15;
    else if (formData.employment_time === 'menos_6_meses') score += 5;

    if (formData.residence_time === 'mais_3_anos') score += 20;
    else if (formData.residence_time === '1_a_3_anos') score += 10;
    else if (formData.residence_time === 'menos_1_ano') score += 5;

    const employmentScores: Record<string, number> = {
      clt: 10,
      aposentado: 10,
      pensionista: 10,
      empresario: 8,
      autonomo: 5,
      desempregado: 0,
    };
    score += employmentScores[formData.employment_status] || 0;

    if (monthlyIncome >= 3000) score += 5;

    return score;
  };

  const handleSubmit = async () => {
    if (!validateStep(6)) {
      alert('Por favor, aceite os termos para continuar.');
      return;
    }

    setLoading(true);
    try {
      const score = calculateScore();
      const monthlyIncome = parseFloat(formData.monthly_income) || 0;
      const purchaseAmount = parseFloat(formData.purchase_amount) || 0;
      const installmentsCount = parseInt(formData.installments_count) || 1;
      const installmentAmount = purchaseAmount / installmentsCount;
      const incomeRatio = monthlyIncome / installmentAmount;

      let status = 'em_analise';
      let autoApproved = false;
      let approvedLimit = null;
      let rejectionReason = null;

      if (
        incomeRatio >= 3 &&
        formData.employment_time === 'mais_1_ano' &&
        score >= 70
      ) {
        status = 'aprovado';
        autoApproved = true;
        approvedLimit = parseFloat(formData.requested_limit);
      } else if (incomeRatio < 1.5 || score < 30) {
        status = 'reprovado';
        rejectionReason = 'Renda insuficiente ou score muito baixo.';
      }

      const applicationData = {
        store_id: storeId,
        customer_id: customerId || null,
        status,
        ...formData,
        monthly_income: parseFloat(formData.monthly_income),
        purchase_amount: parseFloat(formData.purchase_amount),
        installments_count: parseInt(formData.installments_count),
        installment_amount: installmentAmount,
        requested_limit: parseFloat(formData.requested_limit),
        approved_limit: approvedLimit,
        rejection_reason: rejectionReason,
        auto_approved: autoApproved,
        approval_score: score,
        analysis_date: new Date().toISOString(),
      };

      if (draftId) {
        await supabase
          .from('credit_applications')
          .update(applicationData)
          .eq('id', draftId);
      } else {
        await supabase
          .from('credit_applications')
          .insert(applicationData);
      }

      alert(`Solicitação enviada! Status: ${status === 'aprovado' ? 'Aprovado automaticamente!' : status === 'reprovado' ? 'Reprovado' : 'Em análise'} (Score: ${score})`);
      if (onSuccess) onSuccess();
    } catch (error) {
      console.error('Error submitting application:', error);
      alert('Erro ao enviar solicitação');
    } finally {
      setLoading(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-gray-900 mb-4">📋 Dados Pessoais</h3>
            <Input
              label="Nome Completo *"
              value={formData.full_name}
              onChange={(e) => handleInputChange('full_name', e.target.value)}
              required
            />
            <Input
              label="CPF *"
              value={formData.cpf}
              onChange={(e) => handleInputChange('cpf', e.target.value)}
              maxLength={14}
              required
            />
            <Input
              label="Data de Nascimento *"
              type="date"
              value={formData.birth_date}
              onChange={(e) => handleInputChange('birth_date', e.target.value)}
              required
            />
            <Input
              label="Nome da Mãe *"
              value={formData.mother_name}
              onChange={(e) => handleInputChange('mother_name', e.target.value)}
              required
            />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Estado Civil *</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={formData.marital_status}
                onChange={(e) => handleInputChange('marital_status', e.target.value)}
                required
              >
                <option value="">Selecione...</option>
                <option value="solteiro">Solteiro(a)</option>
                <option value="casado">Casado(a)</option>
                <option value="uniao_estavel">União Estável</option>
                <option value="divorciado">Divorciado(a)</option>
                <option value="viuvo">Viúvo(a)</option>
              </select>
            </div>
            <Input
              label="Telefone / WhatsApp *"
              value={formData.phone}
              onChange={(e) => handleInputChange('phone', e.target.value)}
              required
            />
            <Input
              label="E-mail"
              type="email"
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
            />
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-gray-900 mb-4">🏠 Endereço</h3>
            <Input
              label="CEP *"
              value={formData.zip_code}
              onChange={(e) => handleInputChange('zip_code', e.target.value)}
              maxLength={9}
              required
            />
            <Input
              label="Endereço Completo *"
              value={formData.address}
              onChange={(e) => handleInputChange('address', e.target.value)}
              required
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Número *"
                value={formData.number}
                onChange={(e) => handleInputChange('number', e.target.value)}
                required
              />
              <Input
                label="Complemento"
                value={formData.complement}
                onChange={(e) => handleInputChange('complement', e.target.value)}
              />
            </div>
            <Input
              label="Bairro *"
              value={formData.neighborhood}
              onChange={(e) => handleInputChange('neighborhood', e.target.value)}
              required
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Cidade *"
                value={formData.city}
                onChange={(e) => handleInputChange('city', e.target.value)}
                required
              />
              <Input
                label="Estado *"
                value={formData.state}
                onChange={(e) => handleInputChange('state', e.target.value)}
                maxLength={2}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Residência *</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={formData.residence_type}
                onChange={(e) => handleInputChange('residence_type', e.target.value)}
                required
              >
                <option value="">Selecione...</option>
                <option value="propria">Própria</option>
                <option value="alugada">Alugada</option>
                <option value="financiada">Financiada</option>
                <option value="cedida">Cedida</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Tempo de Residência *</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={formData.residence_time}
                onChange={(e) => handleInputChange('residence_time', e.target.value)}
                required
              >
                <option value="">Selecione...</option>
                <option value="menos_1_ano">Menos de 1 ano</option>
                <option value="1_a_3_anos">1 a 3 anos</option>
                <option value="mais_3_anos">Mais de 3 anos</option>
              </select>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-gray-900 mb-4">💼 Dados Profissionais e Renda</h3>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Situação Profissional *</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={formData.employment_status}
                onChange={(e) => handleInputChange('employment_status', e.target.value)}
                required
              >
                <option value="">Selecione...</option>
                <option value="clt">CLT</option>
                <option value="autonomo">Autônomo</option>
                <option value="empresario">Empresário</option>
                <option value="aposentado">Aposentado</option>
                <option value="pensionista">Pensionista</option>
                <option value="desempregado">Desempregado</option>
              </select>
            </div>
            <Input
              label="Profissão / Cargo"
              value={formData.occupation}
              onChange={(e) => handleInputChange('occupation', e.target.value)}
            />
            <Input
              label="Empresa onde trabalha"
              value={formData.company_name}
              onChange={(e) => handleInputChange('company_name', e.target.value)}
            />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Tempo no trabalho atual *</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={formData.employment_time}
                onChange={(e) => handleInputChange('employment_time', e.target.value)}
                required
              >
                <option value="">Selecione...</option>
                <option value="menos_6_meses">Menos de 6 meses</option>
                <option value="6_meses_a_1_ano">6 meses a 1 ano</option>
                <option value="mais_1_ano">Mais de 1 ano</option>
              </select>
            </div>
            <Input
              label="Renda Mensal (R$) *"
              type="number"
              step="0.01"
              value={formData.monthly_income}
              onChange={(e) => handleInputChange('monthly_income', e.target.value)}
              required
            />
          </div>
        );

      case 4:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-gray-900 mb-4">👥 Referências Pessoais</h3>
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm font-semibold text-blue-900 mb-1">Referência 1 *</p>
              <p className="text-xs text-blue-700 mb-3">Forneça uma pessoa de confiança para contato</p>
              <div className="space-y-3">
                <Input
                  label="Nome Completo *"
                  value={formData.reference1_name}
                  onChange={(e) => handleInputChange('reference1_name', e.target.value)}
                  required
                />
                <Input
                  label="Telefone *"
                  value={formData.reference1_phone}
                  onChange={(e) => handleInputChange('reference1_phone', e.target.value)}
                  required
                />
                <Input
                  label="Grau de Parentesco *"
                  value={formData.reference1_relationship}
                  onChange={(e) => handleInputChange('reference1_relationship', e.target.value)}
                  placeholder="Ex: Irmão, Amigo, Primo, etc"
                  required
                />
              </div>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
              <p className="text-sm font-semibold text-gray-900 mb-1">Referência 2 (Opcional)</p>
              <p className="text-xs text-gray-600 mb-3">Segunda referência pessoal</p>
              <div className="space-y-3">
                <Input
                  label="Nome Completo"
                  value={formData.reference2_name}
                  onChange={(e) => handleInputChange('reference2_name', e.target.value)}
                />
                <Input
                  label="Telefone"
                  value={formData.reference2_phone}
                  onChange={(e) => handleInputChange('reference2_phone', e.target.value)}
                />
                <Input
                  label="Grau de Parentesco"
                  value={formData.reference2_relationship}
                  onChange={(e) => handleInputChange('reference2_relationship', e.target.value)}
                  placeholder="Ex: Irmão, Amigo, Primo, etc"
                />
              </div>
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-gray-900 mb-4">💳 Dados do Crediário</h3>
            <Input
              label="Valor da Compra (R$) *"
              type="number"
              step="0.01"
              value={formData.purchase_amount}
              onChange={(e) => handleInputChange('purchase_amount', e.target.value)}
              required
            />
            <Input
              label="Quantidade de Parcelas *"
              type="number"
              min="1"
              value={formData.installments_count}
              onChange={(e) => handleInputChange('installments_count', e.target.value)}
              required
            />
            {formData.purchase_amount && formData.installments_count && (
              <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                <p className="text-sm text-green-900">
                  <strong>Valor da Parcela:</strong> R$ {(parseFloat(formData.purchase_amount) / parseInt(formData.installments_count)).toFixed(2)}
                </p>
              </div>
            )}
            <Input
              label="Limite de Crédito Solicitado (R$) *"
              type="number"
              step="0.01"
              value={formData.requested_limit}
              onChange={(e) => handleInputChange('requested_limit', e.target.value)}
              required
            />
          </div>
        );

      case 6:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-gray-900 mb-4">🔐 Termos e Autorização</h3>
            <div className="p-6 bg-gray-50 rounded-lg border border-gray-200 space-y-4">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  id="credit_check"
                  checked={formData.authorized_credit_check}
                  onChange={(e) => handleInputChange('authorized_credit_check', e.target.checked)}
                  className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="credit_check" className="text-sm text-gray-700">
                  <strong>Autorizo consulta aos órgãos de proteção ao crédito (SPC / Serasa) *</strong>
                  <p className="text-xs text-gray-600 mt-1">
                    Ao marcar esta opção, você autoriza a loja a consultar seu histórico de crédito para análise da sua solicitação.
                  </p>
                </label>
              </div>
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  id="terms"
                  checked={formData.agreed_to_terms}
                  onChange={(e) => handleInputChange('agreed_to_terms', e.target.checked)}
                  className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="terms" className="text-sm text-gray-700">
                  <strong>Concordo com os termos do crediário *</strong>
                  <p className="text-xs text-gray-600 mt-1">
                    Li e concordo com as condições de pagamento, juros e multas aplicáveis em caso de atraso.
                  </p>
                </label>
              </div>
            </div>
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div className="text-xs text-blue-800">
                  <p className="font-semibold mb-1">Sobre a análise automática:</p>
                  <p>
                    Sua solicitação será analisada automaticamente pelo sistema. Se você atender aos critérios
                    (renda ≥ 3x o valor da parcela, mais de 1 ano de trabalho, sem restrições), será aprovado instantaneamente.
                    Caso contrário, sua solicitação será enviada para análise manual pela loja.
                  </p>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Card>
      <CardContent>
        <div className="space-y-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Análise de Crédito</h2>
            <div className="flex items-center gap-2">
              <Save className="h-4 w-4 text-gray-400" />
              <span className="text-xs text-gray-500">Salvamento automático</span>
            </div>
          </div>

          <div className="flex items-center justify-between mb-8">
            {Array.from({ length: totalSteps }, (_, i) => i + 1).map((step) => (
              <div key={step} className="flex items-center flex-1">
                <div
                  className={`flex items-center justify-center w-10 h-10 rounded-full border-2 transition-colors ${
                    step < currentStep
                      ? 'bg-green-500 border-green-500 text-white'
                      : step === currentStep
                      ? 'bg-blue-500 border-blue-500 text-white'
                      : 'bg-white border-gray-300 text-gray-400'
                  }`}
                >
                  {step < currentStep ? <CheckCircle className="h-5 w-5" /> : step}
                </div>
                {step < totalSteps && (
                  <div
                    className={`flex-1 h-1 mx-2 transition-colors ${
                      step < currentStep ? 'bg-green-500' : 'bg-gray-300'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          <div className="min-h-[400px]">
            {renderStep()}
          </div>

          <div className="flex items-center justify-between pt-6 border-t border-gray-200">
            <div className="flex gap-2">
              {currentStep > 1 && (
                <Button
                  variant="secondary"
                  onClick={handlePrevious}
                  icon={<ChevronLeft className="h-4 w-4" />}
                >
                  Anterior
                </Button>
              )}
              <Button
                variant="secondary"
                onClick={onCancel}
              >
                Cancelar
              </Button>
            </div>

            <div className="flex gap-2">
              {currentStep < totalSteps ? (
                <Button
                  onClick={handleNext}
                  icon={<ChevronRight className="h-4 w-4" />}
                  iconPosition="right"
                >
                  Próximo
                </Button>
              ) : (
                <Button
                  onClick={handleSubmit}
                  disabled={loading || !validateStep(6)}
                  icon={<CheckCircle className="h-4 w-4" />}
                >
                  {loading ? 'Enviando...' : 'Enviar Solicitação'}
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
