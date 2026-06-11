interface ScoreBadgeProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export default function ScoreBadge({ score, size = 'md', showLabel = true }: ScoreBadgeProps) {
  const getColor = () => {
    if (score >= 70) return 'text-green-600 bg-green-100 border-green-300';
    if (score >= 40) return 'text-orange-600 bg-orange-100 border-orange-300';
    return 'text-red-600 bg-red-100 border-red-300';
  };

  const getRiskLevel = () => {
    if (score >= 70) return 'Baixo Risco';
    if (score >= 40) return 'Médio Risco';
    return 'Alto Risco';
  };

  const sizeClasses = {
    sm: 'text-xs px-2 py-1',
    md: 'text-sm px-3 py-1.5',
    lg: 'text-base px-4 py-2',
  };

  return (
    <div className="inline-flex items-center space-x-2">
      <span className={`font-bold ${sizeClasses[size]} rounded-lg border-2 ${getColor()}`}>
        Score: {score}
      </span>
      {showLabel && (
        <span className="text-sm text-gray-600">
          {getRiskLevel()}
        </span>
      )}
    </div>
  );
}
