import React, { useState } from 'react';
import { Book } from '../types';
import { X, CreditCard, ChevronRight, Copy, Check, DollarSign, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface PaymentModalProps {
  book: Book;
  onClose: () => void;
  onSuccess: (paymentMethod: 'pix' | 'credit_card') => void;
}

export default function PaymentModal({ book, onClose, onSuccess }: PaymentModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<'pix' | 'credit_card' | null>(null);
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [pixCode] = useState('00020101021226850014br.gov.bcb.pix2563pix.bibliotecapremium.com/pay/order' + Math.floor(Math.random() * 1000000) + '5204000053039865405' + book.price.toFixed(2) + '5802BR5917BibliotecaPremium6009SaoPaulo62070503order123');

  const handlePixCopy = () => {
    navigator.clipboard.writeText(pixCode);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleSimulatePayment = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      onSuccess(paymentMethod || 'pix');
    }, 2500);
  };

  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    const formatted = raw.match(/.{1,4}/g)?.join(' ') || raw;
    setCardNumber(formatted.substring(0, 19));
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    let formatted = raw;
    if (raw.length > 2) {
      formatted = `${raw.substring(0, 2)}/${raw.substring(2, 4)}`;
    }
    setCardExpiry(formatted.substring(0, 5));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-md overflow-hidden bg-zinc-950 border border-amber-500/20 rounded-xl shadow-2xl shadow-amber-500/5 text-slate-100"
      >
        {/* Subtle top decoration */}
        <div className="h-1 bg-gradient-to-r from-amber-600 via-amber-400 to-amber-700" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-zinc-500 hover:text-amber-400 hover:bg-zinc-900/50 rounded-full transition-all"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6 md:p-8">
          <div className="text-center mb-6">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-500 text-[10px] uppercase font-bold tracking-widest">
              <Sparkles className="w-3 h-3" /> Checkout Exclusivo
            </span>
            <h3 className="font-title-md text-2xl text-amber-400 font-medium tracking-tight mt-2 italic">Adquirir Obra</h3>
            <p className="text-zinc-400 text-sm mt-1">Conclua sua aquisição para destravar a leitura.</p>
          </div>

          {/* Book Summary Card */}
          <div className="flex gap-4 p-3 bg-zinc-900/60 border border-zinc-800 rounded-lg mb-6">
            <img
              src={book.coverUrl}
              alt={book.title}
              className="w-16 aspect-[2/3] object-cover rounded shadow-md border border-amber-500/10"
            />
            <div className="flex flex-col justify-center min-w-0">
              <h4 className="font-medium text-slate-200 truncate">{book.title}</h4>
              <p className="text-zinc-500 text-xs italic truncate">{book.author}</p>
              <div className="text-amber-400 font-semibold text-lg mt-1 tracking-tight">
                R$ {book.price.toFixed(2)}
              </div>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {isProcessing ? (
              <motion.div
                key="processing"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="py-12 flex flex-col items-center justify-center text-center"
              >
                <div className="relative w-16 h-16 border-2 border-amber-500/20 border-t-amber-400 rounded-full animate-spin mb-4" />
                <p className="text-amber-400 font-medium">Processando Transação...</p>
                <p className="text-zinc-500 text-xs mt-1">Autenticando com o gateway seguro da Lux Veritas.</p>
              </motion.div>
            ) : paymentMethod === null ? (
              <motion.div
                key="method-select"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                <div className="text-zinc-400 text-xs font-semibold tracking-wider uppercase mb-2">Selecione o Método de Pagamento</div>
                
                <button
                  onClick={() => setPaymentMethod('pix')}
                  className="w-full p-4 flex items-center justify-between bg-zinc-900 border border-zinc-800 hover:border-amber-400/50 rounded-lg group transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-cyan-950/40 border border-cyan-800/40 flex items-center justify-center text-cyan-400 font-bold text-lg">
                      X
                    </div>
                    <div className="text-left">
                      <div className="font-semibold text-sm text-slate-200">PIX Instantâneo</div>
                      <div className="text-xs text-zinc-500">Destravamento em 5 segundos</div>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-zinc-600 group-hover:text-amber-400 group-hover:translate-x-1 transition-all" />
                </button>

                <button
                  onClick={() => setPaymentMethod('credit_card')}
                  className="w-full p-4 flex items-center justify-between bg-zinc-900 border border-zinc-800 hover:border-amber-400/50 rounded-lg group transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-amber-950/40 border border-amber-900/40 flex items-center justify-center text-amber-400">
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <div className="font-semibold text-sm text-slate-200">Cartão de Crédito</div>
                      <div className="text-xs text-zinc-500">Parcele em até 12x Premium</div>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-zinc-600 group-hover:text-amber-400 group-hover:translate-x-1 transition-all" />
                </button>
              </motion.div>
            ) : paymentMethod === 'pix' ? (
              <motion.div
                key="pix-payment"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4 text-center"
              >
                <div className="flex justify-between items-center bg-zinc-900 px-4 py-2 rounded-lg border border-zinc-800 mb-2">
                  <span className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">PIX Copia e Cola</span>
                  <button onClick={() => setPaymentMethod(null)} className="text-xs text-amber-500 hover:underline">Alterar método</button>
                </div>

                {/* Simulated QR Code Area */}
                <div className="mx-auto w-40 h-40 bg-white p-3 rounded-lg flex items-center justify-center shadow-lg shadow-amber-500/5">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(pixCode)}`}
                    alt="Pix QR Code"
                    className="w-full h-full object-contain"
                  />
                </div>

                <p className="text-zinc-400 text-xs px-4">
                  Escaneie o QR Code acima pelo aplicativo do seu banco ou copie o código abaixo.
                </p>

                <div className="relative flex items-center bg-zinc-950 border border-zinc-800 rounded-lg p-3">
                  <span className="text-zinc-500 font-mono text-[10px] block truncate text-left pr-10 flex-1">{pixCode}</span>
                  <button
                    onClick={handlePixCopy}
                    className="absolute right-2 p-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-amber-500/20 text-amber-400 rounded transition-all flex items-center gap-1 text-[10px] font-bold"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {isCopied ? 'COPIADO' : 'COPIAR'}
                  </button>
                </div>

                <div className="pt-4 flex gap-4">
                  <button
                    onClick={() => setPaymentMethod(null)}
                    className="flex-1 py-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 font-medium text-sm rounded transition-all"
                  >
                    Voltar
                  </button>
                  <button
                    onClick={handleSimulatePayment}
                    className="flex-1 py-3 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-sm rounded transition-all"
                  >
                    Confirmar Pagamento
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="credit-card-payment"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">Dados do Cartão</span>
                  <button onClick={() => setPaymentMethod(null)} className="text-xs text-amber-500 hover:underline">Alterar método</button>
                </div>

                {/* Dynamic Premium Virtual Card */}
                <div className="w-full aspect-[1.586/1] bg-gradient-to-br from-zinc-800 via-zinc-900 to-black border border-amber-500/20 rounded-xl p-5 flex flex-col justify-between shadow-xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/5 blur-3xl rounded-full" />
                  
                  <div className="flex justify-between items-start">
                    <span className="text-[10px] font-mono tracking-widest text-amber-500 uppercase font-semibold">Lux Veritas Privé</span>
                    <span className="material-symbols-outlined text-amber-500 text-3xl">credit_card</span>
                  </div>

                  <div className="space-y-4 mt-6">
                    <div className="font-mono text-lg text-slate-100 tracking-[0.15em]">
                      {cardNumber || '•••• •••• •••• ••••'}
                    </div>
                    
                    <div className="flex justify-between items-end">
                      <div>
                        <div className="text-[8px] text-zinc-500 uppercase tracking-wider">PROPRIETÁRIO</div>
                        <div className="font-mono text-xs text-slate-300 uppercase truncate max-w-[200px]">
                          {cardName || 'NOME COMPLETO'}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[8px] text-zinc-500 uppercase tracking-wider">VALIDADE</div>
                        <div className="font-mono text-xs text-slate-300">
                          {cardExpiry || 'MM/AA'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Form fields */}
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[10px] text-zinc-400 font-semibold uppercase tracking-widest">Nome Impresso no Cartão</label>
                    <input
                      type="text"
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-500 rounded px-4 py-2.5 text-sm placeholder:text-zinc-600 focus:ring-0"
                      placeholder="JULIAN V STERLING"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] text-zinc-400 font-semibold uppercase tracking-widest">Número do Cartão</label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={handleCardNumberChange}
                      className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-500 rounded px-4 py-2.5 text-sm placeholder:text-zinc-600 focus:ring-0 font-mono"
                      placeholder="0000 0000 0000 0000"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] text-zinc-400 font-semibold uppercase tracking-widest">Validade</label>
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={handleExpiryChange}
                        className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-500 rounded px-4 py-2.5 text-sm placeholder:text-zinc-600 focus:ring-0 font-mono"
                        placeholder="MM/AA"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-zinc-400 font-semibold uppercase tracking-widest">CVV</label>
                      <input
                        type="password"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value.substring(0, 4))}
                        className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-500 rounded px-4 py-2.5 text-sm placeholder:text-zinc-600 focus:ring-0 font-mono"
                        placeholder="•••"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4 flex gap-4">
                  <button
                    onClick={() => setPaymentMethod(null)}
                    className="flex-1 py-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 font-medium text-sm rounded transition-all"
                  >
                    Voltar
                  </button>
                  <button
                    onClick={handleSimulatePayment}
                    className="flex-1 py-3 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-sm rounded transition-all"
                  >
                    Confirmar
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
