import { useState, useEffect } from 'react';
import { X, Copy, Check, Smartphone, QrCode as QrCodeIcon, AlertCircle } from 'lucide-react';
import QRCode from 'qrcode';
import Modal from './Modal';
import Button from './Button';
import { generatePixPayload } from '../services/pixQRCode';
import { supabase } from '../lib/supabase';

interface PixPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  installment: {
    id: string;
    installment_number: number;
    amount: number;
    due_date: string;
    sale: {
      store_id: string;
      store: {
        name: string;
      };
    };
  };
}

interface BankAccount {
  pix_key: string;
  pix_key_type: string;
  account_holder_name: string;
}

export default function PixPaymentModal({ isOpen, onClose, installment }: PixPaymentModalProps) {
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [pixPayload, setPixPayload] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [bankAccount, setBankAccount] = useState<BankAccount | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadPixData();
    }
  }, [isOpen]);

  const loadPixData = async () => {
    try {
      setLoading(true);
      setError('');

      if (!installment.sale?.store_id) {
        setError('Erro ao identificar a loja. Recarregue a página e tente novamente.');
        setLoading(false);
        return;
      }

      let { data: bankData, error: bankError } = await supabase
        .from('store_bank_accounts')
        .select('pix_key, pix_key_type, account_holder_name')
        .eq('store_id', installment.sale.store_id)
        .eq('is_active', true)
        .eq('is_default', true)
        .not('pix_key', 'is', null)
        .maybeSingle();

      if (bankError) {
        console.error('Erro ao buscar conta padrão:', bankError);
      }

      if (!bankData || !bankData.pix_key) {
        console.log('Conta padrão não encontrada, buscando qualquer conta com PIX...');

        const { data: anyPixAccount, error: anyPixError } = await supabase
          .from('store_bank_accounts')
          .select('pix_key, pix_key_type, account_holder_name')
          .eq('store_id', installment.sale.store_id)
          .eq('is_active', true)
          .not('pix_key', 'is', null)
          .limit(1)
          .maybeSingle();

        if (anyPixError) {
          console.error('Erro ao buscar qualquer conta PIX:', anyPixError);
          throw new Error(`Erro ao buscar dados bancários: ${anyPixError.message}`);
        }

        if (!anyPixAccount || !anyPixAccount.pix_key) {
          console.error('Nenhuma conta com PIX encontrada para store_id:', installment.sale.store_id);
          setError('Loja sem chave PIX cadastrada. Entre em contato com o vendedor.');
          setLoading(false);
          return;
        }

        bankData = anyPixAccount;
        console.log('Usando conta PIX encontrada:', anyPixAccount);
      }

      setBankAccount(bankData);

      console.log('=== DEBUG PIX ===');
      console.log('Chave PIX da loja:', bankData.pix_key);
      console.log('Tipo da chave:', bankData.pix_key_type);
      console.log('Titular:', bankData.account_holder_name);
      console.log('Valor:', installment.amount);
      console.log('Store ID:', installment.sale.store_id);

      if (!bankData.pix_key || bankData.pix_key.trim() === '') {
        setError('Chave PIX vazia ou inválida. Configure a chave PIX nas configurações de pagamento.');
        setLoading(false);
        return;
      }

      const payload = generatePixPayload({
        pixKey: bankData.pix_key,
        pixKeyType: bankData.pix_key_type,
        description: `Parc ${installment.installment_number}`,
        merchantName: bankData.account_holder_name,
        merchantCity: 'SAO PAULO',
        amount: installment.amount,
        txid: installment.id.substring(0, 25),
      });

      console.log('Payload PIX completo:', payload);
      console.log('Primeiros 100 caracteres:', payload.substring(0, 100));
      console.log('=== FIM DEBUG ===');

      setPixPayload(payload);

      const qrData = await QRCode.toDataURL(payload, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF',
        },
      });

      setQrCodeUrl(qrData);
      setLoading(false);
    } catch (err: any) {
      console.error('Erro ao gerar PIX:', err);
      setError(`Erro ao gerar código PIX: ${err.message}`);
      setLoading(false);
    }
  };

  const handleCopyPixCode = () => {
    if (pixPayload) {
      navigator.clipboard.writeText(pixPayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('pt-BR');
  };

  const getPixKeyTypeLabel = (type: string) => {
    const types: { [key: string]: string } = {
      cpf: 'CPF',
      cnpj: 'CNPJ',
      email: 'E-mail',
      phone: 'Telefone',
      random: 'Chave Aleatória',
    };
    return types[type] || type;
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Pagamento via PIX">
      <div className="space-y-6">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center text-center py-8">
            <AlertCircle className="w-16 h-16 text-red-500 mb-4" />
            <p className="text-red-600 font-medium">{error}</p>
          </div>
        ) : (
          <>
            <div className="bg-blue-50 border-2 border-blue-300 rounded-lg p-4 mb-4">
              <h3 className="text-sm font-semibold text-blue-900 mb-3 flex items-center">
                <AlertCircle className="w-4 h-4 mr-2" />
                Dados do Recebedor
              </h3>
              <div className="space-y-2 text-sm">
                {bankAccount && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-blue-700">Nome:</span>
                      <span className="font-semibold text-blue-900">{bankAccount.account_holder_name}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-blue-700">Tipo de Chave:</span>
                      <span className="font-medium text-blue-900">{getPixKeyTypeLabel(bankAccount.pix_key_type)}</span>
                    </div>
                    <div className="bg-white rounded p-2 border border-blue-200">
                      <div className="text-blue-700 text-xs mb-1">Chave PIX:</div>
                      <div className="font-mono text-sm font-bold text-blue-900 break-all">{bankAccount.pix_key}</div>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="border-b pb-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Detalhes do Pagamento</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Parcela:</span>
                  <span className="font-medium text-gray-900">{installment.installment_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Vencimento:</span>
                  <span className="font-medium text-gray-900">{formatDate(installment.due_date)}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t">
                  <span className="text-gray-900 font-semibold">Valor:</span>
                  <span className="text-2xl font-bold text-blue-600">
                    {formatCurrency(installment.amount)}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-center space-x-2 text-gray-700">
                <Smartphone className="w-5 h-5" />
                <h3 className="font-semibold">Escaneie o QR Code</h3>
              </div>

              <div className="flex justify-center">
                <div className="bg-white p-4 rounded-lg shadow-md border-2 border-gray-200">
                  {qrCodeUrl ? (
                    <img src={qrCodeUrl} alt="QR Code PIX" className="w-64 h-64" />
                  ) : (
                    <div className="w-64 h-64 flex items-center justify-center">
                      <QrCodeIcon className="w-32 h-32 text-gray-400" />
                    </div>
                  )}
                </div>
              </div>

              <div className="text-center text-sm text-gray-600 space-y-1">
                <p className="font-medium">Como pagar:</p>
                <p>1. Abra o app do seu banco</p>
                <p>2. Escolha pagar com PIX</p>
                <p>3. Escaneie o QR Code acima</p>
                <p>4. Confirme o pagamento</p>
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">
                Ou use PIX Copia e Cola
              </h3>
              {bankAccount && (
                <div className="space-y-3 mb-4">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-gray-600">Tipo de Chave:</span>
                      <p className="font-medium text-gray-900">
                        {getPixKeyTypeLabel(bankAccount.pix_key_type)}
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-600">Favorecido:</span>
                      <p className="font-medium text-gray-900">{bankAccount.account_holder_name}</p>
                    </div>
                  </div>
                </div>
              )}
              <div className="flex items-center space-x-2">
                <textarea
                  value={pixPayload}
                  readOnly
                  rows={3}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-xs font-mono resize-none"
                />
                <Button onClick={handleCopyPixCode} className="px-4 py-2 shrink-0">
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 mr-2" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 mr-2" />
                      Copiar
                    </>
                  )}
                </Button>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Copie o código acima e cole no app do seu banco na opção PIX Copia e Cola
              </p>
            </div>

            <div className="space-y-3">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-sm">
                <p className="font-semibold text-green-900 mb-2">Pagamento Instantâneo</p>
                <p className="text-green-800">
                  O pagamento será processado automaticamente e sua parcela será atualizada em instantes.
                </p>
              </div>

              {installment.amount < 1 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm">
                  <p className="font-semibold text-yellow-900 mb-2">Atenção</p>
                  <p className="text-yellow-800">
                    Valor da parcela muito baixo. Alguns bancos podem não aceitar valores abaixo de R$ 1,00.
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-end space-x-3">
              <Button variant="outline" onClick={onClose}>
                Fechar
              </Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
