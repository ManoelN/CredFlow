/*
  # Conceder permissões de execução para função de atualização

  1. Permissões
    - Permite que usuários autenticados executem a função
    - Permite que usuários anônimos também executem (para consistência)

  2. Segurança
    - A função já é SECURITY DEFINER, então é segura
    - Não expõe dados sensíveis
    - Apenas atualiza status baseado em data
*/

-- Conceder permissão de execução para todos os usuários autenticados
GRANT EXECUTE ON FUNCTION update_overdue_installments() TO authenticated;

-- Conceder permissão para usuários anônimos também (caso necessário)
GRANT EXECUTE ON FUNCTION update_overdue_installments() TO anon;
