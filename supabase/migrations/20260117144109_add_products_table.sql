/*
  # Criar Tabela de Produtos

  1. Nova Tabela
    - `products`
      - `id` (uuid, primary key)
      - `store_id` (uuid, foreign key para stores)
      - `name` (text) - Nome do produto
      - `description` (text) - Descrição do produto
      - `sku` (text) - Código/SKU do produto
      - `price` (decimal) - Preço de venda
      - `cost` (decimal) - Custo do produto
      - `stock_quantity` (integer) - Quantidade em estoque
      - `min_stock_level` (integer) - Nível mínimo de estoque para alerta
      - `category` (text) - Categoria do produto
      - `is_active` (boolean) - Se o produto está ativo
      - `image_url` (text) - URL da imagem do produto (opcional)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Índices
    - Índice em `store_id` para busca rápida
    - Índice em `sku` para busca por código
    - Índice em `name` para busca por nome

  3. Segurança
    - Habilitar RLS
    - Políticas para lojistas gerenciarem seus produtos
*/

-- Criar tabela de produtos
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text DEFAULT '',
  sku text,
  price decimal(10, 2) NOT NULL DEFAULT 0,
  cost decimal(10, 2) DEFAULT 0,
  stock_quantity integer NOT NULL DEFAULT 0,
  min_stock_level integer DEFAULT 0,
  category text DEFAULT '',
  is_active boolean DEFAULT true,
  image_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Criar índices
CREATE INDEX IF NOT EXISTS idx_products_store_id ON products(store_id);
CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);

-- Habilitar RLS
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Política: Lojistas podem ver seus próprios produtos
CREATE POLICY "Store owners can view own products"
  ON products
  FOR SELECT
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

-- Política: Lojistas podem inserir produtos
CREATE POLICY "Store owners can insert products"
  ON products
  FOR INSERT
  TO authenticated
  WITH CHECK (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

-- Política: Lojistas podem atualizar seus próprios produtos
CREATE POLICY "Store owners can update own products"
  ON products
  FOR UPDATE
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  )
  WITH CHECK (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

-- Política: Lojistas podem deletar seus próprios produtos
CREATE POLICY "Store owners can delete own products"
  ON products
  FOR DELETE
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

-- Adicionar coluna product_id na tabela sales (se não existir)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sales' AND column_name = 'product_id'
  ) THEN
    ALTER TABLE sales ADD COLUMN product_id uuid REFERENCES products(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_sales_product_id ON sales(product_id);
  END IF;
END $$;
