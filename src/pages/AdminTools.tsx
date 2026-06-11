import { useState } from 'react';
import { supabase } from '../lib/supabase';
import Card, { CardHeader, CardContent } from '../components/Card';
import Button from '../components/Button';
import { Trash2, AlertTriangle } from 'lucide-react';

export default function AdminTools() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const clearAllUsers = async () => {
    if (!confirm('ATENÇÃO: Isso irá deletar TODOS os usuários de autenticação (exceto o seu). Esta ação NÃO pode ser desfeita. Deseja continuar?')) {
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      if (!token) {
        alert('Erro: sessão inválida. Faça login novamente.');
        return;
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/clear-all-users`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao limpar usuários');
      }

      setResult(data);
    } catch (error: any) {
      console.error('Error clearing users:', error);
      alert(`Erro: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Ferramentas Administrativas</h1>
        <p className="mt-1 text-gray-600">Ferramentas para gerenciamento do sistema</p>
      </div>

      <Card className="border-red-200 bg-red-50">
        <CardHeader>
          <div className="flex items-center">
            <AlertTriangle className="h-6 w-6 text-red-600 mr-2" />
            <h2 className="text-xl font-semibold text-red-900">Zona Perigosa</h2>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Limpar Todos os Usuários</h3>
              <p className="text-sm text-gray-600 mb-4">
                Remove todos os usuários de autenticação do sistema, exceto o seu usuário atual.
                Esta ação é irreversível.
              </p>
              <Button
                variant="danger"
                onClick={clearAllUsers}
                disabled={loading}
              >
                <Trash2 className="h-5 w-5 mr-2" />
                {loading ? 'Limpando...' : 'Limpar Todos os Usuários'}
              </Button>
            </div>

            {result && (
              <div className="mt-4 p-4 bg-white rounded-lg border border-gray-200">
                <h4 className="font-semibold text-gray-900 mb-2">Resultado:</h4>
                <p className="text-sm text-green-700 mb-2">{result.message}</p>

                {result.deletedUsers && result.deletedUsers.length > 0 && (
                  <div className="mt-3">
                    <p className="text-sm font-medium text-gray-700 mb-1">Usuários deletados:</p>
                    <ul className="text-xs text-gray-600 space-y-1">
                      {result.deletedUsers.map((user: any) => (
                        <li key={user.userId}>• {user.email} ({user.userId})</li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.errors && result.errors.length > 0 && (
                  <div className="mt-3">
                    <p className="text-sm font-medium text-red-700 mb-1">Erros:</p>
                    <ul className="text-xs text-red-600 space-y-1">
                      {result.errors.map((err: any, idx: number) => (
                        <li key={idx}>• {err.email}: {err.error}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
