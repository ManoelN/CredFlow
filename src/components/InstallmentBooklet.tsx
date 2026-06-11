import { Sale, Installment, Customer, Store } from '../types';

interface InstallmentBookletProps {
  sale: Sale;
  customer: Customer;
  installments: Installment[];
  store: Store;
}

export default function InstallmentBooklet({ sale, customer, installments, store }: InstallmentBookletProps) {
  const sortedInstallments = [...installments].sort((a, b) => a.installment_number - b.installment_number);

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('pt-BR');
  };

  const formatCurrency = (value: number | string) => {
    const numValue = typeof value === 'string' ? parseFloat(value) : value;
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(numValue);
  };

  const calculateDailyInterest = (amount: number | string) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    const dailyRate = 0.0133;
    return numAmount * dailyRate;
  };

  const renderInstallmentCard = (installment: Installment, isDuplicate: boolean = false) => {
    const dailyInterest = calculateDailyInterest(installment.amount);
    const docCode = String(installment.installment_number).padStart(5, '0');

    return (
      <div key={`${installment.id}-${isDuplicate ? 'dup' : 'orig'}`} className="installment-card">
        <div className="card-header">
          <h3>{store.name.toUpperCase()}</h3>
          <p className="company-info">
            {store.address || 'Parintins - AM'} | Tel: {store.phone}
          </p>
        </div>

        <div className="card-body">
          <div className="info-row">
            <div className="info-item">
              <span className="label">Cliente:</span>
              <span className="value">{customer.name.toUpperCase()}</span>
            </div>
          </div>

          <div className="info-row">
            <div className="info-item">
              <span className="label">Emissão:</span>
              <span className="value">{formatDate(sale.created_at)}</span>
            </div>
            <div className="info-item">
              <span className="label">Parcela:</span>
              <span className="value">{installment.installment_number}/{sortedInstallments.length}</span>
            </div>
          </div>

          <div className="info-row">
            <div className="info-item">
              <span className="label">Vencimento:</span>
              <span className="value">{formatDate(installment.due_date)}</span>
            </div>
            <div className="info-item">
              <span className="label">Juros/Dia:</span>
              <span className="value">{formatCurrency(dailyInterest)}</span>
            </div>
          </div>

          <div className="bottom-row">
            <div className="bottom-col">
              <div className="doc-code-label">Código do Documento</div>
              <div className="doc-code-value">{docCode}</div>
            </div>
            <div className="bottom-col">
              <div className="amount-label">Valor do documento</div>
              <div className="amount-value">{formatCurrency(installment.amount)}</div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderPage = (pageInstallments: Installment[]) => {
    return (
      <div className="booklet-page">
        {pageInstallments.map(installment => (
          <div key={installment.id} className="booklet-row">
            <div className="booklet-col">
              {renderInstallmentCard(installment, false)}
            </div>
            <div className="booklet-col">
              {renderInstallmentCard(installment, true)}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const pages: Installment[][] = [];
  for (let i = 0; i < sortedInstallments.length; i += 2) {
    pages.push(sortedInstallments.slice(i, i + 2));
  }

  return (
    <div className="installment-booklet">
      <style>{`
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }

        @media print {
          @page {
            size: A4;
            margin: 10mm;
          }

          body * {
            visibility: hidden;
          }
          .installment-booklet, .installment-booklet * {
            visibility: visible;
          }
          .installment-booklet {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          .no-print {
            display: none !important;
          }
          .booklet-page {
            padding: 0;
            margin: 0;
            height: auto;
          }
          .booklet-row {
            margin-bottom: 8mm;
            page-break-inside: avoid;
          }
          .installment-card {
            break-inside: avoid;
            page-break-inside: avoid;
          }
        }

        .installment-booklet {
          background: white;
          font-family: Arial, sans-serif;
          position: relative;
        }

        .booklet-page {
          page-break-after: always;
          padding: 20px;
          position: relative;
          overflow: visible;
        }

        .booklet-page:last-child {
          page-break-after: auto;
        }

        .booklet-row {
          display: flex;
          gap: 20px;
          margin-bottom: 40px;
          clear: both;
          position: relative;
        }

        .booklet-row:last-child {
          margin-bottom: 0;
        }

        .booklet-col {
          flex: 1;
          max-width: 50%;
          position: relative;
        }

        .installment-card {
          border: 2px solid #000;
          padding: 16px;
          background: white;
          height: 300px;
          display: flex;
          flex-direction: column;
          position: relative;
          box-sizing: border-box;
        }

        .card-header {
          text-align: center;
          border-bottom: 2px solid #000;
          padding-bottom: 10px;
          margin-bottom: 12px;
        }

        .card-header h3 {
          margin: 0;
          font-size: 18px;
          font-weight: bold;
          color: #000;
          line-height: 1.2;
        }

        .company-info {
          margin: 5px 0 0 0;
          font-size: 11px;
          color: #000;
          line-height: 1.3;
        }

        .card-body {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .info-row {
          display: flex;
          gap: 14px;
        }

        .info-item {
          flex: 1;
          display: flex;
          border-bottom: 2px solid #000;
          padding-bottom: 3px;
          min-height: 22px;
          align-items: flex-end;
        }

        .info-item .label {
          font-size: 11px;
          font-weight: bold;
          color: #000;
          margin-right: 6px;
          white-space: nowrap;
        }

        .info-item .value {
          font-size: 11px;
          color: #000;
          flex: 1;
          line-height: 1.2;
        }

        .bottom-row {
          display: flex;
          gap: 14px;
          margin-top: auto;
          padding-top: 10px;
        }

        .bottom-col {
          flex: 1;
          text-align: center;
        }

        .doc-code-label,
        .amount-label {
          font-size: 10px;
          color: #000;
          margin-bottom: 6px;
          font-weight: 500;
        }

        .doc-code-value {
          font-size: 16px;
          font-weight: bold;
          color: #000;
          letter-spacing: 1px;
          border-bottom: 3px solid #000;
          padding-bottom: 5px;
          display: inline-block;
          min-width: 100px;
        }

        .amount-value {
          font-size: 20px;
          font-weight: bold;
          color: #000;
          border-bottom: 3px solid #000;
          padding-bottom: 5px;
          display: inline-block;
          min-width: 130px;
        }

        @media screen {
          .installment-booklet {
            max-width: 1200px;
            margin: 0 auto;
            padding: 20px;
          }
          .booklet-row {
            margin-bottom: 30px;
          }
        }
      `}</style>

      {pages.map((pageInstallments, index) => (
        <div key={index}>
          {renderPage(pageInstallments)}
        </div>
      ))}
    </div>
  );
}
