import { Insight } from '../types';
import { AlertCircle, CheckCircle, Info, AlertTriangle } from 'lucide-react';
import Card, { CardContent } from './Card';

interface InsightCardProps {
  insight: Insight;
  onAction?: () => void;
}

export default function InsightCard({ insight, onAction }: InsightCardProps) {
  const getIcon = () => {
    switch (insight.type) {
      case 'danger':
        return <AlertCircle className="h-5 w-5" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5" />;
      case 'success':
        return <CheckCircle className="h-5 w-5" />;
      case 'info':
        return <Info className="h-5 w-5" />;
    }
  };

  const getColors = () => {
    switch (insight.type) {
      case 'danger':
        return {
          bg: 'bg-red-50',
          border: 'border-red-200',
          icon: 'text-red-600',
          title: 'text-red-900',
          message: 'text-red-700',
          button: 'bg-red-600 hover:bg-red-700 text-white',
        };
      case 'warning':
        return {
          bg: 'bg-orange-50',
          border: 'border-orange-200',
          icon: 'text-orange-600',
          title: 'text-orange-900',
          message: 'text-orange-700',
          button: 'bg-orange-600 hover:bg-orange-700 text-white',
        };
      case 'success':
        return {
          bg: 'bg-green-50',
          border: 'border-green-200',
          icon: 'text-green-600',
          title: 'text-green-900',
          message: 'text-green-700',
          button: 'bg-green-600 hover:bg-green-700 text-white',
        };
      case 'info':
        return {
          bg: 'bg-blue-50',
          border: 'border-blue-200',
          icon: 'text-blue-600',
          title: 'text-blue-900',
          message: 'text-blue-700',
          button: 'bg-blue-600 hover:bg-blue-700 text-white',
        };
    }
  };

  const colors = getColors();

  return (
    <Card className={`${colors.bg} ${colors.border}`}>
      <CardContent>
        <div className="flex items-start">
          <div className={`${colors.icon} mr-3 mt-0.5`}>
            {getIcon()}
          </div>
          <div className="flex-1">
            <h4 className={`text-sm font-semibold ${colors.title}`}>{insight.title}</h4>
            <p className={`text-sm ${colors.message} mt-1`}>{insight.message}</p>
            {insight.actionable && insight.action && onAction && (
              <button
                onClick={onAction}
                className={`mt-3 px-4 py-2 text-sm font-medium rounded-lg ${colors.button} transition-colors`}
              >
                {insight.action}
              </button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
