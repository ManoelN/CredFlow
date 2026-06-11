import jsPDF from 'jspdf';
import QRCode from 'qrcode';
import JsBarcode from 'jsbarcode';
import type { Sale, Customer, Installment, Store } from '../types';

interface BookletData {
  sale: Sale;
  customer: Customer;
  installments: Installment[];
  store: Store;
}

const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('pt-BR');
};

const generateBarcode = (value: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    try {
      const canvas = document.createElement('canvas');
      JsBarcode(canvas, value, {
        format: 'CODE128',
        width: 2,
        height: 50,
        displayValue: true,
        fontSize: 12,
        margin: 5,
      });
      resolve(canvas.toDataURL('image/png'));
    } catch (error) {
      reject(error);
    }
  });
};

const generateQRCode = async (text: string): Promise<string> => {
  try {
    return await QRCode.toDataURL(text, {
      width: 150,
      margin: 1,
      color: {
        dark: '#000000',
        light: '#FFFFFF',
      },
    });
  } catch (error) {
    console.error('Error generating QR code:', error);
    return '';
  }
};

const generatePaymentCode = (installment: Installment, storeId: string): string => {
  const date = new Date(installment.due_date);
  const dateStr = date.toISOString().split('T')[0].replace(/-/g, '');
  const amount = installment.amount.toFixed(2).replace('.', '');
  return `${storeId.substring(0, 8)}${dateStr}${amount}${installment.installment_number}`.toUpperCase();
};

export const generateBookletPDF = async (data: BookletData): Promise<void> => {
  try {
    if (!data.sale || !data.customer || !data.store || !data.installments || data.installments.length === 0) {
      throw new Error('Dados incompletos para gerar o carnê');
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    let yPosition = margin;

    const addNewPage = () => {
      doc.addPage();
      yPosition = margin;
    };

    const checkPageBreak = (requiredSpace: number) => {
      if (yPosition + requiredSpace > pageHeight - margin) {
        addNewPage();
      }
    };

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('CARNÊ DE PAGAMENTO', pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 10;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100);
    doc.text(`Gerado em ${formatDate(new Date().toISOString())}`, pageWidth / 2, yPosition, { align: 'center' });
    yPosition += 15;

    doc.setDrawColor(200);
    doc.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 10;

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0);
    doc.text('DADOS DA LOJA', margin, yPosition);
    yPosition += 7;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`${data.store.name}`, margin, yPosition);
    yPosition += 5;
    if (data.store.phone) {
      doc.text(`Telefone: ${data.store.phone}`, margin, yPosition);
      yPosition += 5;
    }
    if (data.store.address) {
      doc.text(`Endereço: ${data.store.address}`, margin, yPosition);
      yPosition += 5;
    }
    if (data.store.cnpj) {
      doc.text(`CNPJ: ${data.store.cnpj}`, margin, yPosition);
      yPosition += 5;
    }
    yPosition += 5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('DADOS DO CLIENTE', margin, yPosition);
    yPosition += 7;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Nome: ${data.customer.name}`, margin, yPosition);
    yPosition += 5;
    doc.text(`Email: ${data.customer.email}`, margin, yPosition);
    yPosition += 5;
    doc.text(`Telefone: ${data.customer.phone}`, margin, yPosition);
    yPosition += 5;
    if (data.customer.cpf_cnpj) {
      doc.text(`CPF/CNPJ: ${data.customer.cpf_cnpj}`, margin, yPosition);
      yPosition += 5;
    }
    yPosition += 5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('DADOS DA COMPRA', margin, yPosition);
    yPosition += 7;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Descrição: ${data.sale.description || 'Compra'}`, margin, yPosition);
    yPosition += 5;
    doc.text(`Valor Total: ${formatCurrency(parseFloat(data.sale.total_amount.toString()))}`, margin, yPosition);
    yPosition += 5;
    doc.text(`Número de Parcelas: ${data.sale.installments_count}x`, margin, yPosition);
    yPosition += 5;
    doc.text(`Data da Compra: ${formatDate(data.sale.created_at)}`, margin, yPosition);
    yPosition += 10;

    doc.setDrawColor(200);
    doc.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 10;

    for (let i = 0; i < data.installments.length; i++) {
      const installment = data.installments[i];

      checkPageBreak(120);

      doc.setFillColor(240, 240, 240);
      doc.rect(margin, yPosition, pageWidth - 2 * margin, 8, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(0);
      doc.text(
        `PARCELA ${installment.installment_number} de ${data.sale.installments_count}`,
        margin + 3,
        yPosition + 6
      );

      const statusColors: Record<string, [number, number, number]> = {
        paid: [34, 197, 94],
        pending: [59, 130, 246],
        overdue: [239, 68, 68],
      };
      const statusLabels: Record<string, string> = {
        paid: 'PAGO',
        pending: 'PENDENTE',
        overdue: 'ATRASADO',
      };

      const color = statusColors[installment.status] || [100, 100, 100];
      doc.setTextColor(color[0], color[1], color[2]);
      doc.text(
        statusLabels[installment.status] || installment.status.toUpperCase(),
        pageWidth - margin - 3,
        yPosition + 6,
        { align: 'right' }
      );

      yPosition += 12;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(0);

      doc.text(`Vencimento: ${formatDate(installment.due_date)}`, margin + 5, yPosition);
      yPosition += 6;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text(`Valor: ${formatCurrency(installment.amount)}`, margin + 5, yPosition);
      yPosition += 8;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);

      try {
        const paymentCode = generatePaymentCode(installment, data.store.id);
        const barcodeImage = await generateBarcode(paymentCode);

        if (barcodeImage) {
          doc.addImage(barcodeImage, 'PNG', margin + 5, yPosition, 80, 20);
          yPosition += 22;

          doc.setFontSize(8);
          doc.setTextColor(100);
          doc.text('Código de Pagamento:', margin + 5, yPosition);
          yPosition += 4;
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9);
          doc.setTextColor(0);
          doc.text(paymentCode, margin + 5, yPosition);
          yPosition += 8;
        }

        const pixData = `PIX|${data.store.name}|${formatCurrency(installment.amount)}|${installment.id}`;
        const qrCodeImage = await generateQRCode(pixData);

        if (qrCodeImage) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(10);
          doc.text('QR Code PIX:', pageWidth - margin - 35, yPosition - 30);

          doc.addImage(qrCodeImage, 'PNG', pageWidth - margin - 35, yPosition - 25, 30, 30);

          doc.setFontSize(7);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(100);
          doc.text('Escaneie para', pageWidth - margin - 20, yPosition + 8, { align: 'center' });
          doc.text('pagar via PIX', pageWidth - margin - 20, yPosition + 11, { align: 'center' });
        }
      } catch (error) {
        console.error('Error generating barcode/QR code for installment:', installment.id, error);
      }

      yPosition += 5;

      doc.setDrawColor(200);
      doc.line(margin, yPosition, pageWidth - margin, yPosition);
      yPosition += 10;
    }

    checkPageBreak(30);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(100);
    doc.text(
      'Este carnê é um documento de controle. Para pagamentos, utilize os códigos de barras ou QR codes acima.',
      pageWidth / 2,
      yPosition,
      { align: 'center', maxWidth: pageWidth - 2 * margin }
    );
    yPosition += 10;
    doc.text(
      'Em caso de dúvidas, entre em contato com a loja.',
      pageWidth / 2,
      yPosition,
      { align: 'center' }
    );

    const fileName = `carne_${data.customer.name.replace(/\s+/g, '_')}_${new Date().getTime()}.pdf`;
    doc.save(fileName);
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw new Error('Erro ao gerar o arquivo PDF. Verifique os dados e tente novamente.');
  }
};
