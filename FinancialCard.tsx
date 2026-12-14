
import React from 'react';

interface Props {
  title: string;
  value: number;
  type: 'income' | 'expense' | 'balance' | 'forecast';
  subtitle?: string;
}

export const FinancialCard: React.FC<Props> = ({ title, value, type, subtitle }) => {
  const formattedValue = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  return (
    <div className="p-5 rounded-2xl border bg-white shadow-sm">
      <p className="text-sm font-medium uppercase opacity-80">{title}</p>
      <h3 className="text-2xl font-bold mt-1">{formattedValue}</h3>
    </div>
  );
};
