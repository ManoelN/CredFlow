/*
  # Adicionar Preferências de Notificação

  1. Alterações
    - Adiciona coluna `sms_notifications_enabled` na tabela `customers`
      - Tipo: boolean
      - Padrão: false
      - Permite que clientes optem por receber notificações via SMS/WhatsApp
    
  2. Notas
    - Campo opcional para o cliente ativar notificações
    - Por padrão, notificações desativadas
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'sms_notifications_enabled'
  ) THEN
    ALTER TABLE customers ADD COLUMN sms_notifications_enabled boolean DEFAULT false;
  END IF;
END $$;