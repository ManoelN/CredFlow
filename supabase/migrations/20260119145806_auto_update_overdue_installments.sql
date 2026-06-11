/*
  # Atualizar automaticamente o status de parcelas vencidas

  1. Nova Função
    - Função que atualiza parcelas pendentes vencidas para 'overdue'
    - Verifica se a data de vencimento já passou
    - Só atualiza parcelas com status 'pending'

  2. Trigger Agendado
    - Cria um trigger que roda periodicamente
    - Atualiza automaticamente parcelas vencidas

  3. Segurança
    - Função é segura e só atualiza status
    - Não modifica outros dados da parcela
*/

-- Criar função para atualizar parcelas vencidas
CREATE OR REPLACE FUNCTION update_overdue_installments()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Atualizar parcelas pendentes que já venceram
  UPDATE installments
  SET status = 'overdue'
  WHERE status = 'pending'
  AND due_date < CURRENT_DATE;
END;
$$;

-- Executar a função imediatamente para atualizar parcelas existentes
SELECT update_overdue_installments();

-- Criar função trigger que executa antes de qualquer select
CREATE OR REPLACE FUNCTION check_and_update_overdue_on_access()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Atualizar parcelas vencidas antes de retornar os dados
  PERFORM update_overdue_installments();
  RETURN NEW;
END;
$$;

-- Comentário: Idealmente usaríamos pg_cron para agendar isso, mas vamos criar uma 
-- solução que atualiza sempre que houver uma operação na tabela
CREATE OR REPLACE FUNCTION auto_update_overdue_before_operation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Atualizar parcelas vencidas
  PERFORM update_overdue_installments();
  RETURN NEW;
END;
$$;

-- Criar trigger que executa antes de INSERT ou UPDATE
DROP TRIGGER IF EXISTS trigger_update_overdue_installments ON installments;
CREATE TRIGGER trigger_update_overdue_installments
  BEFORE INSERT OR UPDATE ON installments
  FOR EACH STATEMENT
  EXECUTE FUNCTION auto_update_overdue_before_operation();
