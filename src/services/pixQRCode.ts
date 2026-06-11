interface PixPayload {
  pixKey: string;
  pixKeyType?: string;
  description: string;
  merchantName: string;
  merchantCity: string;
  amount: number;
  txid?: string;
}

function removeAccents(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9\s]/g, '')
    .toUpperCase()
    .trim();
}

function cleanPixKey(key: string, keyType?: string): string {
  const trimmed = key.trim();

  if (keyType === 'cpf' || keyType === 'cnpj' || keyType === 'phone') {
    return trimmed.replace(/\D/g, '');
  }

  if (keyType === 'email') {
    return trimmed.toLowerCase();
  }

  return trimmed;
}

export function generatePixPayload({
  pixKey,
  pixKeyType,
  description,
  merchantName,
  merchantCity,
  amount,
  txid,
}: PixPayload): string {
  const ID_PAYLOAD_FORMAT_INDICATOR = '00';
  const ID_MERCHANT_ACCOUNT_INFORMATION = '26';
  const ID_MERCHANT_ACCOUNT_INFORMATION_GUI = '00';
  const ID_MERCHANT_ACCOUNT_INFORMATION_KEY = '01';
  const ID_MERCHANT_ACCOUNT_INFORMATION_DESCRIPTION = '02';
  const ID_MERCHANT_CATEGORY_CODE = '52';
  const ID_TRANSACTION_CURRENCY = '53';
  const ID_TRANSACTION_AMOUNT = '54';
  const ID_COUNTRY_CODE = '58';
  const ID_MERCHANT_NAME = '59';
  const ID_MERCHANT_CITY = '60';
  const ID_ADDITIONAL_DATA_FIELD_TEMPLATE = '62';
  const ID_ADDITIONAL_DATA_FIELD_TEMPLATE_TXID = '05';
  const ID_CRC16 = '63';

  const payload: { [key: string]: string } = {};

  payload[ID_PAYLOAD_FORMAT_INDICATOR] = '01';

  const formattedPixKey = cleanPixKey(pixKey, pixKeyType);
  console.log('Chave PIX original:', pixKey);
  console.log('Tipo de chave:', pixKeyType);
  console.log('Chave PIX limpa:', formattedPixKey);

  const merchantAccountInfo: { [key: string]: string } = {};
  merchantAccountInfo[ID_MERCHANT_ACCOUNT_INFORMATION_GUI] = 'br.gov.bcb.pix';
  merchantAccountInfo[ID_MERCHANT_ACCOUNT_INFORMATION_KEY] = formattedPixKey;

  if (description) {
    merchantAccountInfo[ID_MERCHANT_ACCOUNT_INFORMATION_DESCRIPTION] = removeAccents(description).substring(0, 25);
  }

  payload[ID_MERCHANT_ACCOUNT_INFORMATION] = serialize(merchantAccountInfo);
  payload[ID_MERCHANT_CATEGORY_CODE] = '0000';
  payload[ID_TRANSACTION_CURRENCY] = '986';

  const amountStr = String(Number(amount).toFixed(2));
  console.log('Valor formatado para PIX:', amountStr);
  payload[ID_TRANSACTION_AMOUNT] = amountStr;

  payload[ID_COUNTRY_CODE] = 'BR';
  payload[ID_MERCHANT_NAME] = removeAccents(merchantName).substring(0, 25);
  payload[ID_MERCHANT_CITY] = removeAccents(merchantCity).substring(0, 15);

  if (txid) {
    const additionalDataField: { [key: string]: string } = {};
    additionalDataField[ID_ADDITIONAL_DATA_FIELD_TEMPLATE_TXID] = txid.substring(0, 25);
    payload[ID_ADDITIONAL_DATA_FIELD_TEMPLATE] = serialize(additionalDataField);
  }

  const payloadStr = serialize(payload);
  const crc = crc16(payloadStr + ID_CRC16 + '04');

  return payloadStr + ID_CRC16 + '04' + crc;
}

function serialize(obj: { [key: string]: string }): string {
  return Object.keys(obj)
    .map((key) => {
      const value = obj[key];
      const size = String(value.length).padStart(2, '0');
      return key + size + value;
    })
    .join('');
}

function crc16(str: string): string {
  let crc = 0xffff;
  const polynomial = 0x1021;

  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ polynomial) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }

  return crc.toString(16).toUpperCase().padStart(4, '0');
}
