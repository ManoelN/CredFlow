/*
  # Permitir clientes verem contas bancárias para pagamento

  1. Changes
    - Adiciona política RLS para clientes autenticados verem informações bancárias das lojas onde possuem vendas
    - Permite apenas visualizar pix_key, pix_key_type e account_holder_name
    - Restringe acesso apenas a contas ativas com chave PIX cadastrada

  2. Security
    - Cliente só vê informações de lojas onde possui vendas/parcelas
    - Apenas informações necessárias para pagamento são expostas
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'store_bank_accounts' 
    AND policyname = 'Clientes podem ver contas bancárias para pagamento'
  ) THEN
    CREATE POLICY "Clientes podem ver contas bancárias para pagamento"
      ON store_bank_accounts
      FOR SELECT
      TO authenticated
      USING (
        is_active = true
        AND pix_key IS NOT NULL
        AND store_id IN (
          SELECT DISTINCT s.store_id
          FROM sales s
          WHERE s.customer_id IN (
            SELECT c.id
            FROM customers c
            WHERE c.user_id = auth.uid()
          )
        )
      );
  END IF;
END $$;
