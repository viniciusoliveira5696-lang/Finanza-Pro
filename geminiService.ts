
import { GoogleGenAI, Type } from "@google/genai";
import { Transaction, AIInsight } from "./types";

/**
 * Gera uma projeção baseada em cálculos matemáticos locais.
 * Garante que o gráfico funcione offline ou se a IA falhar (ex: erro de cota 429).
 */
export const generateHeuristicForecast = (transactions: Transaction[]) => {
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const income = transactions.filter(t => t.type === 'INCOME').reduce((acc, t) => acc + t.amount, 0);
  const fixedExpenses = transactions.filter(t => t.type === 'FIXED_EXPENSE').reduce((acc, t) => acc + t.amount, 0);
  const variableExpenses = transactions.filter(t => t.type === 'VARIABLE_EXPENSE').reduce((acc, t) => acc + t.amount, 0);
  const installments = transactions.filter(t => t.type === 'INSTALLMENT');

  const forecast = [];
  let cumulativeBalance = 0;

  for (let i = 0; i < 6; i++) {
    const targetDate = new Date(currentYear, currentMonth + i, 1);
    const monthName = months[targetDate.getMonth()];
    
    const installmentSum = installments.reduce((acc, t) => {
       const startDate = new Date(t.date);
       const monthsDiff = (targetDate.getFullYear() - startDate.getUTCFullYear()) * 12 + (targetDate.getMonth() - startDate.getUTCMonth());
       if (monthsDiff >= 0 && monthsDiff < (t.totalInstallments || 1)) {
         return acc + t.amount;
       }
       return acc;
    }, 0);

    const monthlyExpenses = fixedExpenses + variableExpenses + installmentSum;
    cumulativeBalance += (income - monthlyExpenses);

    forecast.push({
      month: monthName,
      income: income,
      expenses: monthlyExpenses,
      forecastBalance: cumulativeBalance
    });
  }
  return forecast;
};

/**
 * Gera insights financeiros usando IA com fallback robusto.
 */
export const getFinancialInsights = async (transactions: Transaction[]): Promise<AIInsight[]> => {
  if (!process.env.API_KEY) {
    return [{ title: "Modo Local", message: "Conecte sua API Key para insights avançados.", type: "info" }];
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Você é um consultor financeiro familiar experiente. Analise estes lançamentos: ${JSON.stringify(transactions)}. 
    Forneça exatamente 3 insights estratégicos curtos e práticos.
    Considere gastos fixos, variáveis e parcelamentos.
    Responda apenas com o JSON bruto, sem blocos de código markdown.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              message: { type: Type.STRING },
              type: { type: Type.STRING, enum: ["success", "warning", "info"] }
            },
            required: ["title", "message", "type"]
          }
        }
      }
    });

    // Limpa possíveis marcações de markdown se o modelo ignorar o responseMimeType
    let text = response.text || '[]';
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();
    
    return JSON.parse(text);
  } catch (error: any) {
    console.error("Erro na API Gemini (Insights):", error);
    
    if (error?.message?.includes("429") || error?.status === 429) {
      return [{ 
        title: "Cota de IA Excedida", 
        message: "A IA está descansando um pouco devido ao limite de uso, mas seus cálculos locais continuam ativos!", 
        type: "warning" 
      }];
    }
    
    return [{ title: "Dica de Gestão", message: "Continue registrando seus gastos para uma análise precisa no final do mês.", type: "info" }];
  }
};

/**
 * Gera projeção financeira anual com fallback automático para heurística local.
 */
export const getAnnualForecast = async (transactions: Transaction[]): Promise<any[]> => {
  const localFallback = generateHeuristicForecast(transactions);
  
  if (!process.env.API_KEY) return localFallback;

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Com base nestas transações: ${JSON.stringify(transactions)}, projete os próximos 6 meses.
    Calcule o saldo acumulado considerando receitas e despesas (incluindo parcelas que terminam ou continuam).
    Responda apenas com o JSON bruto contendo: month, income, expenses, forecastBalance.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              month: { type: Type.STRING },
              income: { type: Type.NUMBER },
              expenses: { type: Type.NUMBER },
              forecastBalance: { type: Type.NUMBER }
            },
            required: ["month", "income", "expenses", "forecastBalance"]
          }
        }
      }
    });

    let text = response.text || '[]';
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();
    const aiData = JSON.parse(text);
    
    return aiData.length > 0 ? aiData : localFallback;
  } catch (error: any) {
    console.error("Erro na API Gemini (Projeção):", error);
    // Retorna sempre a heurística local se a API falhar por qualquer motivo (incluindo 429)
    return localFallback;
  }
};

/**
 * Categoriza uma descrição de transação usando IA.
 */
export const categorizeTransaction = async (description: string): Promise<string> => {
  const categories = [
    "Habitação", "Alimentação", "Educação", "Transporte", "Cuidado & P", 
    "Lazer", "Bancário", "Cartões", "Manutenções", "Assinaturas", "Pessoas"
  ];

  if (!process.env.API_KEY) {
    // Heurística simples se não houver API Key
    const desc = description.toLowerCase();
    if (desc.includes('combustivel') || desc.includes('uber') || desc.includes('gasolina')) return 'Transporte';
    if (desc.includes('mercado') || desc.includes('ifood') || desc.includes('restaurante')) return 'Alimentação';
    if (desc.includes('aluguel') || desc.includes('luz') || desc.includes('agua')) return 'Habitação';
    return 'Variável';
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Categorize este gasto: "${description}". 
    Escolha EXATAMENTE uma destas categorias: ${categories.join(', ')}.
    Responda apenas com o nome da categoria.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    const category = response.text?.trim() || 'Variável';
    return categories.includes(category) ? category : 'Variável';
  } catch (error) {
    console.error("Erro na categorização IA:", error);
    return 'Variável';
  }
};
