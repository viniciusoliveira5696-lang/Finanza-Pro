
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell } from 'recharts';

interface Props {
  forecastData: any[];
  categoryData: any[];
}

export const ChartsSection: React.FC<Props> = ({ forecastData, categoryData }) => {
  const getColorHex = (tailwindClass: string) => {
    const colors: Record<string, string> = {
      'bg-emerald-500': '#10b981',
      'bg-orange-500': '#f97316',
      'bg-red-400': '#f87171',
      'bg-amber-600': '#d97706',
      'bg-rose-400': '#fb7185',
      'bg-pink-400': '#f472b6',
      'bg-purple-400': '#c084fc',
      'bg-slate-500': '#64748b',
      'bg-indigo-600': '#4f46e5',
    };
    return colors[tailwindClass] || '#94a3b8';
  };

  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
      {/* Projeção Financeira */}
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">Projeção 6 Meses</h3>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Fluxo de caixa futuro estimado pela IA</p>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={forecastData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontWeight: 700, fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#94a3b8', fontWeight: 700, fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip 
                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }}
                formatter={(v: number) => formatCurrency(v)}
              />
              <Legend verticalAlign="top" height={36} iconType="circle" />
              <Bar dataKey="income" name="Entradas" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenses" name="Saídas" fill="#f43f5e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Distribuição por Categoria */}
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">Distribuição de Gastos</h3>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Onde seu dinheiro está indo este mês</p>
        </div>
        <div className="h-72 w-full flex items-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={categoryData.filter(d => d.value > 0)}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={5}
                dataKey="value"
              >
                {categoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={getColorHex(entry.color)} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }}
                formatter={(v: number) => formatCurrency(v)}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="w-48 space-y-2 hidden sm:block">
            {categoryData.slice(0, 5).map((cat, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${cat.color}`}></div>
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter truncate w-20">{cat.name}</span>
                </div>
                <span className="text-[9px] font-black text-slate-600">{formatCurrency(cat.value)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
