
export type TransactionType = 'INCOME' | 'FIXED_INCOME' | 'FIXED_EXPENSE' | 'VARIABLE_EXPENSE' | 'INSTALLMENT';

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  date: string;
  type: TransactionType;
  category: string;
  paid?: boolean; // Novo campo para controle de pagamento
  paidMonths?: string[]; // Meses pagos (para gastos fixos/parcelados)
  totalInstallments?: number;
  currentInstallment?: number;
  order?: number; 
  monthlyAmounts?: Record<string, number>;
  onlyThisMonth?: boolean;
  cycleId?: string;
  monthlyCycleIds?: Record<string, string>;
}

export interface CustomCycle {
  id: string;
  label: string;
  day: number;
  monthKey?: string; // Ex: '2026-12'. Se omitido, vale para todos os meses
  order?: number;
}

export interface Category {
  id: string;
  name: string;
  color: string;
}

export interface AIInsight {
  title: string;
  message: string;
  type: 'success' | 'warning' | 'info';
  forecastValue?: number;
}

export interface MonthlyData {
  month: string;
  income: number;
  expenses: number;
  balance: number;
}

export interface FinancialGoal {
  id: string;
  title: string;
  targetAmount: number;
  savedAmount: number;
  targetDate?: string;
  notes?: string;
  createdAt: string;
}

