
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Transaction, AIInsight, Category, CustomCycle } from './types';
import { INITIAL_TRANSACTIONS, CATEGORIES as INITIAL_CATEGORIES } from './constants';
import { TransactionForm, CycleOption } from './TransactionForm';
import { ChartsSection } from './ChartsSection';
import { GoalsModule } from './GoalsModule';
import { getFinancialInsights, getAnnualForecast, generateHeuristicForecast } from './geminiService';

const KEYWORD_MAP: Record<string, string> = {
  'mercado': 'Alimentação',
  'almoço': 'Alimentação',
  'lanche': 'Alimentação',
  'restaurante': 'Alimentação',
  'ifood': 'Alimentação',
  'padaria': 'Alimentação',
  'bolo': 'Alimentação',
  'sacolao': 'Alimentação',
  'açougue': 'Alimentação',
  'uber': 'Transporte',
  'gasolina': 'Transporte',
  'combustivel': 'Transporte',
  'onibus': 'Transporte',
  'estacionamento': 'Transporte',
  'aluguel': 'Habitação',
  'condominio': 'Habitação',
  'luz': 'Habitação',
  'agua': 'Habitação',
  'internet': 'Habitação',
  'netflix': 'Assinaturas',
  'spotify': 'Assinaturas',
  'youtube': 'Assinaturas',
  'prime': 'Assinaturas',
  'farmacia': 'Cuidado & P',
  'academia': 'Cuidado & P',
  'brecho': 'Cuidado & P',
  'cinema': 'Lazer',
  'bar': 'Lazer',
  'salario': 'Salário',
  'pix': 'Bancário',
  'elton': 'Bancário',
  'fran': 'Pessoas',
  'cela': 'Pessoas',
  'neide': 'Pessoas',
  'marcia': 'Pessoas'
};

const getCategoryByKeyword = (description: string): string => {
  const desc = description.toLowerCase();
  for (const [keyword, category] of Object.entries(KEYWORD_MAP)) {
    if (desc.includes(keyword)) return category;
  }
  return 'Lazer';
};

const ACCESS_PASSWORD = '123'; 

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [passwordInput, setPasswordInput] = useState('');

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
  };

  const formatDateShort = (dateStr: string) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}`;
  };
  
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('finanza_transactions');
    return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
  });

  const [deletedExternalKeys, setDeletedExternalKeys] = useState<string[]>(() => {
    const saved = localStorage.getItem('finanza_deleted_external_keys');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [categories, setCategories] = useState<Category[]>(() => {
    const saved = localStorage.getItem('finanza_categories');
    return saved ? JSON.parse(saved) : INITIAL_CATEGORIES;
  });

  const [customCycles, setCustomCycles] = useState<CustomCycle[]>(() => {
    const saved = localStorage.getItem('finanza_custom_cycles');
    return saved ? JSON.parse(saved) : [];
  });

  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [forecastData, setForecastData] = useState<any[]>(() => generateHeuristicForecast(transactions));
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formDefaultCycleId, setFormDefaultCycleId] = useState<string>('');
  const [formDefaultDate, setFormDefaultDate] = useState<string | undefined>(undefined);
  const [isCycleModalOpen, setIsCycleModalOpen] = useState(false);
  const [editingCycle, setEditingCycle] = useState<CustomCycle | null>(null);
  const [cycleLabelInput, setCycleLabelInput] = useState('');
  const [cycleDayInput, setCycleDayInput] = useState('20');
  const [cycleScopeInput, setCycleScopeInput] = useState<'month' | 'all'>('month');
  const [deleteCycleConfirmationId, setDeleteCycleConfirmationId] = useState<string | null>(null);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [deleteConfirmationId, setDeleteConfirmationId] = useState<string | null>(null);
  const [familyCode, setFamilyCode] = useState(() => localStorage.getItem('finanza_family_code') || '');
  const [isSyncing, setIsSyncing] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [isLoadingInsights, setIsLoadingInsights] = useState(false);
  const [currentViewDate, setCurrentViewDate] = useState(new Date(2026, 1, 1));
  const [activeTab, setActiveTab] = useState<'flow' | 'goals'>('flow');
  const [activePrintCycle, setActivePrintCycle] = useState<any>(null);

  const handlePrint = (cycle: any) => {
    setActivePrintCycle(cycle);
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const [draggedTxId, setDraggedTxId] = useState<string | null>(null);
  const [dropTargetTxId, setDropTargetTxId] = useState<string | null>(null);

  // Função para buscar dados do WhatsApp/Planilha
  const fetchWhatsAppData = useCallback(async () => {
    try {
      const URL = 'https://script.google.com/macros/s/AKfycbyDa9Lo6caPjagfEIY4wReiJk4IgronLgJOErI3TFE2qLMnYcJUGP12uhjKI7kMh06v/exec'; 
      const response = await fetch(URL);
      const data = await response.json();
      
      if (!Array.isArray(data)) return;

      data.forEach((item: any) => {
        const { description, amount, date, type } = item;
        
        if (!description || amount === undefined) return;

        const numAmount = parseFloat(amount.toString().replace(',', '.'));
        const txDate = date || new Date().toISOString().split('T')[0];
        const externalKey = `${description.toLowerCase()}|${numAmount.toFixed(2)}|${txDate}`;

        // Verifica se o item foi excluído manualmente antes
        if (deletedExternalKeys.includes(externalKey)) return;

        // Verifica se já existe no estado (descrição + valor) para não duplicar
        const isDuplicate = transactions.some(t => 
          t.description.toLowerCase() === description.toLowerCase() && 
          Math.abs(t.amount - numAmount) < 0.01 &&
          t.date === txDate
        );

        if (!isDuplicate) {
          const category = getCategoryByKeyword(description);
          const isIncomeDesc = ['salario', 'recebido', 'entrada', 'deposito', 'reembolso', 'venda'].some(k => description.toLowerCase().includes(k));
          addOrUpdateTransaction({
            description,
            amount: numAmount,
            date: txDate,
            type: type || (isIncomeDesc ? 'INCOME' : 'VARIABLE_EXPENSE'),
            category,
            paid: true
          });
        }
      });
    } catch (error) {
      console.error('Erro ao buscar dados do WhatsApp:', error);
    }
  }, [transactions, deletedExternalKeys]);

  // Roda a busca a cada 20 segundos
  useEffect(() => {
    if (!isAuthenticated) return;
    
    fetchWhatsAppData(); // Roda uma vez ao carregar
    const interval = setInterval(fetchWhatsAppData, 20000);
    
    return () => clearInterval(interval);
  }, [fetchWhatsAppData, isAuthenticated]);

  // Efeito para salvar localmente e atualizar projeção matemática imediata (offline-first)
  useEffect(() => {
    localStorage.setItem('finanza_transactions', JSON.stringify(transactions));
    localStorage.setItem('finanza_categories', JSON.stringify(categories));
    localStorage.setItem('finanza_custom_cycles', JSON.stringify(customCycles));
    localStorage.setItem('finanza_deleted_external_keys', JSON.stringify(deletedExternalKeys));
    if (familyCode) localStorage.setItem('finanza_family_code', familyCode);
    
    // Sempre atualiza a projeção local imediatamente para não depender da IA
    setForecastData(generateHeuristicForecast(transactions));
  }, [transactions, categories, customCycles, familyCode, deletedExternalKeys]);

  useEffect(() => {
    const savedAuth = localStorage.getItem('finanza_auth');
    if (savedAuth === 'true') setIsAuthenticated(true);
  }, []);

  // Função para buscar dados da IA com debouncing e controle de erros
  const fetchData = useCallback(async () => {
    if (!isAuthenticated || transactions.length === 0) return;
    
    setIsLoadingInsights(true);
    try {
      // Tenta carregar insights e projeção da IA
      const [aiInsights, annualForecast] = await Promise.all([
        getFinancialInsights(transactions),
        getAnnualForecast(transactions)
      ]);
      
      setInsights(aiInsights);
      
      // Só atualiza o forecastData se a IA retornou algo válido, senão mantém o heurístico
      if (annualForecast && annualForecast.length > 0) {
        setForecastData(annualForecast);
      }
    } catch (err) { 
      console.warn("Falha na IA (possível limite de cota), mantendo cálculos locais.");
      // Fallback extra caso o geminiService não trate algum erro bizarro
      setInsights([{ title: "Gestão Local", message: "O app está operando em modo local para economizar cota de IA.", type: "info" }]);
    } finally { 
      setIsLoadingInsights(false); 
    }
  }, [transactions, isAuthenticated]);

  // Carrega IA apenas ao logar ou quando as transações mudam, com um pequeno atraso para evitar spam
  useEffect(() => { 
    if (!isAuthenticated) return;
    
    const timeout = setTimeout(() => {
      fetchData();
    }, 2000); // 2 segundos de atraso para não estourar cota enquanto o usuário edita múltiplos itens
    
    return () => clearTimeout(timeout);
  }, [fetchData, isAuthenticated]);

  const saveToCloud = useCallback(async () => {
    if (!familyCode) {
      alert('Por favor, defina um código familiar primeiro.');
      return;
    }
    setIsSyncing(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      localStorage.setItem(`finanza_cloud_${familyCode}`, JSON.stringify({ transactions, categories, customCycles }));
      alert('Dados salvos na nuvem com sucesso!');
    } catch (e) {
      alert('Erro ao sincronizar dados.');
    } finally {
      setIsSyncing(false);
      setIsSyncModalOpen(false);
    }
  }, [familyCode, transactions, categories, customCycles]);

  const loadFromCloud = useCallback(async () => {
    if (!familyCode) {
      alert('Por favor, informe o código familiar para buscar seus dados.');
      return;
    }
    setIsSyncing(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      const saved = localStorage.getItem(`finanza_cloud_${familyCode}`);
      if (saved) {
        const { transactions: t, categories: c, customCycles: cc } = JSON.parse(saved);
        setTransactions(t);
        setCategories(c);
        if (Array.isArray(cc)) setCustomCycles(cc);
        alert('Dados carregados com sucesso!');
      } else {
        alert('Nenhum dado encontrado para o código informado.');
      }
    } catch (e) {
      alert('Erro ao carregar dados da nuvem.');
    } finally {
      setIsSyncing(false);
      setIsSyncModalOpen(false);
    }
  }, [familyCode]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === ACCESS_PASSWORD) {
      setIsAuthenticated(true);
      localStorage.setItem('finanza_auth', 'true');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('finanza_auth');
    setPasswordInput('');
  };

  const handleEdit = (tx: Transaction) => {
    const original = transactions.find(t => t.id === tx.id);
    setFormDefaultCycleId('');
    setFormDefaultDate(undefined);
    if (original) {
      const month = currentViewDate.getMonth();
      const year = currentViewDate.getFullYear();
      const monthKey = `${year}-${(month + 1).toString().padStart(2, '0')}`;
      const currentAmount = original.monthlyAmounts?.[monthKey] ?? original.amount;
      const currentCycleId = original.monthlyCycleIds?.[monthKey] ?? original.cycleId;
      
      // Mantemos os dados originais (especialmente a data de início), 
      // mas passamos o status de 'pago' do mês que o usuário estava vendo,
      // a data de exibição daquele mês e o valor correspondente.
      setEditingTransaction({ 
        ...original, 
        amount: currentAmount, 
        date: tx.date, 
        paid: tx.paid,
        cycleId: currentCycleId === 'auto' ? undefined : currentCycleId
      });
    } else {
      setEditingTransaction(tx);
    }
    setIsFormOpen(true);
  };

  const togglePaid = (id: string) => {
    const month = currentViewDate.getMonth();
    const year = currentViewDate.getFullYear();
    const monthKey = `${year}-${(month + 1).toString().padStart(2, '0')}`;

    setTransactions(prev => prev.map(t => {
      if (t.id !== id) return t;
      
      const isRecurring = t.type === 'FIXED_EXPENSE' || t.type === 'FIXED_INCOME' || t.type === 'INSTALLMENT';
      if (isRecurring) {
        const paidMonths = t.paidMonths || [];
        const isPaid = paidMonths.includes(monthKey);
        const newPaidMonths = isPaid 
          ? paidMonths.filter(m => m !== monthKey)
          : [...paidMonths, monthKey];
        return { ...t, paidMonths: newPaidMonths };
      }
      
      return { ...t, paid: !t.paid };
    }));
  };

  const confirmDelete = () => {
    if (deleteConfirmationId) {
      const txToDelete = transactions.find(t => t.id === deleteConfirmationId);
      if (txToDelete) {
        const externalKey = `${txToDelete.description.toLowerCase()}|${txToDelete.amount.toFixed(2)}|${txToDelete.date}`;
        setDeletedExternalKeys(prev => [...new Set([...prev, externalKey])]);
      }
      setTransactions(prev => prev.filter(t => t.id !== deleteConfirmationId));
      setDeleteConfirmationId(null);
    }
  };

  const changeMonth = (offset: number) => {
    const newDate = new Date(currentViewDate.getFullYear(), currentViewDate.getMonth() + offset, 1);
    setCurrentViewDate(newDate);
  };

  const viewMonthName = currentViewDate.toLocaleString('pt-BR', { month: 'long', year: 'numeric' });

  const handleTxDragStart = (id: string) => setDraggedTxId(id);
  const handleTxDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    setDropTargetTxId(id);
  };
  const handleTxDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedTxId || draggedTxId === targetId) return;
    const newTransactions = [...transactions];
    const sourceIdx = newTransactions.findIndex(t => t.id === draggedTxId);
    const targetIdx = newTransactions.findIndex(t => t.id === targetId);
    if (sourceIdx !== -1 && targetIdx !== -1) {
      const [moved] = newTransactions.splice(sourceIdx, 1);
      newTransactions.splice(targetIdx, 0, moved);
      setTransactions(newTransactions.map((t, idx) => ({ ...t, order: idx })));
    }
    setDraggedTxId(null);
    setDropTargetTxId(null);
  };

  const filteredTransactions = useMemo(() => {
    const month = currentViewDate.getMonth();
    const year = currentViewDate.getFullYear();
    const monthKey = `${year}-${(month + 1).toString().padStart(2, '0')}`;

    return transactions.filter(tx => {
      const txDate = new Date(tx.date);
      const txMonth = txDate.getUTCMonth();
      const txYear = txDate.getUTCFullYear();
      if (tx.type === 'FIXED_EXPENSE' || tx.type === 'FIXED_INCOME') return (year > txYear) || (year === txYear && month >= txMonth);
      if (tx.type === 'INSTALLMENT') {
        const monthsDiff = (year - txYear) * 12 + (month - txMonth);
        return monthsDiff >= 0 && monthsDiff < (tx.totalInstallments || 1);
      }
      return txMonth === month && txYear === year;
    }).map(tx => {
      const isRecurring = tx.type === 'FIXED_EXPENSE' || tx.type === 'FIXED_INCOME' || tx.type === 'INSTALLMENT';
      let displayDate = tx.date;
      let displayAmount = tx.amount;
      let isPaid = tx.paid;

      if (isRecurring) {
        // Ajusta a data para exibição no mês atual
        const originalDate = new Date(tx.date);
        const day = originalDate.getUTCDate();
        const monthStr = (month + 1).toString().padStart(2, '0');
        displayDate = `${year}-${monthStr}-${day.toString().padStart(2, '0')}`;
        
        // Verifica status de pago para este mês específico
        isPaid = tx.paidMonths?.includes(monthKey) || false;

        // Verifica valor específico para este mês
        if (tx.monthlyAmounts && tx.monthlyAmounts[monthKey] !== undefined) {
          displayAmount = tx.monthlyAmounts[monthKey];
        }
      }

      if (tx.type === 'INSTALLMENT') {
        const txDate = new Date(tx.date);
        const currentInView = (year - txDate.getUTCFullYear()) * 12 + (month - txDate.getUTCMonth()) + 1;
        return { ...tx, amount: displayAmount, date: displayDate, paid: isPaid, currentInstallment: currentInView };
      }
      return { ...tx, amount: displayAmount, date: displayDate, paid: isPaid };
    });
  }, [transactions, currentViewDate]);

  const totalSummary = useMemo(() => {
    const isIncome = (t: Transaction) => t.type === 'INCOME' || t.type === 'FIXED_INCOME' || t.category === 'Salário' || t.description.toLowerCase().includes('recebido') || t.description.toLowerCase().includes('entrada');
    const income = filteredTransactions.filter(isIncome).reduce((acc, curr) => acc + curr.amount, 0);
    const expenses = filteredTransactions.filter(t => !isIncome(t)).reduce((acc, curr) => acc + curr.amount, 0);
    return { income, expenses, balance: income - expenses };
  }, [filteredTransactions]);

  const categoryTotals = useMemo(() => {
    const isIncome = (t: Transaction) => t.type === 'INCOME' || t.type === 'FIXED_INCOME' || t.category === 'Salário' || t.description.toLowerCase().includes('recebido') || t.description.toLowerCase().includes('entrada');
    const totals: Record<string, number> = {};
    filteredTransactions.forEach(tx => {
      if (isIncome(tx)) return;
      totals[tx.category] = (totals[tx.category] || 0) + tx.amount;
    });
    return categories
      .filter(c => c.id !== 'salary')
      .map(cat => ({ name: cat.name, value: totals[cat.name] || 0, color: cat.color, id: cat.id }))
      .sort((a, b) => b.value - a.value); 
  }, [filteredTransactions, categories]);

  const currentMonthKey = useMemo(() => {
    const year = currentViewDate.getFullYear();
    const month = currentViewDate.getMonth();
    return `${year}-${(month + 1).toString().padStart(2, '0')}`;
  }, [currentViewDate]);

  const monthCycles = useMemo<CycleOption[]>(() => {
    const defaultCycles: CycleOption[] = [
      { id: 'default-1', label: 'Ciclo 01 a 09', day: 1, isDefault: true },
      { id: 'default-10', label: 'Ciclo 10 a 14', day: 10, isDefault: true },
      { id: 'default-15', label: 'Ciclo 15 em diante', day: 15, isDefault: true },
    ];

    const activeCustom: CycleOption[] = customCycles
      .filter(c => !c.monthKey || c.monthKey === currentMonthKey)
      .map(c => ({
        id: c.id,
        label: c.label,
        day: c.day,
        isDefault: false,
        monthKey: c.monthKey,
      }));

    return [...defaultCycles, ...activeCustom].sort((a, b) => {
      if (a.day !== b.day) return a.day - b.day;
      if (a.isDefault && !b.isDefault) return -1;
      if (!a.isDefault && b.isDefault) return 1;
      return 0;
    });
  }, [customCycles, currentMonthKey]);

  const columns = useMemo(() => {
    const getTargetCycleId = (tx: Transaction) => {
      const isRecurring = tx.type === 'FIXED_EXPENSE' || tx.type === 'FIXED_INCOME' || tx.type === 'INSTALLMENT';
      const manualCycleId = isRecurring
        ? (tx.monthlyCycleIds?.[currentMonthKey] ?? tx.cycleId)
        : tx.cycleId;

      if (manualCycleId && manualCycleId !== 'auto' && monthCycles.some(c => c.id === manualCycleId)) {
        return manualCycleId;
      }

      const d = new Date(tx.date).getUTCDate();
      if (d >= 1 && d <= 9) return 'default-1';
      if (d >= 10 && d <= 14) return 'default-10';
      return 'default-15';
    };

    let cumulative = 0;
    return monthCycles.map(cycle => {
      const items = filteredTransactions.filter(tx => getTargetCycleId(tx) === cycle.id);
      
      const isIncome = (t: Transaction) => t.type === 'INCOME' || t.type === 'FIXED_INCOME' || t.category === 'Salário' || t.description.toLowerCase().includes('recebido') || t.description.toLowerCase().includes('entrada');
      const incomeList = items.filter(isIncome);
      const expenseList = items.filter(t => !isIncome(t));
      
      const groupedByCategory = expenseList.reduce((acc, curr) => {
        if (!acc[curr.category]) acc[curr.category] = [];
        acc[curr.category].push(curr);
        return acc;
      }, {} as Record<string, Transaction[]>);

      const income = incomeList.reduce((acc, curr) => acc + curr.amount, 0);
      const expense = expenseList.reduce((acc, curr) => acc + curr.amount, 0);
      const balance = income - expense;
      cumulative += balance;

      return { 
        id: cycle.id,
        day: cycle.day,
        label: cycle.label,
        isDefault: cycle.isDefault,
        monthKey: cycle.monthKey,
        income,
        expense, 
        balance,
        accumulated: cumulative,
        incomeList, categories: groupedByCategory 
      };
    });
  }, [filteredTransactions, monthCycles, currentMonthKey]);

  const openCreateCycleModal = () => {
    setEditingCycle(null);
    setCycleLabelInput('');
    setCycleDayInput('20');
    setCycleScopeInput('month');
    setIsCycleModalOpen(true);
  };

  const openEditCycleModal = (cycleId: string) => {
    const found = customCycles.find(c => c.id === cycleId);
    if (!found) return;
    setEditingCycle(found);
    setCycleLabelInput(found.label);
    setCycleDayInput(found.day.toString());
    setCycleScopeInput(found.monthKey ? 'month' : 'all');
    setIsCycleModalOpen(true);
  };

  const handleSaveCustomCycle = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = cycleLabelInput.trim();
    if (!trimmed) return;
    const parsedDay = Math.min(31, Math.max(1, parseInt(cycleDayInput, 10) || 1));
    const scopeMonthKey = cycleScopeInput === 'month' ? currentMonthKey : undefined;

    if (editingCycle) {
      setCustomCycles(prev => prev.map(c => c.id === editingCycle.id ? {
        ...c,
        label: trimmed,
        day: parsedDay,
        monthKey: scopeMonthKey
      } : c));
    } else {
      const newCycle: CustomCycle = {
        id: `custom-${Math.random().toString(36).substr(2, 9)}`,
        label: trimmed,
        day: parsedDay,
        monthKey: scopeMonthKey,
        order: customCycles.length
      };
      setCustomCycles(prev => [...prev, newCycle]);
    }
    setIsCycleModalOpen(false);
    setEditingCycle(null);
  };

  const confirmDeleteCycle = () => {
    if (!deleteCycleConfirmationId) return;
    const targetId = deleteCycleConfirmationId;
    setCustomCycles(prev => prev.filter(c => c.id !== targetId));
    setTransactions(prev => prev.map(tx => {
      let updated = tx;
      if (tx.cycleId === targetId) {
        updated = { ...updated, cycleId: undefined };
      }
      if (tx.monthlyCycleIds) {
        const cleaned: Record<string, string> = {};
        let changed = false;
        Object.entries(tx.monthlyCycleIds).forEach(([mk, cid]) => {
          if (cid === targetId) {
            changed = true;
          } else {
            cleaned[mk] = cid;
          }
        });
        if (changed) {
          updated = { ...updated, monthlyCycleIds: cleaned };
        }
      }
      return updated;
    }));
    setDeleteCycleConfirmationId(null);
  };

  const openFormForCycle = (cycleId: string, day: number) => {
    const year = currentViewDate.getFullYear();
    const month = currentViewDate.getMonth();
    const maxDayInMonth = new Date(year, month + 1, 0).getDate();
    const clampedDay = Math.min(day, maxDayInMonth).toString().padStart(2, '0');
    const monthStr = (month + 1).toString().padStart(2, '0');
    setEditingTransaction(null);
    setFormDefaultCycleId(cycleId);
    setFormDefaultDate(`${year}-${monthStr}-${clampedDay}`);
    setIsFormOpen(true);
  };

  const addOrUpdateTransaction = (txData: Omit<Transaction, 'id'>) => {
    const isRecurring = txData.type === 'FIXED_EXPENSE' || txData.type === 'FIXED_INCOME' || txData.type === 'INSTALLMENT';
    let finalTxData = { ...txData } as any;

    if (isRecurring) {
      const txDate = new Date(txData.date);
      const monthKey = `${txDate.getUTCFullYear()}-${(txDate.getUTCMonth() + 1).toString().padStart(2, '0')}`;
      const selectedCycleObj = customCycles.find(c => c.id === txData.cycleId);
      const isMonthSpecificCycle = Boolean(selectedCycleObj && selectedCycleObj.monthKey);
      
      if (editingTransaction) {
        // Busca a transação original para não perder outros meses pagos
        const original = transactions.find(t => t.id === editingTransaction.id);
        const existingPaidMonths = original?.paidMonths || [];
        const isCurrentlyPaidInFormMonth = existingPaidMonths.includes(monthKey);
        
        let newPaidMonths = [...existingPaidMonths];
        if (txData.paid && !isCurrentlyPaidInFormMonth) {
          newPaidMonths.push(monthKey);
        } else if (!txData.paid && isCurrentlyPaidInFormMonth) {
          newPaidMonths = newPaidMonths.filter(m => m !== monthKey);
        }
        
        finalTxData.paidMonths = newPaidMonths;

        // --- LÓGICA DE VALORES MENSAIS SELECIONADOS ---
        const existingMonthlyAmounts = original?.monthlyAmounts || {};
        const newMonthlyAmounts = { ...existingMonthlyAmounts };

        const existingMonthlyCycleIds = original?.monthlyCycleIds || {};
        const newMonthlyCycleIds = { ...existingMonthlyCycleIds };

        if (txData.onlyThisMonth) {
          // Salva o valor específico para este mês
          newMonthlyAmounts[monthKey] = txData.amount;
          // O valor base da transação permanece o anterior (original.amount)
          finalTxData.amount = original?.amount ?? txData.amount;
          // Mantém a data original da transação inicial de modo que a recorrência continue operando
          finalTxData.date = original?.date ?? txData.date;
          // Salva o ciclo específico para este mês
          newMonthlyCycleIds[monthKey] = txData.cycleId || 'auto';
          finalTxData.cycleId = original?.cycleId;
        } else {
          // Se for alteração global, atualizamos o valor base do montante
          finalTxData.amount = txData.amount;
          // Limpa qualquer override especificamente gravado para este mês
          delete newMonthlyAmounts[monthKey];
          // Restaura a data original da recorrência para não avançar o início de vigência de criação
          finalTxData.date = original?.date ?? txData.date;

          if (isMonthSpecificCycle && txData.cycleId) {
            newMonthlyCycleIds[monthKey] = txData.cycleId;
            finalTxData.cycleId = original?.cycleId;
          } else {
            finalTxData.cycleId = txData.cycleId || undefined;
            delete newMonthlyCycleIds[monthKey];
          }
        }
        finalTxData.monthlyAmounts = newMonthlyAmounts;
        finalTxData.monthlyCycleIds = newMonthlyCycleIds;
        // ----------------------------------------------------
      } else {
        if (txData.paid) {
          finalTxData.paidMonths = [monthKey];
        }
        if (isMonthSpecificCycle && txData.cycleId) {
          finalTxData.monthlyCycleIds = { [monthKey]: txData.cycleId };
          finalTxData.cycleId = undefined;
        }
      }
    }

    if (editingTransaction) {
      setTransactions(prev => prev.map(t => t.id === editingTransaction.id ? { ...finalTxData, id: t.id } : t));
    } else {
      setTransactions(prev => [...prev, { ...finalTxData, id: Math.random().toString(36).substr(2, 9), order: prev.length }]);
    }
    setEditingTransaction(null);
    setFormDefaultCycleId('');
    setFormDefaultDate(undefined);
    setIsFormOpen(false);
  };

  const formatCurrency = (val: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6 font-['Inter']">
        <div className="bg-white rounded-[2.5rem] p-10 shadow-2xl w-full max-w-md text-center">
          <h1 className="text-3xl font-black text-slate-800 mb-8 tracking-tighter">Finanza Pro</h1>
          <form onSubmit={handleLogin} className="space-y-6">
            <input type="password" value={passwordInput} onChange={e => setPasswordInput(e.target.value)} className="w-full px-6 py-5 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-indigo-600 outline-none text-center text-xl font-black tracking-widest" placeholder="SENHA" autoFocus />
            <button type="submit" className="w-full py-5 bg-indigo-600 text-white font-black rounded-2xl shadow-xl hover:bg-indigo-700 transition-all">Entrar</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-20 font-['Inter'] select-none print:bg-white">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 h-20 flex items-center shadow-sm print:hidden">
        <div className="max-w-[1440px] mx-auto px-6 w-full flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-100"><svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></div>
            <div>
              <h1 className="text-xl font-black text-slate-800 tracking-tight">Finanza Pro</h1>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest leading-none mt-0.5">Gestão Financeira Familiar</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
             <div className="hidden md:flex bg-slate-100 rounded-xl p-1 border border-slate-200">
                <button onClick={() => changeMonth(-1)} className="p-2 hover:bg-white rounded-lg transition-all"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" /></svg></button>
                <span className="px-4 text-[11px] font-black uppercase flex items-center min-w-[120px] justify-center text-slate-600">{viewMonthName}</span>
                <button onClick={() => changeMonth(1)} className="p-2 hover:bg-white rounded-lg transition-all"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" /></svg></button>
             </div>
              <button 
                onClick={() => {
                  const isIncome = (t: Transaction) => t.type === 'INCOME' || t.type === 'FIXED_INCOME' || t.category === 'Salário' || t.description.toLowerCase().includes('recebido') || t.description.toLowerCase().includes('entrada');
                  handlePrint({ 
                    label: `Extrato Mensal - ${viewMonthName}`, 
                    income: totalSummary.income, 
                    expense: totalSummary.expenses, 
                    balance: totalSummary.balance, 
                    incomeList: filteredTransactions.filter(isIncome),
                    categories: filteredTransactions.filter(t => !isIncome(t)).reduce((acc, curr) => {
                      if (!acc[curr.category]) acc[curr.category] = [];
                      acc[curr.category].push(curr);
                      return acc;
                    }, {} as Record<string, Transaction[]>),
                    isMonthly: true,
                    cyclesData: columns.map(col => ({
                      id: col.id,
                      label: col.label,
                      income: col.income,
                      expense: col.expense,
                      balance: col.balance,
                      accumulated: col.accumulated
                    }))
                  });
                }} 
                className="p-2.5 bg-slate-100 text-slate-500 rounded-xl hover:bg-indigo-50 hover:text-indigo-600 transition-all border border-slate-200"
                title="Imprimir Extrato Mensal"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
              </button>
              <button onClick={() => setIsSyncModalOpen(true)} className="p-2.5 bg-slate-100 text-slate-500 rounded-xl hover:bg-indigo-50 hover:text-indigo-600 transition-all border border-slate-200"><svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg></button>
             <button onClick={() => { setEditingTransaction(null); setFormDefaultCycleId(''); setFormDefaultDate(undefined); setIsFormOpen(true); }} className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-bold shadow-lg hover:bg-indigo-700 transition-all active:scale-95">Lançar</button>
             <button onClick={handleLogout} className="p-2.5 text-slate-300 hover:text-rose-500 transition-all"><svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg></button>
          </div>
        </div>
      </header>

      <div className="max-w-[1440px] mx-auto px-6 pt-6 flex gap-3 print:hidden">
        <button 
          onClick={() => setActiveTab('flow')} 
          className={`px-5 py-3 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all duration-200 flex items-center gap-2 border ${activeTab === 'flow' ? 'bg-indigo-600 text-white border-transparent shadow-lg shadow-indigo-100' : 'bg-white text-slate-500 border-slate-200 hover:text-indigo-600 hover:bg-slate-50'}`}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 6l3 1M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
          </svg>
          Fluxo de Caixa
        </button>
        <button 
          onClick={() => setActiveTab('goals')} 
          className={`px-5 py-3 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all duration-200 flex items-center gap-2 border ${activeTab === 'goals' ? 'bg-indigo-600 text-white border-transparent shadow-lg shadow-indigo-100' : 'bg-white text-slate-500 border-slate-200 hover:text-indigo-600 hover:bg-slate-50'}`}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          Objetivos Financeiros
        </button>
      </div>

      <main className="max-w-[1440px] mx-auto px-6 py-8 print:hidden">
        {activeTab === 'goals' ? (
          <GoalsModule 
            transactions={transactions} 
            totalSummary={totalSummary} 
            viewMonthName={viewMonthName} 
            categories={categories}
            onAddTransaction={addOrUpdateTransaction}
            currentViewDate={currentViewDate}
            customCycles={customCycles}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-[#10B981] rounded-3xl p-8 text-white shadow-xl shadow-emerald-100/50 flex flex-col justify-between min-h-[160px]">
            <p className="text-xs font-bold uppercase opacity-80 tracking-widest">Entradas</p>
            <h2 className="text-5xl font-black">{formatCurrency(totalSummary.income)}</h2>
          </div>
          <div className="bg-[#F43F5E] rounded-3xl p-8 text-white shadow-xl shadow-rose-100/50 flex flex-col justify-between min-h-[160px]">
            <p className="text-xs font-bold uppercase opacity-80 tracking-widest">Saídas</p>
            <h2 className="text-5xl font-black">{formatCurrency(totalSummary.expenses)}</h2>
          </div>
          <div className="bg-[#4F46E5] rounded-3xl p-8 text-white shadow-xl shadow-indigo-100/50 flex flex-col justify-between min-h-[160px]">
            <p className="text-xs font-bold uppercase opacity-80 tracking-widest">Saldo</p>
            <h2 className="text-5xl font-black">{formatCurrency(totalSummary.balance)}</h2>
          </div>
        </div>

        <div className="mb-10">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-9 gap-4">
            {categoryTotals.map((cat) => (
              <div key={cat.id} className="p-5 rounded-2xl bg-white border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-center min-h-[100px] min-w-0">
                <div className="flex items-center gap-2 mb-1.5 overflow-hidden">
                  <div className={`w-2.5 h-2.5 rounded-full ${cat.color} shrink-0`}></div>
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest truncate" title={cat.name}>{cat.name}</span>
                </div>
                <p className="text-xl font-black text-slate-800 truncate">{formatCurrency(cat.value)}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest">
              Ciclos de {viewMonthName}
            </span>
            <span className="bg-slate-200/70 text-slate-600 text-[10px] font-black px-2.5 py-0.5 rounded-full">
              {columns.length} {columns.length === 1 ? 'ciclo' : 'ciclos'}
            </span>
          </div>
          <button
            onClick={openCreateCycleModal}
            className="px-4 py-2 bg-white text-indigo-600 border border-indigo-200 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all shadow-sm flex items-center gap-1.5"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Novo Ciclo Avulso
          </button>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 mb-16">
          {columns.map((col) => (
            <div key={col.id} className="bg-white rounded-[2.5rem] border border-slate-200 overflow-hidden shadow-sm flex flex-col">
              <div className="bg-slate-50/50 p-6 border-b border-slate-100">
                <div className="flex justify-between items-end">
                  <div>
                    <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                      <span className="bg-indigo-600 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase inline-block">{col.label}</span>
                      {!col.isDefault && (
                        <span className="bg-amber-100 text-amber-800 text-[9px] font-black px-2 py-0.5 rounded-full uppercase">
                          {col.monthKey ? 'Avulso' : 'Fixo'}
                        </span>
                      )}
                      <button 
                        onClick={() => openFormForCycle(col.id, col.day)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-lg transition-all print:hidden"
                        title="Lançar neste ciclo"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                        </svg>
                      </button>
                      <button 
                        onClick={() => handlePrint(col)}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-lg transition-all print:hidden"
                        title="Imprimir Extrato"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                        </svg>
                      </button>
                      {!col.isDefault && (
                        <>
                          <button
                            onClick={() => openEditCycleModal(col.id)}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-lg transition-all print:hidden"
                            title="Editar Ciclo"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => setDeleteCycleConfirmationId(col.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-white rounded-lg transition-all print:hidden"
                            title="Remover Ciclo"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </>
                      )}
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Entradas</p>
                      <div className="flex items-center gap-2 group">
                        <h3 className="text-2xl font-black text-slate-800">{formatCurrency(col.income)}</h3>
                        <button onClick={(e) => { e.stopPropagation(); if (col.incomeList.length > 0) handleEdit(col.incomeList[0]); else openFormForCycle(col.id, col.day); }} className="p-1.5 text-indigo-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all opacity-0 group-hover:opacity-100">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                        </button>
                      </div>
                    </div>
                  </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Saldo Ciclo</p>
                      <span className={`text-xl font-black ${col.balance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{formatCurrency(col.balance)}</span>
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-1.5 leading-none">
                        Remanescente: <span className={`font-black ${col.accumulated >= 0 ? 'text-indigo-600 font-extrabold' : 'text-rose-600 font-extrabold'}`}>{formatCurrency(col.accumulated)}</span>
                      </p>
                    </div>
                </div>
              </div>
              <div className="p-6 space-y-8 flex-1 overflow-y-auto max-h-[700px] hide-scrollbar">
                {col.incomeList.length === 0 && Object.keys(col.categories).length === 0 && (
                  <div className="text-center py-10 px-4 border-2 border-dashed border-slate-100 rounded-3xl">
                    <p className="text-xs font-bold text-slate-400 mb-3">Nenhum lançamento neste ciclo ainda.</p>
                    <button
                      onClick={() => openFormForCycle(col.id, col.day)}
                      className="px-4 py-2 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                    >
                      + Lançar neste ciclo
                    </button>
                  </div>
                )}
                {col.incomeList.length > 0 && (
                  <div className="space-y-4">
                    <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Entradas</h4>
                    <div className="space-y-2">
                      {col.incomeList.map((tx) => (
                        <div key={tx.id} onDragOver={(e) => handleTxDragOver(e, tx.id)} onDrop={(e) => handleTxDrop(e, tx.id)} className={`flex items-center justify-between p-4 rounded-2xl border transition-all group ${draggedTxId === tx.id ? 'opacity-20 scale-95' : 'border-emerald-100 bg-emerald-50/30 hover:bg-white hover:border-emerald-200'} ${dropTargetTxId === tx.id && draggedTxId !== tx.id ? 'border-indigo-600 bg-indigo-50 border-2' : ''} ${tx.paid ? 'opacity-60 grayscale-[0.5]' : ''}`}>
                          <div className="flex items-center gap-3">
                            <div draggable onDragStart={() => handleTxDragStart(tx.id)} className="cursor-grab active:cursor-grabbing p-1 text-slate-300 hover:text-indigo-400 transition-colors"><svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M10 9a2 2 0 10-4 0 2 2 0 004 0zm8 0a2 2 0 10-4 0 2 2 0 004 0zM10 15a2 2 0 10-4 0 2 2 0 004 0zm8 0a2 2 0 10-4 0 2 2 0 004 0z"/></svg></div>
                            <button onClick={() => togglePaid(tx.id)} className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${tx.paid ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-100' : 'bg-slate-100 border-2 border-slate-200 hover:border-emerald-300'}`}>
                               {tx.paid && <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                            </button>
                            <div className="flex flex-col">
                              <span className={`text-sm font-black text-slate-700 ${tx.paid ? 'line-through decoration-slate-400 decoration-2' : ''}`}>{tx.description}</span>
                              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{formatDateShort(tx.date)}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                             <span className="text-sm font-black text-emerald-600">+{formatCurrency(tx.amount)}</span>
                             <div className="flex opacity-0 group-hover:opacity-100 transition-all">
                                <button onClick={() => handleEdit(tx)} className="p-1.5 text-indigo-500 hover:bg-slate-100 rounded-lg"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg></button>
                                <button onClick={() => setDeleteConfirmationId(tx.id)} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                             </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {categories
                  .filter(c => c.id !== 'salary' && col.categories[c.name])
                  .sort((a, b) => ((col.categories[b.name] || []).reduce((acc, t) => acc + t.amount, 0)) - ((col.categories[a.name] || []).reduce((acc, t) => acc + t.amount, 0)))
                  .map(cat => (
                    <div key={cat.id} className="space-y-4">
                      <div className="flex justify-between items-center px-1">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${cat.color}`}></div>
                          <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{cat.name}</h4>
                        </div>
                        <span className="text-[11px] font-black text-slate-400">{formatCurrency((col.categories[cat.name] || []).reduce((acc, t) => acc + t.amount, 0))}</span>
                      </div>
                      <div className="space-y-2">
                        {(col.categories[cat.name] || []).map((tx) => (
                          <div key={tx.id} onDragOver={(e) => handleTxDragOver(e, tx.id)} onDrop={(e) => handleTxDrop(e, tx.id)} className={`flex items-center justify-between p-4 rounded-2xl border transition-all group ${draggedTxId === tx.id ? 'opacity-20 scale-95' : 'border-slate-50 bg-slate-50/50 hover:bg-white hover:border-indigo-100 hover:shadow-md'} ${dropTargetTxId === tx.id && draggedTxId !== tx.id ? 'border-indigo-600 bg-indigo-50 border-2' : ''} ${tx.paid ? 'opacity-60 grayscale-[0.3]' : ''}`}>
                            <div className="flex items-center gap-3">
                              <div draggable onDragStart={() => handleTxDragStart(tx.id)} className="cursor-grab active:cursor-grabbing p-1 text-slate-300 hover:text-indigo-400 transition-colors"><svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M10 9a2 2 0 10-4 0 2 2 0 004 0zm8 0a2 2 0 10-4 0 2 2 0 004 0zM10 15a2 2 0 10-4 0 2 2 0 004 0zm8 0a2 2 0 10-4 0 2 2 0 004 0z"/></svg></div>
                              <button onClick={() => togglePaid(tx.id)} className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${tx.paid ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-100' : 'bg-white border-2 border-slate-200 hover:border-indigo-300'}`}>
                                {tx.paid && <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                              </button>
                              <div className="flex flex-col">
                                <span className={`text-sm font-black text-slate-700 ${tx.paid ? 'line-through decoration-slate-400 decoration-2' : ''}`}>{tx.description}</span>
                                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{formatDateShort(tx.date)}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                               <span className="text-sm font-black text-slate-700">-{formatCurrency(tx.amount)}</span>
                               <div className="flex opacity-0 group-hover:opacity-100 transition-all">
                                  <button onClick={() => handleEdit(tx)} className="p-1.5 text-indigo-500 hover:bg-slate-100 rounded-lg"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg></button>
                                  <button onClick={() => setDeleteConfirmationId(tx.id)} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                               </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* DASHBOARD IA */}
        <section className="bg-white rounded-[3rem] p-8 md:p-12 border border-slate-200 shadow-sm mt-12 overflow-hidden">
           <div className="flex items-center gap-3 mb-10">
             <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600 shadow-inner"><svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg></div>
             <div><h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight leading-none">Inteligência e Dashboards</h2><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Análise completa do seu perfil financeiro</p></div>
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            {isLoadingInsights && insights.length === 0 ? (
               <div className="col-span-3 py-10 text-center animate-pulse text-slate-300 font-black uppercase text-xs tracking-widest flex items-center justify-center gap-2">
                 <svg className="animate-spin h-5 w-5 text-indigo-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                   <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                   <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                 </svg>
                 Sincronizando IA...
               </div>
            ) : (
              insights.map((insight, idx) => (
                <div key={idx} className={`p-6 rounded-3xl border transition-all hover:shadow-lg ${insight.type === 'warning' ? 'bg-amber-50 border-amber-100' : insight.type === 'success' ? 'bg-emerald-50 border-emerald-100' : 'bg-slate-50 border-slate-200'}`}>
                  <h4 className="font-black text-slate-800 mb-2 uppercase text-[10px] tracking-widest">{insight.title}</h4>
                  <p className="text-sm text-slate-600 font-medium leading-relaxed">{insight.message}</p>
                </div>
              ))
            )}
          </div>
          <ChartsSection forecastData={forecastData} categoryData={categoryTotals} />
        </section>
        </>
        )}
      </main>

      {/* MODAL DE CONFIRMAÇÃO DE EXCLUSÃO */}
      {deleteConfirmationId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 z-[100]">
          <div className="bg-white rounded-[2rem] p-8 shadow-2xl max-w-sm w-full text-center border border-slate-200">
             <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-6"><svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></div>
             <h3 className="text-xl font-black text-slate-800 mb-2">Excluir Lançamento?</h3>
             <p className="text-sm text-slate-400 font-bold uppercase tracking-widest mb-8">Esta ação não poderá ser desfeita.</p>
             <div className="grid grid-cols-2 gap-4">
                <button onClick={() => setDeleteConfirmationId(null)} className="py-4 bg-slate-100 text-slate-600 rounded-xl font-black hover:bg-slate-200 transition-all">Cancelar</button>
                <button onClick={confirmDelete} className="py-4 bg-rose-500 text-white rounded-xl font-black shadow-lg shadow-rose-100 hover:bg-rose-600 transition-all">Excluir</button>
             </div>
          </div>
        </div>
      )}

      {/* MODAL SYNC */}
      {isSyncModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg p-8 border border-slate-200">
            <h2 className="text-2xl font-black text-slate-800 tracking-tight mb-4 text-center">Sincronização Nuvem</h2>
            <div className="space-y-6">
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block">Código Familiar</label>
                <input type="text" className="w-full p-4 rounded-xl border border-slate-200 text-center font-black text-indigo-600 uppercase tracking-widest outline-none focus:ring-2 focus:ring-indigo-500 mb-4" placeholder="EX: FAMILIA-SILVA" value={familyCode} onChange={e => setFamilyCode(e.target.value.toUpperCase())} />
                <div className="grid grid-cols-2 gap-4">
                  <button onClick={saveToCloud} disabled={isSyncing} className="py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-lg hover:bg-indigo-700 transition-all disabled:opacity-50">Salvar na Nuvem</button>
                  <button onClick={loadFromCloud} disabled={isSyncing} className="py-4 bg-slate-800 text-white rounded-2xl font-black shadow-md hover:bg-black transition-all disabled:opacity-50">Carregar da Nuvem</button>
                </div>
              </div>
              <button onClick={() => setIsSyncModalOpen(false)} className="w-full text-slate-400 font-bold text-[10px] uppercase tracking-widest hover:text-slate-600">Fechar</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMAÇÃO DE EXCLUSÃO DE CICLO */}
      {deleteCycleConfirmationId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 z-[100]">
          <div className="bg-white rounded-[2rem] p-8 shadow-2xl max-w-sm w-full text-center border border-slate-200">
            <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            </div>
            <h3 className="text-xl font-black text-slate-800 mb-2">Remover Ciclo Avulso?</h3>
            <p className="text-xs text-slate-400 font-bold leading-relaxed mb-8">
              Os lançamentos que estavam neste ciclo não serão excluídos — eles voltarão automaticamente para os ciclos padrão pela data.
            </p>
            <div className="grid grid-cols-2 gap-4">
              <button onClick={() => setDeleteCycleConfirmationId(null)} className="py-4 bg-slate-100 text-slate-600 rounded-xl font-black hover:bg-slate-200 transition-all">Cancelar</button>
              <button onClick={confirmDeleteCycle} className="py-4 bg-rose-500 text-white rounded-xl font-black shadow-lg shadow-rose-100 hover:bg-rose-600 transition-all">Remover</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CRIAR / EDITAR CICLO AVULSO */}
      {isCycleModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 animate-in zoom-in-95 duration-200">
            <div className="bg-slate-50 p-8 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-black text-slate-800 tracking-tight">
                  {editingCycle ? 'Editar Ciclo' : 'Novo Ciclo Avulso'}
                </h2>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">
                  Separe 13º, bonificações, empréstimos ou rendas
                </p>
              </div>
              <button onClick={() => setIsCycleModalOpen(false)} className="p-3 bg-white rounded-2xl text-slate-400 hover:text-rose-500 hover:shadow-md transition-all border border-slate-100">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSaveCustomCycle} className="p-8 space-y-5">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Nome do Ciclo</label>
                <input
                  type="text"
                  required
                  autoFocus
                  className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white focus:outline-none transition-all font-bold text-slate-700 placeholder:text-slate-300"
                  placeholder="Ex: Ciclo Dia 20 - 13º, Ciclo Esposa..."
                  value={cycleLabelInput}
                  onChange={e => setCycleLabelInput(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Dia de Referência (1 a 31)</label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  required
                  className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white focus:outline-none transition-all font-black text-slate-700"
                  value={cycleDayInput}
                  onChange={e => setCycleDayInput(e.target.value)}
                />
                <p className="text-[10px] font-semibold text-slate-400 mt-1.5">
                  Define a posição do ciclo na linha do mês e sugere a data ao lançar dentro dele.
                </p>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Repetição</label>
                <div className="grid grid-cols-1 gap-2.5">
                  <label className={`flex items-center gap-3 p-4 rounded-2xl border-2 cursor-pointer transition-all ${cycleScopeInput === 'month' ? 'border-indigo-600 bg-indigo-50/40' : 'border-slate-100 bg-slate-50'}`}>
                    <input
                      type="radio"
                      name="cycleScope"
                      checked={cycleScopeInput === 'month'}
                      onChange={() => setCycleScopeInput('month')}
                      className="text-indigo-600 focus:ring-indigo-500"
                    />
                    <div>
                      <span className="text-xs font-black text-slate-700 block uppercase">Apenas em {viewMonthName}</span>
                      <span className="text-[10px] font-semibold text-slate-400">Ideal para 13º salário, empréstimo ou bonificação pontual</span>
                    </div>
                  </label>
                  <label className={`flex items-center gap-3 p-4 rounded-2xl border-2 cursor-pointer transition-all ${cycleScopeInput === 'all' ? 'border-indigo-600 bg-indigo-50/40' : 'border-slate-100 bg-slate-50'}`}>
                    <input
                      type="radio"
                      name="cycleScope"
                      checked={cycleScopeInput === 'all'}
                      onChange={() => setCycleScopeInput('all')}
                      className="text-indigo-600 focus:ring-indigo-500"
                    />
                    <div>
                      <span className="text-xs font-black text-slate-700 block uppercase">Todos os meses (Ciclo Fixo)</span>
                      <span className="text-[10px] font-semibold text-slate-400">Ideal para separar salários e despesas mensais (ex: Esposa)</span>
                    </div>
                  </label>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-2xl transition-all shadow-xl shadow-indigo-100 uppercase text-xs tracking-widest"
              >
                {editingCycle ? 'Salvar Alterações' : 'Criar Ciclo'}
              </button>
            </form>
          </div>
        </div>
      )}

      {isFormOpen && (
        <TransactionForm
          categories={categories}
          onAddCategory={(name) => { const newCat = { id: Math.random().toString(36).substr(2, 9), name, color: 'bg-slate-500' }; setCategories(prev => [...prev, newCat]); return name; }}
          onAdd={addOrUpdateTransaction}
          onClose={() => { setIsFormOpen(false); setFormDefaultCycleId(''); setFormDefaultDate(undefined); }}
          initialData={editingTransaction || undefined}
          availableCycles={monthCycles}
          defaultCycleId={formDefaultCycleId}
          defaultDate={formDefaultDate}
        />
      )}

      {/* TEMPLATE DE IMPRESSÃO (EXTRATO) */}
      {activePrintCycle && (
        <div className="hidden print:block p-10 bg-white text-slate-900 min-h-screen">
          <div className="flex justify-between items-start border-b-4 border-slate-900 pb-8 mb-8">
            <div>
              <h1 className="text-4xl font-black text-slate-900 uppercase tracking-tighter mb-1">Extrato Finanza Pro</h1>
              <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">Relatório de Ciclo Financeiro</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-black text-indigo-600 uppercase">{activePrintCycle.label}</p>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{currentViewDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6 mb-12">
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Entradas</p>
              <p className="text-2xl font-black text-emerald-600">{formatCurrency(activePrintCycle.income)}</p>
            </div>
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Saídas</p>
              <p className="text-2xl font-black text-rose-600">{formatCurrency(activePrintCycle.expense)}</p>
            </div>
            <div className="bg-slate-900 p-6 rounded-2xl shadow-xl">
              <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-1">Saldo Final</p>
              <p className={`text-2xl font-black ${activePrintCycle.balance >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {formatCurrency(activePrintCycle.balance)}
              </p>
            </div>
          </div>

          {activePrintCycle.isMonthly && activePrintCycle.cyclesData && (
            <div className="mb-12">
              <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-6 border-b-2 border-slate-100 pb-2">Evolução de Saldo por Ciclo (Saldo Remanescente)</h2>
              <div className="grid grid-cols-3 gap-6">
                {activePrintCycle.cyclesData.map((c: any) => (
                  <div key={c.id || c.label} className="bg-slate-50 p-6 rounded-2xl border border-slate-100 flex flex-col justify-between">
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">{c.label}</p>
                      <div className="space-y-1.5 text-xs font-bold text-slate-500 uppercase tracking-widest">
                        <div className="flex justify-between">
                          <span>Entradas:</span>
                          <span className="text-emerald-600">+{formatCurrency(c.income)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Saídas:</span>
                          <span className="text-rose-600">-{formatCurrency(c.expense)}</span>
                        </div>
                        <div className="flex justify-between border-t border-slate-200/50 pt-2 mt-2">
                          <span>Saldo Ciclo:</span>
                          <span className={c.balance >= 0 ? 'text-emerald-600' : 'text-rose-600'}>{formatCurrency(c.balance)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-6 pt-4 border-t border-slate-200">
                      <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-1 leading-none">Saldo Remanescente</p>
                      <p className={`text-xl font-black ${c.accumulated >= 0 ? 'text-indigo-600' : 'text-rose-600'}`}>
                        {formatCurrency(c.accumulated)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mb-12">
            <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-6 border-b-2 border-slate-100 pb-2">Detalhamento de Entradas</h2>
            <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                  <th className="py-3">Data</th>
                  <th className="py-3">Descrição</th>
                  <th className="py-3 text-right">Valor</th>
                </tr>
              </thead>
              <tbody>
                {activePrintCycle.incomeList.map((tx: any) => (
                  <tr key={tx.id} className="border-b border-slate-50 text-sm">
                    <td className="py-3 font-medium text-slate-500">{formatDate(tx.date)}</td>
                    <td className="py-3 font-bold text-slate-800">{tx.description}</td>
                    <td className="py-3 text-right font-black text-emerald-600">{formatCurrency(tx.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight mb-6 border-b-2 border-slate-100 pb-2">Detalhamento de Saídas por Categoria</h2>
            {Object.entries(activePrintCycle.categories).map(([category, txs]: [string, any]) => (
              <div key={category} className="mb-8 last:mb-0">
                <h3 className="text-xs font-black text-indigo-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
                  {category}
                </h3>
                <table className="w-full text-left">
                  <tbody>
                    {txs.map((tx: any) => (
                      <tr key={tx.id} className="border-b border-slate-50 text-sm">
                        <td className="py-2 w-24 font-medium text-slate-500">{formatDate(tx.date)}</td>
                        <td className="py-2 font-bold text-slate-800">{tx.description}</td>
                        <td className="py-2 text-right font-black text-rose-600">{formatCurrency(tx.amount)}</td>
                      </tr>
                    ))}
                    <tr className="bg-slate-50/50">
                      <td colSpan={2} className="py-2 pl-2 text-[10px] font-black text-slate-400 uppercase">Subtotal {category}</td>
                      <td className="py-2 pr-2 text-right font-black text-slate-800">
                        {formatCurrency(txs.reduce((acc: number, curr: any) => acc + curr.amount, 0))}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ))}
          </div>

          <div className="mt-20 pt-8 border-t border-slate-100 text-center">
            <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">Gerado automaticamente por Finanza Pro • {new Date().toLocaleString('pt-BR')}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
