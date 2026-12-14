
import React, { useState } from 'react';
import { Transaction, TransactionType, Category } from './types';

export interface CycleOption {
  id: string;
  label: string;
  day: number;
  isDefault?: boolean;
  monthKey?: string;
}

interface Props {
  categories: Category[];
  onAddCategory: (name: string) => string;
  onAdd: (transaction: Omit<Transaction, 'id'>) => void;
  onClose: () => void;
  initialData?: Transaction;
  availableCycles?: CycleOption[];
  defaultCycleId?: string;
  defaultDate?: string;
}

export const TransactionForm: React.FC<Props> = ({
  categories,
  onAddCategory,
  onAdd,
  onClose,
  initialData,
  availableCycles = [],
  defaultCycleId = '',
  defaultDate,
}) => {
  const [description, setDescription] = useState(initialData?.description || '');
  const [amount, setAmount] = useState(initialData?.amount?.toString() || '');
  const [type, setType] = useState<TransactionType>(initialData?.type || 'VARIABLE_EXPENSE');
  const [category, setCategory] = useState(initialData?.category || categories[2].name);
  const [date, setDate] = useState(initialData?.date || defaultDate || new Date().toISOString().split('T')[0]);
  const [paid, setPaid] = useState(initialData?.paid ?? false);
  const [totalInstallments, setTotalInstallments] = useState(initialData?.totalInstallments?.toString() || '1');
  const [onlyThisMonth, setOnlyThisMonth] = useState(false);
  const [cycleId, setCycleId] = useState<string>(initialData?.cycleId || defaultCycleId || '');
  
  const [isNewCategory, setIsNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const getSelectedMonthName = () => {
    if (!date) return '';
    try {
      const [y, m] = date.split('-');
      const dObject = new Date(parseInt(y), parseInt(m) - 1, 1);
      return dObject.toLocaleString('pt-BR', { month: 'long', year: 'numeric' });
    } catch (e) {
      return '';
    }
  };

  const getAutoCycleLabel = () => {
    if (!date) return 'Ciclo pela data';
    const day = parseInt(date.split('-')[2], 10);
    if (isNaN(day)) return 'Ciclo pela data';
    if (day >= 1 && day <= 9) return 'Ciclo 01 a 09';
    if (day >= 10 && day <= 14) return 'Ciclo 10 a 14';
    return 'Ciclo 15 em diante';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description || !amount) return;

    let finalCategory = category;
    if (isNewCategory && newCategoryName.trim()) {
      finalCategory = onAddCategory(newCategoryName.trim());
    }

    onAdd({
      description,
      amount: parseFloat(amount),
      type,
      category: finalCategory,
      date,
      paid,
      totalInstallments: type === 'INSTALLMENT' ? parseInt(totalInstallments) : undefined,
      onlyThisMonth: (type === 'FIXED_INCOME' || type === 'FIXED_EXPENSE') ? onlyThisMonth : undefined,
      cycleId: cycleId || undefined,
    });
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-300">
      <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 scale-in-center animate-in zoom-in-95 duration-200">
        <div className="bg-slate-50 p-8 border-b border-slate-100 flex justify-between items-center shrink-0">
          <div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight">
              {initialData ? 'Editar Lançamento' : 'Novo Lançamento'}
            </h2>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">
              {initialData ? 'Ajuste os detalhes selecionados' : 'Organize suas finanças com precisão'}
            </p>
          </div>
          <button onClick={onClose} className="p-3 bg-white rounded-2xl text-slate-400 hover:text-rose-500 hover:shadow-md transition-all border border-slate-100">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6 overflow-y-auto">
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Descrição</label>
              <input
                type="text"
                required
                className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white focus:outline-none transition-all font-bold text-slate-700 placeholder:text-slate-300"
                placeholder="Ex: Aluguel, Supermercado..."
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Valor (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white focus:outline-none transition-all font-black text-slate-700"
                  placeholder="0,00"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Data</label>
                <input
                  type="date"
                  required
                  className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white focus:outline-none transition-all font-bold text-slate-600"
                  value={date}
                  onChange={e => setDate(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Tipo</label>
                <select 
                  className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white focus:outline-none transition-all font-bold text-slate-600 appearance-none"
                  value={type}
                  onChange={e => setType(e.target.value as TransactionType)}
                >
                  <option value="VARIABLE_EXPENSE">Variável</option>
                  <option value="FIXED_EXPENSE">Fixo</option>
                  <option value="INCOME">Salário/Entrada</option>
                  <option value="FIXED_INCOME">Salário Fixo (Recorrente)</option>
                  <option value="INSTALLMENT">Cartão (Parcelado)</option>
                </select>
              </div>
              <div>
                <div className="flex justify-between items-center mb-2">
                   <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Categoria</label>
                   <button 
                     type="button" 
                     onClick={() => setIsNewCategory(!isNewCategory)}
                     className="text-[10px] font-black text-indigo-600 uppercase hover:underline"
                   >
                     {isNewCategory ? 'Voltar' : '+ Nova'}
                   </button>
                </div>
                
                {isNewCategory ? (
                  <input
                    type="text"
                    required
                    autoFocus
                    className="w-full px-5 py-4 rounded-2xl bg-white border-2 border-indigo-500 focus:outline-none transition-all font-bold text-slate-700 placeholder:text-slate-300"
                    placeholder="Nome da categoria"
                    value={newCategoryName}
                    onChange={e => setNewCategoryName(e.target.value)}
                  />
                ) : (
                  <select 
                    className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white focus:outline-none transition-all font-bold text-slate-600 appearance-none"
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                  >
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.name}>{cat.name}</option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {availableCycles.length > 0 && (
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Ciclo de Destino</label>
                <select
                  className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white focus:outline-none transition-all font-bold text-slate-600 appearance-none"
                  value={cycleId}
                  onChange={e => setCycleId(e.target.value)}
                >
                  <option value="">Automático (pela data → {getAutoCycleLabel()})</option>
                  {availableCycles.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.label}{!c.isDefault ? ' (Avulso)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
               <input 
                 type="checkbox" 
                 id="paid_checkbox"
                 className="w-6 h-6 rounded-lg text-indigo-600 focus:ring-indigo-500 border-slate-300 transition-all cursor-pointer"
                 checked={paid}
                 onChange={e => setPaid(e.target.checked)}
               />
               <label htmlFor="paid_checkbox" className="text-xs font-black text-slate-600 uppercase tracking-widest cursor-pointer select-none">
                 {type === 'INCOME' || type === 'FIXED_INCOME' ? 'Já Recebido' : 'Já Pago'}
               </label>
            </div>

            {initialData && (type === 'FIXED_EXPENSE' || type === 'FIXED_INCOME') && (
              <div className="flex items-center gap-3 p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100/50 animate-in slide-in-from-top-2 duration-300">
                <input 
                  type="checkbox" 
                  id="monthly_variation_checkbox"
                  className="w-6 h-6 rounded-lg text-indigo-600 focus:ring-indigo-500 border-slate-300 transition-all cursor-pointer"
                  checked={onlyThisMonth}
                  onChange={e => setOnlyThisMonth(e.target.checked)}
                />
                <label htmlFor="monthly_variation_checkbox" className="text-xs font-black text-indigo-900 uppercase tracking-widest cursor-pointer select-none">
                  Alterar apenas para este mês ({getSelectedMonthName()})
                </label>
              </div>
            )}

            {type === 'INSTALLMENT' && (
              <div className="animate-in slide-in-from-top-2 duration-300">
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Total de Parcelas</label>
                <input
                  type="number"
                  min="1"
                  className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white focus:outline-none transition-all font-black text-slate-700"
                  value={totalInstallments}
                  onChange={e => setTotalInstallments(e.target.value)}
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            className="w-full py-5 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-2xl transition-all shadow-xl shadow-indigo-100 flex items-center justify-center gap-2 group active:scale-95"
          >
            <span>{initialData ? 'Confirmar Alterações' : 'Salvar Lançamento'}</span>
            <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
};
