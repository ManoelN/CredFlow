import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import Card, { CardHeader, CardContent } from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import Modal from '../components/Modal';
import {
  Package,
  Plus,
  Edit2,
  Trash2,
  Search,
  AlertTriangle,
  CheckCircle,
  XCircle,
  TrendingDown,
  Upload,
  Download,
  FileText
} from 'lucide-react';

interface Product {
  id?: string;
  store_id: string;
  name: string;
  description: string;
  sku: string;
  price: number;
  cost: number;
  stock_quantity: number;
  min_stock_level: number;
  category: string;
  is_active: boolean;
  image_url?: string;
}

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [storeId, setStoreId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showImportModal, setShowImportModal] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvPreview, setCsvPreview] = useState<Product[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);

  const [formData, setFormData] = useState<Product>({
    store_id: '',
    name: '',
    description: '',
    sku: '',
    price: 0,
    cost: 0,
    stock_quantity: 0,
    min_stock_level: 5,
    category: '',
    is_active: true,
  });

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    filterProducts();
  }, [searchTerm, categoryFilter, products]);

  const loadProducts = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: storeData } = await supabase
        .from('stores')
        .select('id')
        .eq('owner_id', user.id)
        .maybeSingle();

      if (!storeData) return;

      setStoreId(storeData.id);
      setFormData(prev => ({ ...prev, store_id: storeData.id }));

      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('store_id', storeData.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setProducts(data || []);
    } catch (error) {
      console.error('Error loading products:', error);
      alert('Erro ao carregar produtos');
    } finally {
      setLoading(false);
    }
  };

  const filterProducts = () => {
    let filtered = products;

    if (searchTerm) {
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.sku?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (categoryFilter !== 'all') {
      filtered = filtered.filter(p => p.category === categoryFilter);
    }

    setFilteredProducts(filtered);
  };

  const handleOpenModal = (product?: Product) => {
    if (product) {
      setEditingProduct(product);
      setFormData(product);
    } else {
      setEditingProduct(null);
      setFormData({
        store_id: storeId!,
        name: '',
        description: '',
        sku: '',
        price: 0,
        cost: 0,
        stock_quantity: 0,
        min_stock_level: 5,
        category: '',
        is_active: true,
      });
    }
    setShowModal(true);
  };

  const handleSaveProduct = async () => {
    try {
      if (!formData.name || formData.price <= 0) {
        alert('Preencha o nome e preço do produto');
        return;
      }

      if (editingProduct) {
        const { error } = await supabase
          .from('products')
          .update({
            ...formData,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingProduct.id);

        if (error) throw error;
        alert('Produto atualizado com sucesso!');
      } else {
        const { error } = await supabase
          .from('products')
          .insert([formData]);

        if (error) throw error;
        alert('Produto cadastrado com sucesso!');
      }

      setShowModal(false);
      await loadProducts();
    } catch (error) {
      console.error('Error saving product:', error);
      alert('Erro ao salvar produto');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Deseja realmente excluir este produto?')) return;

    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', id);

      if (error) throw error;

      alert('Produto excluído com sucesso!');
      await loadProducts();
    } catch (error) {
      console.error('Error deleting product:', error);
      alert('Erro ao excluir produto');
    }
  };

  const downloadCSVTemplate = () => {
    const headers = ['nome', 'descricao', 'sku', 'preco', 'custo', 'estoque', 'estoque_minimo', 'categoria'];
    const example = ['Camisa Polo', 'Camisa polo masculina', 'CAM-001', '89.90', '45.00', '100', '10', 'Roupas'];

    const csvContent = [
      headers.join(','),
      example.join(',')
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', 'template_produtos.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const parseCSV = (text: string): string[][] => {
    const lines = text.split('\n').filter(line => line.trim());
    return lines.map(line => {
      const values: string[] = [];
      let currentValue = '';
      let insideQuotes = false;

      for (let i = 0; i < line.length; i++) {
        const char = line[i];

        if (char === '"') {
          insideQuotes = !insideQuotes;
        } else if (char === ',' && !insideQuotes) {
          values.push(currentValue.trim());
          currentValue = '';
        } else {
          currentValue += char;
        }
      }

      values.push(currentValue.trim());
      return values;
    });
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setCsvFile(file);
    setImportErrors([]);
    setCsvPreview([]);

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target?.result as string;
        const rows = parseCSV(text);

        if (rows.length < 2) {
          setImportErrors(['Arquivo CSV vazio ou inválido']);
          return;
        }

        const headers = rows[0].map(h => h.toLowerCase().trim());
        const dataRows = rows.slice(1);

        const errors: string[] = [];
        const preview: Product[] = [];

        dataRows.forEach((row, index) => {
          const lineNumber = index + 2;

          if (row.length < 4) {
            errors.push(`Linha ${lineNumber}: Dados insuficientes`);
            return;
          }

          const nameIndex = headers.findIndex(h => h.includes('nome'));
          const descIndex = headers.findIndex(h => h.includes('desc'));
          const skuIndex = headers.findIndex(h => h.includes('sku'));
          const priceIndex = headers.findIndex(h => h.includes('preco') || h.includes('preço'));
          const costIndex = headers.findIndex(h => h.includes('custo'));
          const stockIndex = headers.findIndex(h => h.includes('estoque') && !h.includes('minimo'));
          const minStockIndex = headers.findIndex(h => h.includes('minimo') || h.includes('mínimo'));
          const categoryIndex = headers.findIndex(h => h.includes('categoria'));

          const name = row[nameIndex]?.trim() || '';
          const price = parseFloat(row[priceIndex]?.replace(',', '.') || '0');

          if (!name) {
            errors.push(`Linha ${lineNumber}: Nome do produto é obrigatório`);
            return;
          }

          if (!price || price <= 0) {
            errors.push(`Linha ${lineNumber}: Preço inválido`);
            return;
          }

          preview.push({
            store_id: storeId!,
            name,
            description: row[descIndex]?.trim() || '',
            sku: row[skuIndex]?.trim() || '',
            price,
            cost: parseFloat(row[costIndex]?.replace(',', '.') || '0'),
            stock_quantity: parseInt(row[stockIndex] || '0'),
            min_stock_level: parseInt(row[minStockIndex] || '5'),
            category: row[categoryIndex]?.trim() || '',
            is_active: true
          });
        });

        setImportErrors(errors);
        setCsvPreview(preview);

      } catch (error) {
        console.error('Error parsing CSV:', error);
        setImportErrors(['Erro ao processar arquivo CSV. Verifique o formato.']);
      }
    };

    reader.readAsText(file);
  };

  const handleImportProducts = async () => {
    if (csvPreview.length === 0) {
      alert('Nenhum produto válido para importar');
      return;
    }

    if (importErrors.length > 0) {
      if (!confirm(`Existem ${importErrors.length} erro(s) no arquivo. Deseja importar apenas os produtos válidos?`)) {
        return;
      }
    }

    setImporting(true);

    try {
      const { data, error } = await supabase
        .from('products')
        .insert(csvPreview);

      if (error) throw error;

      alert(`${csvPreview.length} produtos importados com sucesso!`);
      setShowImportModal(false);
      setCsvFile(null);
      setCsvPreview([]);
      setImportErrors([]);
      await loadProducts();
    } catch (error) {
      console.error('Error importing products:', error);
      alert('Erro ao importar produtos. Verifique se não há SKUs duplicados.');
    } finally {
      setImporting(false);
    }
  };

  const getStockStatus = (product: Product) => {
    if (product.stock_quantity === 0) {
      return {
        label: 'Sem estoque',
        color: 'bg-red-100 text-red-800',
        icon: XCircle,
      };
    }
    if (product.stock_quantity <= product.min_stock_level) {
      return {
        label: 'Estoque baixo',
        color: 'bg-yellow-100 text-yellow-800',
        icon: AlertTriangle,
      };
    }
    return {
      label: 'Em estoque',
      color: 'bg-green-100 text-green-800',
      icon: CheckCircle,
    };
  };

  const categories = [...new Set(products.map(p => p.category).filter(c => c))];

  const stats = {
    total: products.length,
    active: products.filter(p => p.is_active).length,
    lowStock: products.filter(p => p.stock_quantity <= p.min_stock_level && p.stock_quantity > 0).length,
    outOfStock: products.filter(p => p.stock_quantity === 0).length,
    totalValue: products.reduce((sum, p) => sum + (p.price * p.stock_quantity), 0),
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Produtos</h1>
          <p className="mt-1 text-gray-600">Gerencie o catálogo e estoque da sua loja</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={downloadCSVTemplate}>
            <Download className="h-4 w-4 mr-2" />
            Baixar Template CSV
          </Button>
          <Button variant="secondary" onClick={() => setShowImportModal(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Importar CSV
          </Button>
          <Button variant="primary" onClick={() => handleOpenModal()}>
            <Plus className="h-4 w-4 mr-2" />
            Novo Produto
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-600">Total de Produtos</div>
                <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
              </div>
              <Package className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-600">Ativos</div>
                <div className="text-2xl font-bold text-green-600">{stats.active}</div>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-600">Estoque Baixo</div>
                <div className="text-2xl font-bold text-yellow-600">{stats.lowStock}</div>
              </div>
              <AlertTriangle className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-600">Sem Estoque</div>
                <div className="text-2xl font-bold text-red-600">{stats.outOfStock}</div>
              </div>
              <TrendingDown className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-600">Valor Total</div>
                <div className="text-2xl font-bold text-gray-900">
                  R$ {stats.totalValue.toFixed(2)}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader
          icon={<Package className="h-5 w-5" />}
          title="Catálogo de Produtos"
          subtitle="Lista completa com status de estoque"
        />
        <CardContent>
          <div className="flex gap-4 mb-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Buscar produtos por nome, SKU ou descrição..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">Todas Categorias</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Produto
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    SKU
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Categoria
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Preço
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Custo
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Estoque
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                      <Package className="h-12 w-12 mx-auto mb-2 opacity-20" />
                      <p>Nenhum produto encontrado</p>
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => {
                    const stockStatus = getStockStatus(product);
                    const StatusIcon = stockStatus.icon;
                    const margin = product.price - product.cost;
                    const marginPercent = product.cost > 0 ? ((margin / product.cost) * 100) : 0;

                    return (
                      <tr key={product.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div>
                            <div className="font-medium text-gray-900">{product.name}</div>
                            {product.description && (
                              <div className="text-sm text-gray-500 max-w-xs truncate">
                                {product.description}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {product.sku || '-'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {product.category || '-'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm font-medium text-gray-900">
                            R$ {product.price.toFixed(2)}
                          </div>
                          {marginPercent > 0 && (
                            <div className="text-xs text-green-600">
                              Margem: {marginPercent.toFixed(1)}%
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          R$ {product.cost.toFixed(2)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm font-medium text-gray-900">
                            {product.stock_quantity} un.
                          </div>
                          <div className="text-xs text-gray-500">
                            Mín: {product.min_stock_level}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${stockStatus.color}`}>
                            <StatusIcon className="h-3 w-3 mr-1" />
                            {stockStatus.label}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => handleOpenModal(product)}
                            >
                              <Edit2 className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => handleDeleteProduct(product.id!)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingProduct ? 'Editar Produto' : 'Novo Produto'}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nome do Produto *
              </label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ex: Camisa Polo"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Descrição
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Descrição detalhada do produto"
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                SKU / Código
              </label>
              <Input
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                placeholder="Ex: CAM-001"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Categoria
              </label>
              <Input
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                placeholder="Ex: Roupas"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Preço de Venda (R$) *
              </label>
              <Input
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                placeholder="0.00"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Custo (R$)
              </label>
              <Input
                type="number"
                step="0.01"
                value={formData.cost}
                onChange={(e) => setFormData({ ...formData, cost: parseFloat(e.target.value) || 0 })}
                placeholder="0.00"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Quantidade em Estoque
              </label>
              <Input
                type="number"
                value={formData.stock_quantity}
                onChange={(e) => setFormData({ ...formData, stock_quantity: parseInt(e.target.value) || 0 })}
                placeholder="0"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Estoque Mínimo
              </label>
              <Input
                type="number"
                value={formData.min_stock_level}
                onChange={(e) => setFormData({ ...formData, min_stock_level: parseInt(e.target.value) || 0 })}
                placeholder="5"
              />
            </div>

            <div className="md:col-span-2">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="is_active" className="ml-2 block text-sm text-gray-700">
                  Produto ativo (disponível para venda)
                </label>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={handleSaveProduct}>
              {editingProduct ? 'Salvar Alterações' : 'Cadastrar Produto'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showImportModal}
        onClose={() => {
          setShowImportModal(false);
          setCsvFile(null);
          setCsvPreview([]);
          setImportErrors([]);
        }}
        title="Importar Produtos via CSV"
      >
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start">
              <FileText className="h-5 w-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
              <div className="text-sm text-blue-800">
                <p className="font-medium mb-2">Formato do arquivo CSV:</p>
                <ul className="list-disc list-inside space-y-1 text-xs">
                  <li><strong>nome</strong> - Nome do produto (obrigatório)</li>
                  <li><strong>descricao</strong> - Descrição do produto</li>
                  <li><strong>sku</strong> - Código/SKU do produto</li>
                  <li><strong>preco</strong> - Preço de venda (obrigatório, use vírgula ou ponto)</li>
                  <li><strong>custo</strong> - Custo do produto</li>
                  <li><strong>estoque</strong> - Quantidade em estoque</li>
                  <li><strong>estoque_minimo</strong> - Estoque mínimo (padrão: 5)</li>
                  <li><strong>categoria</strong> - Categoria do produto</li>
                </ul>
                <p className="mt-2 text-xs">
                  <strong>Dica:</strong> Baixe o template CSV para ter um exemplo de arquivo correto.
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Selecione o arquivo CSV
            </label>
            <input
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              className="block w-full text-sm text-gray-500
                file:mr-4 file:py-2 file:px-4
                file:rounded-lg file:border-0
                file:text-sm file:font-medium
                file:bg-blue-50 file:text-blue-700
                hover:file:bg-blue-100
                cursor-pointer"
            />
          </div>

          {importErrors.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-start">
                <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 mr-3 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-red-800 mb-2">
                    Erros encontrados ({importErrors.length}):
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-xs text-red-700 max-h-32 overflow-y-auto">
                    {importErrors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {csvPreview.length > 0 && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-start">
                <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 mr-3 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-green-800 mb-2">
                    {csvPreview.length} produto(s) válido(s) encontrado(s)
                  </p>
                  <div className="max-h-48 overflow-y-auto">
                    <table className="min-w-full text-xs">
                      <thead className="bg-green-100">
                        <tr>
                          <th className="px-2 py-1 text-left text-green-900">Nome</th>
                          <th className="px-2 py-1 text-left text-green-900">SKU</th>
                          <th className="px-2 py-1 text-left text-green-900">Preço</th>
                          <th className="px-2 py-1 text-left text-green-900">Estoque</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-green-200">
                        {csvPreview.slice(0, 10).map((product, index) => (
                          <tr key={index} className="text-green-800">
                            <td className="px-2 py-1">{product.name}</td>
                            <td className="px-2 py-1">{product.sku || '-'}</td>
                            <td className="px-2 py-1">R$ {product.price.toFixed(2)}</td>
                            <td className="px-2 py-1">{product.stock_quantity}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {csvPreview.length > 10 && (
                      <p className="text-xs text-green-700 mt-2 text-center">
                        ... e mais {csvPreview.length - 10} produto(s)
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button
              variant="secondary"
              onClick={() => {
                setShowImportModal(false);
                setCsvFile(null);
                setCsvPreview([]);
                setImportErrors([]);
              }}
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              onClick={handleImportProducts}
              disabled={csvPreview.length === 0 || importing}
            >
              {importing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Importando...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Importar {csvPreview.length} Produto(s)
                </>
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
