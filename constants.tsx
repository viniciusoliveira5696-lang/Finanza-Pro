
import React from 'react';
import { Category, Transaction } from './types';

export const CATEGORIES: Category[] = [
  { id: 'salary', name: 'Salário', color: 'bg-emerald-500' },
  { id: 'housing', name: 'Habitação', color: 'bg-orange-500' },
  { id: 'food', name: 'Alimentação', color: 'bg-red-400' },
  { id: 'education', name: 'Educação', color: 'bg-amber-600' },
  { id: 'transport', name: 'Transporte', color: 'bg-rose-400' },
  { id: 'care', name: 'Cuidado & P', color: 'bg-pink-400' },
  { id: 'leisure', name: 'Lazer', color: 'bg-purple-400' },
  { id: 'bank', name: 'Bancário', color: 'bg-slate-500' },
  { id: 'people', name: 'Pessoas', color: 'bg-teal-500' },
  { id: 'debt', name: 'Cartões', color: 'bg-indigo-600' },
];

export const INITIAL_TRANSACTIONS: Transaction[] = [
  // --- RENDAS (ENTRADAS) ---
  { id: 'in-1', description: '1º Dia Útil', amount: 1800, date: '2026-02-01', type: 'INCOME', category: 'Salário', paid: true },
  { id: 'in-10', description: '10º Dia Útil', amount: 7300, date: '2026-02-10', type: 'INCOME', category: 'Salário', paid: true },
  { id: 'in-15', description: 'Dia 15', amount: 2290, date: '2026-02-15', type: 'INCOME', category: 'Salário', paid: false },

  // --- GASTOS DIA 01 ---
  { id: 'ex-01-1', description: 'Claro', amount: 38, date: '2026-02-01', type: 'FIXED_EXPENSE', category: 'Habitação', paid: true, paidMonths: ['2026-02'] },
  { id: 'ex-01-2', description: 'Vo Eliana', amount: 300, date: '2026-02-01', type: 'FIXED_EXPENSE', category: 'Habitação', paid: true, paidMonths: ['2026-02'] },
  { id: 'ex-01-3', description: 'Compra Mês (Parte 1)', amount: 300, date: '2026-02-01', type: 'VARIABLE_EXPENSE', category: 'Alimentação', paid: true },
  { id: 'ex-01-4', description: 'Ração Many', amount: 43, date: '2026-02-01', type: 'VARIABLE_EXPENSE', category: 'Alimentação', paid: true },
  { id: 'ex-01-5', description: 'Escola Marco', amount: 975, date: '2026-02-01', type: 'FIXED_EXPENSE', category: 'Educação', paid: true, paidMonths: ['2026-02'] },
  { id: 'ex-01-6', description: 'Pó & Vini', amount: 100, date: '2026-02-01', type: 'VARIABLE_EXPENSE', category: 'Educação', paid: true },
  { id: 'ex-01-7', description: 'Combustível', amount: 100, date: '2026-02-01', type: 'VARIABLE_EXPENSE', category: 'Transporte', paid: true },
  { id: 'ex-01-8', description: 'Barbeiro', amount: 70, date: '2026-02-01', type: 'VARIABLE_EXPENSE', category: 'Cuidado & P', paid: true },
  { id: 'ex-01-9', description: 'Pet Shop', amount: 90, date: '2026-02-01', type: 'VARIABLE_EXPENSE', category: 'Cuidado & P', paid: true },
  { id: 'ex-01-10', description: 'Imposto', amount: 450, date: '2026-02-01', type: 'FIXED_EXPENSE', category: 'Bancário', paid: true, paidMonths: ['2026-02'] },

  // --- GASTOS DIA 10 ---
  { id: 'ex-10-1', description: 'Aluguel/Manut', amount: 1450, date: '2026-02-10', type: 'FIXED_EXPENSE', category: 'Habitação', paid: false },
  { id: 'ex-10-2', description: 'Luz', amount: 190, date: '2026-02-10', type: 'FIXED_EXPENSE', category: 'Habitação', paid: false },
  { id: 'ex-10-3', description: 'Vivo', amount: 160, date: '2026-02-10', type: 'FIXED_EXPENSE', category: 'Habitação', paid: false },
  { id: 'ex-10-4', description: 'Compra Mês (Parte 2)', amount: 600, date: '2026-02-10', type: 'VARIABLE_EXPENSE', category: 'Alimentação', paid: false },
  { id: 'ex-10-5', description: 'Ração Many (Refil)', amount: 93, date: '2026-02-10', type: 'VARIABLE_EXPENSE', category: 'Alimentação', paid: false },
  { id: 'ex-10-6', description: 'Perua', amount: 280, date: '2026-02-10', type: 'FIXED_EXPENSE', category: 'Educação', paid: false },
  { id: 'ex-10-7', description: 'Estácio', amount: 165, date: '2026-02-10', type: 'FIXED_EXPENSE', category: 'Educação', paid: false },
  { id: 'ex-10-8', description: 'Combustível Semanal', amount: 200, date: '2026-02-10', type: 'VARIABLE_EXPENSE', category: 'Transporte', paid: false },
  { id: 'ex-10-9', description: 'Dr Monitora', amount: 80, date: '2026-02-10', type: 'FIXED_EXPENSE', category: 'Transporte', paid: false },
  { id: 'ex-10-10', description: 'Fran', amount: 150, date: '2026-02-10', type: 'VARIABLE_EXPENSE', category: 'Pessoas', paid: false },
  { id: 'ex-10-11', description: 'Barbeiro Ref', amount: 70, date: '2026-02-10', type: 'VARIABLE_EXPENSE', category: 'Cuidado & P', paid: false },
  { id: 'ex-10-12', description: 'Mãe Neon', amount: 110, date: '2026-02-10', type: 'VARIABLE_EXPENSE', category: 'Cuidado & P', paid: false },
  { id: 'ex-10-13', description: 'Pet Shop Ref', amount: 90, date: '2026-02-10', type: 'VARIABLE_EXPENSE', category: 'Cuidado & P', paid: false },
  { id: 'ex-10-14', description: 'Cinemark', amount: 39, date: '2026-02-10', type: 'VARIABLE_EXPENSE', category: 'Lazer', paid: false },
  { id: 'ex-10-15', description: 'Contábil', amount: 130, date: '2026-02-10', type: 'FIXED_EXPENSE', category: 'Bancário', paid: false },
  { id: 'ex-10-16', description: 'Banco Independente', amount: 850, date: '2026-02-10', type: 'FIXED_EXPENSE', category: 'Bancário', paid: false },
  { id: 'ex-10-17', description: 'Imposto Ref', amount: 450, date: '2026-02-10', type: 'FIXED_EXPENSE', category: 'Bancário', paid: false },
  { id: 'ex-10-18', description: 'Cartão Mãe', amount: 970, date: '2026-02-10', type: 'VARIABLE_EXPENSE', category: 'Cartões', paid: false },

  // --- GASTOS DIA 15 ---
  { id: 'ex-15-1', description: 'Neg Itau', amount: 188, date: '2026-02-15', type: 'VARIABLE_EXPENSE', category: 'Bancário', paid: false },
];
