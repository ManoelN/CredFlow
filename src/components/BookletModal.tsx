import { useState } from 'react';
import { X, Printer, Download } from 'lucide-react';
import { Sale, Installment, Customer, Store } from '../types';
import InstallmentBooklet from './InstallmentBooklet';
import { generateBookletPDF } from '../services/pdfGenerator';

interface BookletModalProps {
  isOpen: boolean;
  onClose: () => void;
  sale: Sale;
  customer: Customer;
  installments: Installment[];
  store: Store;
}

export default function BookletModal({ isOpen, onClose, sale, customer, installments, store }: BookletModalProps) {
  const [generatingPDF, setGeneratingPDF] = useState(false);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    setGeneratingPDF(true);
    try {
      await generateBookletPDF({
        sale,
        customer,
        installments,
        store,
      });
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Erro ao gerar PDF. Tente novamente.');
    } finally {
      setGeneratingPDF(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-lg w-full max-w-6xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b no-print">
          <h2 className="text-xl font-semibold text-gray-900">Carnê de Pagamento</h2>
          <div className="flex gap-2">
            <button
              onClick={handleDownloadPDF}
              disabled={generatingPDF}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Download className="w-4 h-4" />
              {generatingPDF ? 'Gerando PDF...' : 'Baixar PDF'}
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Printer className="w-4 h-4" />
              Imprimir
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <InstallmentBooklet sale={sale} customer={customer} installments={installments} store={store} />
        </div>
      </div>
    </div>
  );
}
