import React, { useState, useEffect, useMemo } from 'react';
import { FinancialGoal, CustomCycle } from './types';
import { 
  Target, PlusCircle, Trash2, Calendar, TrendingUp, HelpCircle, 
  CheckCircle, AlertTriangle, AlertCircle, Sparkles, CreditCard, 
  PiggyBank, Landmark, Calculator, Edit2, Wallet, ArrowRight, Check,
  ChevronRight, ListFilter, DollarSign, Info, Eye
} from 'lucide-react';

interface GoalsModuleProps {
  transactions: any[];
  totalSummary: {
    income: number;
    expenses: number;
    balance: number;
  };
  viewMonthName: string;
  categories: any[];
  onAddTransaction: (txData: any) => void;
  currentViewDate: Date;
  customCycles?: CustomCycle[];
}

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const formatCurrency = (val: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
};

export const GoalsModule: React.FC<GoalsModuleProps> = ({ 
  transactions, 
  totalSummary, 
  viewMonthName,
  categories,
  onAddTransaction,
  currentViewDate,
  customCycles = []
}) => {
  const [goals, setGoals] = useState<FinancialGoal[]>(() => {
    const saved = localStorage.getItem('finanza_goals');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Error parsing goals', e);
      }
    }
    return [
      {
        id: 'stove-example',
        title: 'Fogão Consul 4 Bocas',
        targetAmount: 800.00,
        savedAmount: 0,
        targetDate: '2026-07-31',
        notes: 'Fogão moderno automático para substituir o antigo.',
        createdAt: '2026-01-15'
      },
      {
        id: 'notebook-example',
        title: 'Notebook para Trabalho',
        targetAmount: 3200.00,
        savedAmount: 800,
        targetDate: '2026-11-20',
        notes: 'Para os estudos das crianças e controle das planilhas.',
        createdAt: '2026-02-10'
      }
    ];
  });

  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(() => {
    return goals[0]?.id || null;
  });
  
  // Year selected for annual macro forecast analysis
  const [analysisYear, setAnalysisYear] = useState<number>(() => {
    return currentViewDate ? currentViewDate.getFullYear() : 2026;
  });

  // Month Index selected for viewing specific breakdown (0 to 11)
  const [selectedBreakdownMonth, setSelectedBreakdownMonth] = useState<number>(() => {
    return currentViewDate ? currentViewDate.getMonth() : 4; // May
  });

  // Goal creation/editing form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [savedAmount, setSavedAmount] = useState('0');
  const [targetDate, setTargetDate] = useState('');
  const [notes, setNotes] = useState('');

  // Quick addition of savings state
  const [quickSaveAmount, setQuickSaveAmount] = useState('');

  // Integration form state
  const [integrationType, setIntegrationType] = useState<'cash' | 'installments'>('cash');
  const [integrationInstallments, setIntegrationInstallments] = useState<number>(3);
  const [selectedCycle, setSelectedCycle] = useState<string>('cycle1');
  const [customIntegrationDate, setCustomIntegrationDate] = useState<string>('');
  const [integrationCategory, setIntegrationCategory] = useState<string>('');
  const [integrationPaid, setIntegrationPaid] = useState<boolean>(true);
  const [integrationMonthIndex, setIntegrationMonthIndex] = useState<number>(() => {
    return currentViewDate ? currentViewDate.getMonth() : 10; // defaults to November
  });
  const [showSuccessAlert, setShowSuccessAlert] = useState<string | null>(null);

  const selectedGoal = goals.find(g => g.id === selectedGoalId) || goals[0] || null;

  // Track isSelected update if list updates
  useEffect(() => {
    if (goals.length > 0 && !selectedGoalId) {
      setSelectedGoalId(goals[0].id);
    }
  }, [goals, selectedGoalId]);

  // Set selected breakdown month or default target date if selected goal changes
  useEffect(() => {
    if (selectedGoal && selectedGoal.targetDate) {
      const parts = selectedGoal.targetDate.split('-');
      if (parts.length === 3) {
        const mIdx = parseInt(parts[1], 10) - 1;
        if (!isNaN(mIdx) && mIdx >= 0 && mIdx < 12) {
          setSelectedBreakdownMonth(mIdx);
          setIntegrationMonthIndex(mIdx);
        }
      }
    }
  }, [selectedGoalId]);

  // Keep default integration category matched
  useEffect(() => {
    if (categories && categories.length > 0 && !integrationCategory) {
      const idealCat = categories.find(c => 
        c.name.toLowerCase().includes('eletro') || 
        c.name.toLowerCase().includes('casa') || 
        c.name.toLowerCase().includes('compra') ||
        c.name.toLowerCase().includes('outros')
      );
      setIntegrationCategory(idealCat ? idealCat.name : categories[0].name);
    }
  }, [categories, integrationCategory]);

  // Update custom target integration date on month/cycle changes
  useEffect(() => {
    const monthStr = (integrationMonthIndex + 1).toString().padStart(2, '0');
    setCustomIntegrationDate(`${analysisYear}-${monthStr}-10`);
  }, [integrationMonthIndex, analysisYear]);

  const saveGoals = (newGoals: FinancialGoal[]) => {
    setGoals(newGoals);
    localStorage.setItem('finanza_goals', JSON.stringify(newGoals));
  };

  const handleEditGoalClick = (g: FinancialGoal, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingGoalId(g.id);
    setTitle(g.title);
    setTargetAmount(g.targetAmount.toString());
    setSavedAmount(g.savedAmount.toString());
    setTargetDate(g.targetDate || '');
    setNotes(g.notes || '');
    setIsFormOpen(true);
  };

  const handleCreateOrEditGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !targetAmount) return;

    if (editingGoalId) {
      const updated = goals.map(g => g.id === editingGoalId ? {
        ...g,
        title,
        targetAmount: parseFloat(targetAmount),
        savedAmount: parseFloat(savedAmount) || 0,
        targetDate: targetDate || undefined,
        notes: notes || undefined
      } : g);
      saveGoals(updated);
      setEditingGoalId(null);
    } else {
      const newGoal: FinancialGoal = {
        id: Math.random().toString(36).substr(2, 9),
        title,
        targetAmount: parseFloat(targetAmount),
        savedAmount: parseFloat(savedAmount) || 0,
        targetDate: targetDate || undefined,
        notes: notes || undefined,
        createdAt: new Date().toISOString().split('T')[0]
      };
      const updated = [newGoal, ...goals];
      saveGoals(updated);
      setSelectedGoalId(newGoal.id);
    }

    setIsFormOpen(false);
    setTitle('');
    setTargetAmount('');
    setSavedAmount('0');
    setTargetDate('');
    setNotes('');
  };

  const handleDeleteGoal = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Deseja realmente excluir este objetivo?')) return;
    const updated = goals.filter(g => g.id !== id);
    saveGoals(updated);
    if (selectedGoalId === id) {
      setSelectedGoalId(updated[0]?.id || null);
    }
  };

  const handleAddSavings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGoal || !quickSaveAmount) return;
    const addVal = parseFloat(quickSaveAmount);
    if (isNaN(addVal) || addVal <= 0) return;

    const updated = goals.map(g => g.id === selectedGoal.id ? {
      ...g,
      savedAmount: Math.min(g.targetAmount, parseFloat((g.savedAmount + addVal).toFixed(2)))
    } : g);
    
    saveGoals(updated);
    setQuickSaveAmount('');
  };

  // MACRO ANNUAL FLOW CALCULATION ENGINE
  // Projects recurring income (salaries) and fixed costs forward month-by-month
  // as well as any specific variables entered in their respective months.
  const annualCalculations = useMemo(() => {
    const isIncome = (t: any) => 
      t.type === 'INCOME' || 
      t.type === 'FIXED_INCOME' || 
      t.category === 'Salário' || 
      t.description?.toLowerCase().includes('recebido') || 
      t.description?.toLowerCase().includes('entrada');

    let currentCumulative = 0;

    return Array.from({ length: 12 }, (_, mIdx) => {
      const monthStr = (mIdx + 1).toString().padStart(2, '0');
      const monthKey = `${analysisYear}-${monthStr}`;

      const activeTransactions = transactions.filter(tx => {
        const txDate = new Date(tx.date);
        const txMonth = txDate.getUTCMonth();
        const txYear = txDate.getUTCFullYear();

        // 1. Fixed Expenses and Income
        if (tx.type === 'FIXED_EXPENSE' || tx.type === 'FIXED_INCOME') {
          return (analysisYear > txYear) || (analysisYear === txYear && mIdx >= txMonth);
        }

        // 2. Installments (Credit Card or Fixed Financing)
        if (tx.type === 'INSTALLMENT') {
          const monthsDiff = (analysisYear - txYear) * 12 + (mIdx - txMonth);
          return monthsDiff >= 0 && monthsDiff < (tx.totalInstallments || 1);
        }

        // 3. One-off Variable Items (Match year and month exactly)
        return txMonth === mIdx && txYear === analysisYear;
      }).map(tx => {
        const isRecurring = tx.type === 'FIXED_EXPENSE' || tx.type === 'FIXED_INCOME' || tx.type === 'INSTALLMENT';
        let displayAmount = tx.amount;
        let isPaid = tx.paid;

        if (isRecurring) {
          isPaid = tx.paidMonths?.includes(monthKey) || false;
          if (tx.monthlyAmounts && tx.monthlyAmounts[monthKey] !== undefined) {
            displayAmount = tx.monthlyAmounts[monthKey];
          }
        }

        return {
          ...tx,
          amount: displayAmount,
          paid: isPaid,
          monthKey
        };
      });

      const incomeList = activeTransactions.filter(isIncome);
      const expenseList = activeTransactions.filter(t => !isIncome(t));

      const income = incomeList.reduce((acc, curr) => acc + curr.amount, 0);
      const expenses = expenseList.reduce((acc, curr) => acc + curr.amount, 0);
      const balance = income - expenses;
      currentCumulative += balance;

      return {
        monthIndex: mIdx,
        monthName: MONTH_NAMES[mIdx],
        income,
        expenses,
        balance,
        cumulative: currentCumulative,
        incomeList,
        expenseList,
        transactionsCount: activeTransactions.length
      };
    });
  }, [transactions, analysisYear]);

  // Calculate specific target goal feasibility based on annual forecast
  const feasibilityAnalysis = useMemo(() => {
    if (!selectedGoal) return null;

    let targetYear = analysisYear;
    let targetMonthIdx = 11; // Denotes November/December as default macro projection

    if (selectedGoal.targetDate) {
      const parts = selectedGoal.targetDate.split('-');
      if (parts.length === 3) {
        targetYear = parseInt(parts[0], 10) || analysisYear;
        targetMonthIdx = (parseInt(parts[1], 10) - 1);
        if (isNaN(targetMonthIdx) || targetMonthIdx < 0 || targetMonthIdx > 11) {
          targetMonthIdx = 11;
        }
      }
    }

    // Calculations based on target year data
    const calcs = targetYear === analysisYear ? annualCalculations : annualCalculations; // standard year
    const targetMonthCalcs = calcs[targetMonthIdx] || calcs[11];

    const price = selectedGoal.targetAmount;
    const initialSaved = selectedGoal.savedAmount;
    const projectedCumulativeYearlyPool = targetMonthCalcs.cumulative; // Total cash build up from cashflow
    
    // Total physical financial limit available
    const totalPotentialPool = projectedCumulativeYearlyPool + initialSaved;
    const isFeasible = totalPotentialPool >= price || initialSaved >= price;
    const missingAmount = Math.max(0, price - totalPotentialPool);

    // Timeline count
    const systemDate = new Date();
    const currentYear = systemDate.getFullYear();
    const currentMonth = systemDate.getMonth();
    
    let monthsRemaining = 1;
    if (targetYear === currentYear) {
      monthsRemaining = Math.max(1, targetMonthIdx - currentMonth + 1);
    } else if (targetYear > currentYear) {
      monthsRemaining = (targetYear - currentYear) * 12 + (targetMonthIdx - currentMonth) + 1;
    }

    const recommendedMonthlyAllocation = missingAmount > 0 
      ? parseFloat((missingAmount / monthsRemaining).toFixed(2)) 
      : 0;

    // Estimate safe installment simulation options on the year-wide scale
    const annualSurplusAverage = calcs.reduce((acc, curr) => acc + curr.balance, 0) / 12;

    return {
      feasible: isFeasible,
      targetMonthIdx,
      targetYear,
      projectedPool: totalPotentialPool,
      projectedYearlySurplus: projectedCumulativeYearlyPool,
      missingAmount,
      monthsRemaining,
      recommendedMonthlyAllocation,
      annualSurplusAverage
    };

  }, [selectedGoal, annualCalculations, analysisYear]);

  const integrationMonthKey = `${analysisYear}-${(integrationMonthIndex + 1).toString().padStart(2, '0')}`;
  const availableCustomCyclesForMonth = customCycles.filter(
    c => !c.monthKey || c.monthKey === integrationMonthKey
  );

  // Integrated cash/installment date generator (autonomy on cycles and month index)
  const getCalculatedIntegrationDate = () => {
    const monthStr = (integrationMonthIndex + 1).toString().padStart(2, '0');
    if (selectedCycle === 'cycle1') {
      return `${analysisYear}-${monthStr}-05`; // Day 05 of chosen month
    } else if (selectedCycle === 'cycle2') {
      return `${analysisYear}-${monthStr}-12`; // Day 12 of chosen month
    } else if (selectedCycle === 'cycle3') {
      return `${analysisYear}-${monthStr}-20`; // Day 20 of chosen month
    } else if (selectedCycle === 'custom') {
      return customIntegrationDate;
    } else {
      const customMatch = availableCustomCyclesForMonth.find(c => c.id === selectedCycle);
      const dayStr = (customMatch?.day || 15).toString().padStart(2, '0');
      return `${analysisYear}-${monthStr}-${dayStr}`;
    }
  };

  const handleIntegratePurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGoal) return;

    const targetDateStr = getCalculatedIntegrationDate();
    const isCc = integrationType === 'installments';
    const customMatch = availableCustomCyclesForMonth.find(c => c.id === selectedCycle);
    
    const finalAmount = isCc 
      ? parseFloat((selectedGoal.targetAmount / integrationInstallments).toFixed(2))
      : selectedGoal.targetAmount;

    // Add transaction to main transaction flow in parents
    onAddTransaction({
      description: `Compra: ${selectedGoal.title}`,
      amount: finalAmount,
      type: isCc ? 'INSTALLMENT' : 'VARIABLE_EXPENSE',
      category: integrationCategory || 'Outros',
      date: targetDateStr,
      paid: integrationPaid,
      totalInstallments: isCc ? integrationInstallments : undefined,
      cycleId: customMatch ? customMatch.id : undefined,
    });

    // Mark goal as fulfilled / fully saved in client store
    const updatedGoals = goals.map(g => g.id === selectedGoal.id ? {
      ...g,
      savedAmount: g.targetAmount
    } : g);
    saveGoals(updatedGoals);

    const formattedDate = targetDateStr.split('-').reverse().join('/');
    const cycleInfoText = isCc 
      ? `como parcelamento de ${integrationInstallments}x de ${formatCurrency(finalAmount)} no cartão de crédito` 
      : `à vista no valor de ${formatCurrency(finalAmount)}`;

    setShowSuccessAlert(
      `🎉 Sensacional! A compra para "${selectedGoal.title}" foi lançada com sucesso no seu Fluxo de Caixa no dia ${formattedDate} (${cycleInfoText}). O progresso do objetivo mudou para 100%!`
    );

    window.scrollTo({ top: 0, behavior: 'smooth' });

    setTimeout(() => {
      setShowSuccessAlert(null);
    }, 12000);
  };

  const currentBreakdown = annualCalculations[selectedBreakdownMonth];

  return (
    <div id="financial_goals_tab_container" className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Dynamic Action Success Notification Banner */}
      {showSuccessAlert && (
        <div className="bg-indigo-600 text-white rounded-3xl p-6 shadow-xl mb-8 flex items-start gap-4 animate-in zoom-in-95 duration-300">
          <CheckCircle className="w-8 h-8 shrink-0 text-indigo-200" />
          <div className="flex-1">
            <h4 className="text-sm font-black uppercase tracking-wider mb-1">Integração Concluída no Fluxo!</h4>
            <p className="text-xs font-semibold leading-relaxed text-indigo-50">
              {showSuccessAlert}
            </p>
          </div>
          <button 
            onClick={() => setShowSuccessAlert(null)}
            className="text-xs text-white/80 hover:text-white font-bold uppercase tracking-wider px-3.5 py-2 bg-indigo-700 rounded-xl transition-all"
          >
            Entendido
          </button>
        </div>
      )}

      {/* Main Module Banner Header */}
      <div className="bg-white rounded-[2.5rem] border border-slate-200 p-8 shadow-sm mb-8 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="bg-indigo-100 text-indigo-700 text-[10px] font-black tracking-widest uppercase px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" /> Planejador Macro de Longo Prazo
            </span>
            <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-3 py-1 rounded-full">
              Análise Anual de {analysisYear}
            </span>
          </div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight leading-none">Simulações & Objetivos Familiares</h2>
          <p className="text-xs font-semibold text-slate-400 max-w-2xl">
            Planeje compras futuras analisando a viabilidade em cima de todos os meses do ano. Veja como estão lançados os seus salários, despesas fixas recorrentes e as variáveis ao longo do ano para encontrar a data perfeita de compra.
          </p>
        </div>
        
        {/* Dynamic Year Selection controls */}
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-150 p-2 rounded-2xl w-full lg:w-auto justify-between shadow-inner">
          <button 
            onClick={() => {
              setAnalysisYear(prev => prev - 1);
              setSelectedBreakdownMonth(4); // Reset with safe default
            }}
            className="px-3.5 py-2 bg-white hover:bg-slate-100 border border-slate-150 text-[11px] font-black uppercase rounded-xl transition-all text-slate-600"
          >
            Anterior
          </button>
          <span className="text-sm font-black text-slate-800 px-4">{analysisYear}</span>
          <button 
            onClick={() => {
              setAnalysisYear(prev => prev + 1);
              setSelectedBreakdownMonth(4); // Reset with safe default
            }}
            className="px-3.5 py-2 bg-white hover:bg-slate-100 border border-slate-155 text-[11px] font-black uppercase rounded-xl transition-all text-slate-600"
          >
            Próximo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* SIDE PANEL: Goal list & simple creations */}
        <div className="xl:col-span-1 space-y-6">
          <div className="bg-white rounded-[2.5rem] border border-slate-200 p-6 shadow-sm">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                <Target className="w-4 h-4 text-indigo-600 animate-bounce" /> Objetivos Cadastrados
              </h3>
              <button 
                onClick={() => {
                  setEditingGoalId(null);
                  setTitle('');
                  setTargetAmount('');
                  setSavedAmount('0');
                  setTargetDate('');
                  setNotes('');
                  setIsFormOpen(!isFormOpen);
                }}
                className="flex items-center gap-1.5 text-[10px] font-black text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition-all px-3 py-2 rounded-xl uppercase tracking-wider"
              >
                <PlusCircle className="w-3.5 h-3.5" /> Novo Desejo
              </button>
            </div>

            {/* CREATION AND EDITING FORM PANEL */}
            {isFormOpen && (
              <form onSubmit={handleCreateOrEditGoal} className="bg-slate-50 border border-slate-250 p-5 rounded-3xl mb-6 space-y-4 animate-in slide-in-from-top-2 duration-300">
                <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                  <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest leading-none">
                    {editingGoalId ? '✍️ Editar Dados do Objetivo' : '🎁 Criar Meta de Compra'}
                  </p>
                </div>

                <div>
                  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">O que deseja comprar?</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="Ex: Notebook de Trabalho, Lava Louças..."
                    value={title} 
                    onChange={e => setTitle(e.target.value)}
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500 placeholder:text-slate-300 transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Valor do Bem (R$)</label>
                    <input 
                      type="number" 
                      required 
                      step="0.01"
                      min="1"
                      placeholder="Ex: 3200"
                      value={targetAmount} 
                      onChange={e => setTargetAmount(e.target.value)}
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-xs font-black text-slate-700 focus:outline-none focus:border-indigo-500 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Já Guardado (R$)</label>
                    <input 
                      type="number" 
                      step="0.01"
                      placeholder="Ex: 500"
                      value={savedAmount} 
                      onChange={e => setSavedAmount(e.target.value)}
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-xs font-black text-slate-700 focus:outline-none focus:border-indigo-500 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Previsão Estimada de Compra</label>
                  <input 
                    type="date" 
                    value={targetDate} 
                    onChange={e => setTargetDate(e.target.value)}
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500 transition-all"
                  />
                  <span className="block text-[8px] font-semibold text-slate-400 mt-1 leading-normal">
                    O sistema usará esse mês para projetar a viabilidade comparativa anual.
                  </span>
                </div>

                <div>
                  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Detalhes / Nota Complementar</label>
                  <textarea 
                    rows={2}
                    placeholder="Ex: Modelo i7, 16GB RAM, loja Magazine..."
                    value={notes} 
                    onChange={e => setNotes(e.target.value)}
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 focus:outline-none focus:border-indigo-500 placeholder:text-slate-300 transition-all"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button type="submit" className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[11px] rounded-xl uppercase tracking-widest transition-all shadow-md active:scale-95">
                    {editingGoalId ? 'Salvar Edição' : 'Salvar Objetivo'}
                  </button>
                  <button 
                    type="button" 
                    onClick={() => {
                      setIsFormOpen(false);
                      setEditingGoalId(null);
                    }} 
                    className="px-4 py-3 bg-slate-200 hover:bg-slate-300 text-slate-600 font-bold text-[11px] rounded-xl uppercase tracking-widest transition-all"
                  >
                    Fechar
                  </button>
                </div>
              </form>
            )}

            {goals.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
                <p className="text-xs font-semibold text-slate-400">Você não cadastrou nenhum objetivo de compra.</p>
                <button 
                  onClick={() => setIsFormOpen(true)}
                  className="text-[10px] text-indigo-500 uppercase font-black tracking-wider mt-3 underline"
                >
                  Criar o meu primeiro agora
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {goals.map((g) => {
                  const percent = Math.min(100, Math.max(0, (g.savedAmount / g.targetAmount) * 100));
                  const isSelected = selectedGoalId === g.id;
                  return (
                    <div 
                      key={g.id} 
                      onClick={() => setSelectedGoalId(g.id)}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer relative group ${isSelected ? 'border-indigo-600 bg-indigo-50/20 shadow-sm' : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50'}`}
                    >
                      <div className="flex justify-between items-start gap-3 mb-2.5">
                        <div className="flex-1">
                          <h4 className="text-xs font-black text-slate-800 leading-snug flex items-center gap-1.5 flex-wrap">
                            {g.title}
                            {percent >= 100 && (
                              <span className="bg-emerald-100 text-emerald-800 text-[8px] font-black px-1.5 py-0.5 rounded-full inline-block uppercase">Adquirido</span>
                            )}
                          </h4>
                          <p className="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-wider">
                            Alvo: {g.targetDate ? g.targetDate.split('-').reverse().slice(1).join('/') : 'Sem prazo'}
                          </p>
                        </div>
                        
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button 
                            type="button"
                            onClick={(e) => handleEditGoalClick(g, e)} 
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                            title="Editar Dados"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button 
                            type="button"
                            onClick={(e) => handleDeleteGoal(g.id, e)} 
                            className="p-1.5 text-slate-400 hover:text-rose-650 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Excluir Objetivo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-extrabold uppercase tracking-wide">
                          <span className="text-slate-400">Progresso de Poupança</span>
                          <span className="text-indigo-600">{percent.toFixed(0)}%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden border border-slate-200/50 p-[1px]">
                          <div className="bg-indigo-600 h-full rounded-full transition-all duration-500" style={{ width: `${percent}%` }}></div>
                        </div>
                        <div className="flex justify-between text-[9px] font-bold text-slate-500 pt-1 leading-none">
                          <span>Salvo: <strong className="text-slate-700">{formatCurrency(g.savedAmount)}</strong></span>
                          <span>Preço: <strong className="text-slate-900">{formatCurrency(g.targetAmount)}</strong></span>
                        </div>
                      </div>

                      {g.notes && (
                        <p className="text-[9.5px] text-slate-400 italic font-medium truncate mt-2 pb-0.5 max-w-[240px]">
                          "{g.notes}"
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* QUICK SAVINGS Aport container */}
          {selectedGoal && selectedGoal.savedAmount < selectedGoal.targetAmount && (
            <div className="bg-white rounded-[2.5rem] border border-slate-200 p-6 shadow-sm">
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest mb-3.5 flex items-center gap-1.5">
                <PiggyBank className="w-4 h-4 text-emerald-500 animate-pulse" /> Aportar Nova Poupança
              </h3>
              <p className="text-[10px] text-slate-400 font-semibold mb-4 leading-relaxed">
                Já tem um valor poupado especificamente para <strong>"{selectedGoal.title}"</strong> que guardou fora do fluxo diário? Salve aqui para descontar do total:
              </p>
              <form onSubmit={handleAddSavings} className="flex gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3.5 top-2.5 text-xs font-black text-slate-400">R$</span>
                  <input 
                    type="number" 
                    step="0.01" 
                    placeholder="Ex: 250,00"
                    required
                    value={quickSaveAmount}
                    onChange={e => setQuickSaveAmount(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-black focus:outline-none focus:bg-white focus:border-indigo-500 transition-all"
                  />
                </div>
                <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase rounded-xl tracking-wider transition-all">
                  Poupar
                </button>
              </form>
            </div>
          )}
        </div>

        {/* CENTRAL & RIGHT MACRO AREA: 12-Month Macro Projections & Advising Layout */}
        <div id="goals_advisor_screen" className="xl:col-span-2 space-y-6">
          
          {!selectedGoal ? (
            <div className="bg-white rounded-[2.5rem] border border-slate-200 p-12 text-center shadow-sm flex flex-col items-center justify-center min-h-[450px]">
              <div className="w-16 h-16 bg-slate-50 rounded-3xl flex items-center justify-center text-slate-400 border border-slate-100 mb-4 shadow-inner">
                <Calculator className="w-8 h-8 text-indigo-500" />
              </div>
              <h3 className="text-lg font-black text-slate-800 uppercase tracking-wide">Selecione uma Meta de Compra</h3>
              <p className="text-xs text-slate-400 font-semibold max-w-sm mt-1.5 leading-relaxed">
                Por favor, cadastre ou selecione um dos seus objetivos de compra na lateral esquerda para podermos mapear a viabilidade de caixa em todos os 12 meses do ano.
              </p>
            </div>
          ) : (
            <>
              {/* ANNUAL SMART ANALYSIS BOARD */}
              <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 text-white rounded-[2.5rem] p-8 shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
                
                <div className="relative space-y-6">
                  
                  {/* Goal information tag */}
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                    <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[9px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> Analisador de Caixa Macro ({analysisYear})
                    </span>
                    <span className="text-xs font-black text-indigo-200">
                      Preço Planejado: {formatCurrency(selectedGoal.targetAmount)}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-[10px] font-black uppercase text-indigo-300 tracking-widest">Objetivo sob teste:</h3>
                    <h2 className="text-3xl font-black text-white tracking-tight">{selectedGoal.title}</h2>
                    {selectedGoal.targetDate && (
                      <p className="text-xs text-slate-350 font-medium">
                        Prazo estipulado de compra: <strong className="text-white font-extrabold">{selectedGoal.targetDate.split('-').reverse().join('/')}</strong> (MÊS {feasibilityAnalysis?.targetMonthIdx !== undefined ? feasibilityAnalysis.targetMonthIdx + 1 : ''})
                      </p>
                    )}
                  </div>

                  {/* Recommendation block based on macro year data */}
                  <div className="bg-white/5 border border-white/10 p-6 rounded-3xl space-y-4">
                    <div className="flex items-center gap-2">
                      {feasibilityAnalysis?.feasible ? (
                        <span className="bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[9px] font-black px-3 py-1.5 rounded-xl uppercase tracking-widest flex items-center gap-1.5">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> Compra Viável
                        </span>
                      ) : (
                        <span className="bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[9px] font-black px-3 py-1.5 rounded-xl uppercase tracking-widest flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 animate-pulse" /> Atenção / Poupança Insuficiente
                        </span>
                      )}
                    </div>

                    <p className="text-base font-bold text-slate-100 leading-relaxed">
                      {feasibilityAnalysis?.feasible ? (
                        <span>
                          <strong>Excelente prognóstico!</strong> O seu saldo acumulado projetado ao longo de {analysisYear} até {MONTH_NAMES[feasibilityAnalysis?.targetMonthIdx || 0]} é de <strong>{formatCurrency(feasibilityAnalysis?.projectedPool || 0)}</strong> (somando sua poupança de {formatCurrency(selectedGoal.savedAmount)} + o saldo de caixa sobressalente do ano de {formatCurrency(feasibilityAnalysis?.projectedYearlySurplus || 0)}). Isso cobre com folga a compra do bem à vista!
                        </span>
                      ) : (
                        <span>
                          Até o mês de {MONTH_NAMES[feasibilityAnalysis?.targetMonthIdx || 0]}, o seu saldo sobressalente acumulado projetado é de <strong>{formatCurrency(feasibilityAnalysis?.projectedPool || 0)}</strong>. Como o bem custa {formatCurrency(selectedGoal.targetAmount)}, você terá uma <strong>diferença de {formatCurrency(feasibilityAnalysis?.missingAmount || 0)}</strong>.
                        </span>
                      )}
                    </p>

                    <div className="pt-4 border-t border-white/5 flex flex-col md:flex-row justify-between gap-4 text-xs font-semibold text-indigo-200">
                      <div>
                        <p className="text-[9px] uppercase tracking-wider text-indigo-400 leading-none">Tempo para o Prazo</p>
                        <p className="text-base font-black text-white mt-1">{feasibilityAnalysis?.monthsRemaining} meses de prazo</p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase tracking-wider text-indigo-400 leading-none">Aporte Mensal Adicional Indicado</p>
                        <p className="text-base font-black text-white mt-1">
                          {feasibilityAnalysis?.recommendedMonthlyAllocation && feasibilityAnalysis.recommendedMonthlyAllocation > 0 ? (
                            <span className="text-amber-300">{formatCurrency(feasibilityAnalysis.recommendedMonthlyAllocation)} / mês</span>
                          ) : (
                            <span className="text-emerald-400">Nenhum (Meta Garantida)</span>
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase tracking-wider text-indigo-400 leading-none">Média Saldo Mensal {analysisYear}</p>
                        <p className="text-base font-black text-white mt-1">{formatCurrency(feasibilityAnalysis?.annualSurplusAverage || 0)}</p>
                      </div>
                    </div>

                  </div>

                </div>
              </div>

              {/* TIMELINE DE FLUXO DE CAIXA ANUAL - 12 MONTH RESPONSIVE VIEW */}
              <div className="bg-white rounded-[2.5rem] border border-slate-200 p-6 shadow-sm space-y-4">
                <div className="flex justify-between items-center select-none border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-indigo-600" /> Linha do Tempo Macro: Ano {analysisYear}
                    </h3>
                    <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                      Clique em qualquer mês para analisar os salários/contas de luz/compras e desvendar o esqueleto de caixa!
                    </p>
                  </div>
                  
                  <span className="text-[9px] font-black uppercase text-indigo-600 bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-full shrink-0">
                    Clique para Expandir Detalhes
                  </span>
                </div>

                {/* The 12 Columns layout */}
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                  {annualCalculations.map((m, idx) => {
                    const isSelected = selectedBreakdownMonth === idx;
                    const isTargetMonth = indexMatchesGoalTargetMonth(selectedGoal.targetDate, idx);
                    const isSurplus = m.balance >= 0;

                    return (
                      <div 
                        key={idx}
                        onClick={() => setSelectedBreakdownMonth(idx)}
                        className={`p-3 rounded-2xl border text-left cursor-pointer transition-all relative ${isSelected ? 'border-indigo-600 bg-indigo-50/15 ring-2 ring-indigo-600/10' : 'border-slate-100 bg-slate-50 hover:bg-white hover:border-slate-200'}`}
                      >
                        {/* Target flag overlay decoration */}
                        {isTargetMonth && (
                          <span className="absolute -top-2 right-2 bg-indigo-600 text-white text-[7.5px] font-black tracking-widest uppercase px-2 py-0.5 rounded-full shadow-md flex items-center gap-0.5 animate-pulse">
                            Meta 🎯
                          </span>
                        )}

                        <p className="text-[10px] font-black text-slate-800 uppercase tracking-wide">
                          {m.monthName.slice(0, 3)}
                        </p>

                        <div className="mt-2.5 space-y-1">
                          <div className="flex justify-between text-[9px] font-semibold text-slate-400 leading-none">
                            <span>S. Mensal:</span>
                            <span className={`font-bold ${isSurplus ? 'text-emerald-500' : 'text-rose-500'}`}>
                              {isSurplus ? '+' : ''}{m.balance.toFixed(0)}
                            </span>
                          </div>
                          
                          <div className="flex justify-between text-[9.5px] font-semibold text-slate-400 leading-none">
                            <span>Acumulado:</span>
                            <span className={`font-black ${m.cumulative >= 0 ? 'text-indigo-600' : 'text-rose-600'}`}>
                              {formatCurrency(m.cumulative).split(',')[0]}
                            </span>
                          </div>
                        </div>

                        {/* Interactive underline indicator */}
                        <div className={`h-1 rounded-full mt-2.5 transition-all ${isSelected ? 'bg-indigo-600 w-full' : 'bg-transparent w-4 group-hover:bg-slate-350'}`}></div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* EXPANDED BREAKDOWN OF SELECT YEAR-MONTH CONTAS IN FLOW */}
              <div className="bg-slate-50 border border-slate-200 rounded-[2.5rem] p-6 shadow-inner animate-in slide-in-from-top-3 duration-300">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-4 mb-4">
                  <div>
                    <h4 className="text-xs font-black text-slate-600 uppercase tracking-widest flex items-center gap-1.5">
                      <ListFilter className="w-3.5 h-3.5 text-indigo-500" /> Raio-X Detalhado do Orçamento:
                    </h4>
                    <p className="text-sm font-black text-slate-800 tracking-tight mt-0.5">
                      PROJEÇÃO PARA {currentBreakdown.monthName.toUpperCase()} DE {analysisYear}
                    </p>
                  </div>

                  <div className="flex gap-4 text-xs font-black text-slate-700">
                    <span className="text-emerald-600 bg-white border px-3 py-1.5 rounded-xl">
                      Receitas: {formatCurrency(currentBreakdown.income)}
                    </span>
                    <span className="text-rose-600 bg-white border px-3 py-1.5 rounded-xl">
                      Despesas: {formatCurrency(currentBreakdown.expenses)}
                    </span>
                    <span className="text-indigo-700 bg-white border px-3 py-1.5 rounded-xl">
                      Saldo Livre: {formatCurrency(currentBreakdown.balance)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Left: Revenues */}
                  <div className="space-y-2">
                    <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">
                      💵 Receitas / Salários Previstos ({currentBreakdown.incomeList.length})
                    </p>
                    
                    {currentBreakdown.incomeList.length === 0 ? (
                      <p className="text-xs text-slate-400 bg-white p-3.5 rounded-2xl italic border border-slate-100">
                        Nenhuma entrada cadastrada para este mês.
                      </p>
                    ) : (
                      <div className="space-y-1.5 max-h-48 overflow-y-auto">
                        {currentBreakdown.incomeList.map((tx: any, tIdx: number) => (
                          <div key={tIdx} className="bg-white p-3 rounded-xl border border-slate-150 flex justify-between items-center">
                            <div>
                              <p className="text-xs font-black text-slate-800">{tx.description}</p>
                              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{tx.category || 'Salário'}</p>
                            </div>
                            <span className="text-xs font-black text-emerald-600 pr-1">+{formatCurrency(tx.amount)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right: Expenses */}
                  <div className="space-y-2">
                    <p className="text-[9px] font-black text-rose-500 uppercase tracking-widest">
                      🛒 Despesas Projetadas (Fixas & Parcelamentos: {currentBreakdown.expenseList.length})
                    </p>
                    
                    {currentBreakdown.expenseList.length === 0 ? (
                      <p className="text-xs text-slate-400 bg-white p-3.5 rounded-2xl italic border border-slate-100">
                        Nenhuma saída provisionada para este mês.
                      </p>
                    ) : (
                      <div className="space-y-1.5 max-h-48 overflow-y-auto">
                        {currentBreakdown.expenseList.map((tx: any, tIdx: number) => {
                          const isInstallment = tx.type === 'INSTALLMENT';
                          const isFixed = tx.type === 'FIXED_EXPENSE';
                          return (
                            <div key={tIdx} className="bg-white p-3 rounded-xl border border-slate-150 flex justify-between items-center">
                              <div>
                                <p className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                                  {tx.description}
                                  {isInstallment && (
                                    <span className="text-[7.5px] font-black uppercase text-indigo-700 bg-indigo-50 border border-indigo-100 px-1 py-0.5 rounded">Cartão {tx.currentInstallment ? `${tx.currentInstallment}/${tx.totalInstallments}` : 'Parcela'}</span>
                                  )}
                                  {isFixed && (
                                    <span className="text-[7.5px] font-black uppercase text-amber-700 bg-amber-50 border border-amber-100 px-1 py-0.5 rounded">Fixo</span>
                                  )}
                                </p>
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{tx.category}</p>
                              </div>
                              <span className="text-xs font-black text-rose-600 pr-1">-{formatCurrency(tx.amount)}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-slate-200/50 flex items-center gap-1.5 text-[10px] text-slate-400 font-semibold leading-relaxed">
                  <Info className="w-4 h-4 text-indigo-500 shrink-0" />
                  <span>
                    O sistema projeta automaticamente os seus **Salários** e **Contas Fixas** cadastrados no fluxo ao longo de todos os meses, aplicando as parcelas de cartão ativas apenas nos períodos correspondentes. Lance variáveis adicionais na aba Fluxo de Caixa para refinar ainda mais a projeção anual!
                  </span>
                </div>
              </div>

              {/* INTEGRATED: ATIVADOR DE COMPRA DIRETO NO FLUXO DE CAIXA DE OUTRO MÊS/CICLO */}
              <div className="bg-white rounded-[2.5rem] border border-slate-200 p-8 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                  <span className="bg-indigo-50 text-indigo-600 border border-indigo-100 text-[9px] font-black uppercase px-3 py-1.5 rounded-full flex items-center gap-1.5">
                    <Wallet className="w-3.5 h-3.5 animate-pulse" /> Integração com Total Autonomia de Ciclos e Datas
                  </span>
                </div>
                <h3 className="text-xl font-black text-slate-800 tracking-tight leading-none">Vincular/Comprar Objetivo e Lançar no Caixa</h3>
                <p className="text-xs font-semibold text-slate-400 mt-1.5 mb-6 leading-relaxed">
                  Decidiu comprar? Lance as respectivas despesas em um dos ciclos do seu Fluxo de Caixa de qualquer mês do ano. Você tem total liberdade para escolher a data exata ou o ciclo correspondente da conta!
                </p>

                <form onSubmit={handleIntegratePurchase} className="space-y-6">
                  
                  {/* Option form grid 1 (Modalidade) */}
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
                      1. Modalidade de Lançamento
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      
                      <div 
                        onClick={() => setIntegrationType('cash')}
                        className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center gap-3.5 ${integrationType === 'cash' ? 'border-indigo-600 bg-indigo-50/20 shadow-sm' : 'border-slate-100 bg-slate-50 hover:bg-slate-100'}`}
                      >
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${integrationType === 'cash' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300'}`}>
                          {integrationType === 'cash' && <span className="w-1.5 h-1.5 bg-white rounded-full"></span>}
                        </div>
                        <div>
                          <p className="text-xs font-black text-slate-800 uppercase tracking-wider">Lançar À Vista (Débito/Pix)</p>
                          <p className="text-[9.5px] font-bold text-slate-400 leading-snug mt-0.5">
                            Gasto pontual de <strong>{formatCurrency(selectedGoal.targetAmount)}</strong> integrado de uma só vez na data planejada.
                          </p>
                        </div>
                      </div>

                      <div 
                        onClick={() => setIntegrationType('installments')}
                        className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center gap-3.5 ${integrationType === 'installments' ? 'border-indigo-600 bg-indigo-50/20 shadow-sm' : 'border-slate-100 bg-slate-50 hover:bg-slate-100'}`}
                      >
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${integrationType === 'installments' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300'}`}>
                          {integrationType === 'installments' && <span className="w-1.5 h-1.5 bg-white rounded-full"></span>}
                        </div>
                        <div>
                          <p className="text-xs font-black text-slate-800 uppercase tracking-wider">Lançar Parcelado (Cartão de Crédito)</p>
                          <p className="text-[9.5px] font-bold text-slate-400 leading-snug mt-0.5">
                            Divide o montante automaticamente em parcelas mensais e cria a recorrência a partir do mês escolhido.
                          </p>
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* Quantity selector for installment if Credit requested */}
                  {integrationType === 'installments' && (
                    <div className="bg-slate-50 border border-slate-150 p-5 rounded-2xl space-y-3 animate-in slide-in-from-top-2 duration-200">
                      <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest">
                        Quantidade de Parcelas Recorrentes
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {[2, 3, 4, 5, 6, 8, 10, 12, 18].map((inst) => (
                          <button 
                            type="button"
                            key={inst}
                            onClick={() => setIntegrationInstallments(inst)}
                            className={`px-3.5 py-2 text-xs font-black border rounded-xl transition-all ${integrationInstallments === inst ? 'bg-indigo-600 text-white border-transparent shadow shadow-indigo-150' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                          >
                            {inst}x
                          </button>
                        ))}
                      </div>
                      <p className="text-[11px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-1">
                        <CreditCard className="w-3.5 h-3.5" /> Valor por mês: {integrationInstallments}x de {formatCurrency(selectedGoal.targetAmount / integrationInstallments)}
                      </p>
                    </div>
                  )}

                  {/* FULL AUTONOMY ON MONTHS AND CYCLES LAYOUT */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    
                    {/* Month selector autonomy */}
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                        2. Mês do Fluxo de Lançamento
                      </label>
                      <select 
                        value={integrationMonthIndex} 
                        onChange={e => setIntegrationMonthIndex(parseInt(e.target.value, 10))}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500 transition-all font-semibold"
                      >
                        {MONTH_NAMES.map((name, mIdx) => (
                          <option key={mIdx} value={mIdx}>
                            {name} de {analysisYear}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Cycle autonomy */}
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                        3. Ciclo ou Data Customizada
                      </label>
                      <select 
                        value={selectedCycle} 
                        onChange={e => setSelectedCycle(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500 transition-all font-semibold"
                      >
                        <option value="cycle1">Ciclo 01 a 09 (Registra no dia 05)</option>
                        <option value="cycle2">Ciclo 10 a 14 (Registra no dia 12)</option>
                        <option value="cycle3">Ciclo 15 em diante (Registra no dia 20)</option>
                        {availableCustomCyclesForMonth.map(c => (
                          <option key={c.id} value={c.id}>
                            {c.label} (Avulso - Dia {c.day.toString().padStart(2, '0')})
                          </option>
                        ))}
                        <option value="custom">📅 Data Customizada (Você escolhe o dia exato)</option>
                      </select>
                    </div>

                  </div>

                  {/* Conditional datepicker only shows on custom selection */}
                  {selectedCycle === 'custom' ? (
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-150 animate-in slide-in-from-top-2 duration-150">
                      <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Escolha o dia personalizado de compra no calendário:</label>
                      <input 
                        type="date"
                        required
                        value={customIntegrationDate}
                        onChange={e => setCustomIntegrationDate(e.target.value)}
                        className="px-4 py-3 bg-white border border-slate-200 rounded-xl text-xs font-black text-slate-700 focus:outline-none focus:border-indigo-500 w-full"
                      />
                    </div>
                  ) : (
                    <div className="bg-slate-50 border border-slate-150 p-4 rounded-xl flex items-center justify-between text-xs font-semibold text-slate-500">
                      <span>Data calculada automaticamente no Ciclo:</span>
                      <span className="font-black text-indigo-700 bg-white px-3 py-1 border rounded-lg">
                        {getCalculatedIntegrationDate().split('-').reverse().join('/')}
                      </span>
                    </div>
                  )}

                  {/* Category switcher and payment status row */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Categoria da Conta Lançada</label>
                      <select 
                        value={integrationCategory} 
                        onChange={e => setIntegrationCategory(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500 transition-all font-semibold"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.name}>{c.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-3 bg-slate-50 px-5 py-3 rounded-xl border border-slate-150">
                      <input 
                        type="checkbox" 
                        id="goal_paid_status" 
                        checked={integrationPaid}
                        onChange={e => setIntegrationPaid(e.target.checked)}
                        className="w-4.5 h-4.5 text-indigo-600 rounded bg-white border-slate-200 focus:ring-indigo-500 cursor-pointer"
                      />
                      <label htmlFor="goal_paid_status" className="text-xs font-black text-slate-700 cursor-pointer select-none">
                        Marcar como Conta Já Paga (Quitada)?
                        <span className="block text-[9px] font-semibold text-slate-400 mt-0.5 leading-normal">Se marcar "Sim", o saldo do fluxo atualiza imediatamente como já gasto.</span>
                      </label>
                    </div>
                  </div>

                  {/* Submission triggers */}
                  <button 
                    type="submit"
                    className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest rounded-2xl flex items-center justify-center gap-2 transition-all shadow-md active:scale-95"
                  >
                    Confirmar Aquisição & Integrar ao Fluxo de Caixa <ArrowRight className="w-4.5 h-4.5" />
                  </button>

                </form>

              </div>

            </>
          )}

        </div>

      </div>

    </div>
  );
};

// Helper to determine if a string date like "2026-11-20" falls on the given month index of the analysisYear
function indexMatchesGoalTargetMonth(dateStr: string | undefined, idx: number): boolean {
  if (!dateStr) return false;
  const parts = dateStr.split('-');
  if (parts.length < 2) return false;
  const m = parseInt(parts[1], 10) - 1;
  return m === idx;
}
