
import express, { Request, Response } from 'express';
import { createServer } from 'http';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { categorizeTransaction } from './geminiService';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const httpServer = createServer(app);

  app.use(cors());
  app.use(express.json());

// --- Lógica de Negócio Finanza Pro ---

const KEYWORD_MAP: Record<string, string> = {
  'mercado': 'Alimentação',
  'almoço': 'Alimentação',
  'lanche': 'Alimentação',
  'restaurante': 'Alimentação',
  'ifood': 'Alimentação',
  'padaria': 'Alimentação',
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
  'farmacia': 'Cuidado & Pessoal',
  'academia': 'Cuidado & Pessoal',
  'cinema': 'Lazer',
  'bar': 'Lazer',
  'salario': 'Salário',
  'pix': 'Bancário'
};

function getCycle(dateStr?: string) {
  const date = dateStr ? new Date(dateStr) : new Date();
  const day = date.getDate();
  if (day <= 9) return "01-09";
  if (day <= 14) return "10-14";
  return "15-31";
}

function getCategoryByKeyword(description: string): string {
  const desc = description.toLowerCase();
  for (const [keyword, category] of Object.entries(KEYWORD_MAP)) {
    if (desc.includes(keyword)) return category;
  }
  return 'Lazer'; // Categoria padrão
}

// --- Endpoints da API ---

  // Configuração do Vite
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
  });
}

startServer();
