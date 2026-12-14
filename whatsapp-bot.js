
/**
 * FINANZA PRO - WHATSAPP BOT
 * 
 * Este script deve ser executado localmente no seu notebook.
 * Ele monitora o grupo "Finanza Pro" no seu WhatsApp e envia os gastos para o App.
 * 
 * Como usar:
 * 1. Instale as dependências: npm install whatsapp-web.js qrcode-terminal axios
 * 2. Execute: node whatsapp-bot.js
 * 3. Escaneie o QR Code que aparecerá no terminal.
 * 4. No WhatsApp, crie um grupo chamado "Finanza Pro".
 * 5. Mande mensagens no formato: "100,00 combustivel" ou "50 lanche".
 */

import pkg from 'whatsapp-web.js';
const { Client, LocalAuth } = pkg;
import qrcode from 'qrcode-terminal';
import axios from 'axios';

// URL do seu App (substitua se necessário)
const APP_URL = 'https://ais-dev-yuggekh5lzfgnk2zlpseom-141545911293.us-east1.run.app';

const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        args: ['--no-sandbox'],
    }
});

client.on('qr', (qr) => {
    console.log('Escaneie o QR Code abaixo para conectar o WhatsApp:');
    qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
    console.log('WhatsApp Bot está pronto e monitorando!');
});

client.on('message', async (msg) => {
    const chat = await msg.getChat();
    
    // Verifica se a mensagem é do grupo "Finanza Pro"
    if (chat.name === 'Finanza Pro') {
        console.log(`Mensagem recebida no grupo: ${msg.body}`);
        
        // Regex para capturar valor e descrição
        // Formatos aceitos: "100,00 combustivel", "50 lanche", "R$ 25,50 mercado"
        const regex = /(?:R\$\s*)?(\d+(?:[.,]\d{2})?)\s+(.+)/i;
        const match = msg.body.match(regex);
        
        if (match) {
            const amount = match[1];
            const text = match[2];
            
            console.log(`Lançando: R$ ${amount} - ${text}`);
            
            try {
                const response = await axios.post(`${APP_URL}/api/whatsapp-transaction`, {
                    amount,
                    text,
                    date: new Date().toISOString().split('T')[0]
                });
                
                if (response.data.status === 'success') {
                    msg.reply(`✅ Lançado com sucesso!\n💰 Valor: R$ ${amount}\n📝 Descrição: ${text}\n📂 Categoria: ${response.data.category}`);
                }
            } catch (error) {
                console.error('Erro ao enviar para o App:', error.message);
                msg.reply('❌ Erro ao processar o lançamento no Finanza Pro.');
            }
        }
    }
});

client.initialize();
