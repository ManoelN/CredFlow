/*
  # Corrigir recursão infinita nas políticas RLS

  1. Alterações
    - Remove a política que causa recursão infinita
    - A política criada anteriormente fazia um JOIN com customers
    - Isso causava recursão: stores -> customers -> stores

  2. Segurança
    - Mantém as políticas originais para proprietários
*/

-- Remover a política que causa recursão
DROP POLICY IF EXISTS "Customers can view store through their sales" ON stores;
