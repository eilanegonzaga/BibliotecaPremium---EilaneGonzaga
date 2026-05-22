import React, { useState, useEffect, useRef } from 'react';
import { Book, Purchase, Chapter, Category } from '../types';
import { dbService, INITIAL_CATEGORIES } from '../firebase/dbService';
import {
  FileText,
  Plus,
  Trash2,
  Edit2,
  DollarSign,
  TrendingUp,
  Search,
  BookOpen,
  Calendar,
  Layers,
  Sparkles,
  Users,
  CheckCircle2,
  X,
  CreditCard,
  ChevronDown,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as d3 from 'd3';

interface AdminDashboardProps {
  userId: string;
}

export default function AdminDashboard({ userId }: AdminDashboardProps) {
  const [books, setBooks] = useState<Book[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [categories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [activeTab, setActiveTab] = useState<'analytics' | 'books' | 'sales'>('analytics');
  const [loading, setLoading] = useState(true);

  // Book Editor states
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [showEditorModal, setShowEditorModal] = useState(false);

  // Book values
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookDesc, setBookDesc] = useState('');
  const [bookSynopsis, setBookSynopsis] = useState('');
  const [bookCover, setBookCover] = useState('');
  const [bookPrice, setBookPrice] = useState(49.90);
  const [bookCategory, setBookCategory] = useState('desenvolvimento');
  const [bookIsbn, setBookIsbn] = useState('');
  const [bookPages, setBookPages] = useState(120);
  const [bookPublisher, setBookPublisher] = useState('Lux Veritas');
  const [bookChapters, setBookChapters] = useState<Chapter[]>([
    { id: 'c1', title: 'Capítulo 1: O Início', content: 'Insira o conteúdo do capítulo aqui...' }
  ]);

  // Chapter editing
  const [activeChapIndex, setActiveChapIndex] = useState(0);

  // Charts references
  const d3Ref = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (activeTab === 'analytics' && purchases.length >= 0 && !loading) {
      renderD3Chart();
    }
  }, [activeTab, purchases, loading]);

  const loadData = async () => {
    setLoading(true);
    try {
      const bList = await dbService.getBooks();
      setBooks(bList);

      const pList = await dbService.getAllPurchases();
      setPurchases(pList);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Rendering sales metrics using D3
  const renderD3Chart = () => {
    if (!d3Ref.current) return;

    // Clear previous graphics
    d3.select(d3Ref.current).selectAll('*').remove();

    // Data sample representing months & total sales
    const chartData = [
      { month: 'Jan', total: 1250 },
      { month: 'Fev', total: 1840 },
      { month: 'Mar', total: 2430 },
      { month: 'Abr', total: 3100 },
      { month: 'Mai', total: 4950 },
      { month: 'Jun', total: 3800 }
    ];

    const margin = { top: 20, right: 20, bottom: 40, left: 50 };
    const width = 450 - margin.left - margin.right;
    const height = 240 - margin.top - margin.bottom;

    const svg = d3.select(d3Ref.current)
      .attr('viewBox', `0 0 450 240`)
      .append('g')
      .attr('transform', `translate(${margin.left}, ${margin.top})`);

    // X Scale
    const x = d3.scaleBand()
      .range([0, width])
      .domain(chartData.map(d => d.month))
      .padding(0.3);

    // Y Scale
    const y = d3.scaleLinear()
      .domain([0, d3.max(chartData, d => d.total) || 5000])
      .range([height, 0]);

    // Render X Axis
    svg.append('g')
      .attr('transform', `translate(0, ${height})`)
      .call(d3.axisBottom(x))
      .selectAll('text')
      .attr('fill', '#71717a')
      .style('font-size', '10px');

    svg.select('.domain').attr('stroke', '#27272a');
    svg.selectAll('.tick line').attr('stroke', '#27272a');

    // Render Y Axis
    svg.append('g')
      .call(d3.axisLeft(y).ticks(5).tickFormat(d => `R$ ${d}`))
      .selectAll('text')
      .attr('fill', '#71717a')
      .style('font-size', '10px');

    svg.select('.domain').attr('stroke', '#27272a');
    svg.selectAll('.tick line').attr('stroke', '#27272a');

    // Create glowing gradients filter
    const defs = svg.append('defs');
    const filter = defs.append('filter')
      .attr('id', 'glow')
      .attr('x', '-10%')
      .attr('y', '-10%')
      .attr('width', '120%')
      .attr('height', '120%');
    filter.append('feGaussianBlur')
      .attr('stdDeviation', '4')
      .attr('result', 'blur');
    filter.append('feMerge')
      .append('feMergeNode').attr('in', 'blur');
    filter.select('feMerge').append('feMergeNode').attr('in', 'SourceGraphic');

    const gradient = defs.append('linearGradient')
      .attr('id', 'gold-gradient')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');
    gradient.append('stop').attr('offset', '0%').attr('stop-color', '#f59e0b').attr('stop-opacity', 0.85);
    gradient.append('stop').attr('offset', '100%').attr('stop-color', '#d97706').attr('stop-opacity', 0.15);

    // Render Bars
    svg.selectAll('.bar')
      .data(chartData)
      .enter()
      .append('rect')
      .attr('class', 'bar')
      .attr('x', d => x(d.month) || 0)
      .attr('width', x.bandwidth())
      .attr('y', height)
      .attr('height', 0)
      .attr('rx', 4)
      .attr('fill', 'url(#gold-gradient)')
      .transition()
      .duration(1200)
      .attr('y', d => y(d.total))
      .attr('height', d => height - y(d.total));

    // Render Line Path overlay of trend
    const line = d3.line<{ month: string; total: number }>()
      .x(d => (x(d.month) || 0) + x.bandwidth() / 2)
      .y(d => y(d.total));

    svg.append('path')
      .datum(chartData)
      .attr('fill', 'none')
      .attr('stroke', '#fbbf24')
      .attr('stroke-width', 2)
      .attr('filter', 'url(#glow)')
      .attr('d', line);
  };

  // CRUD actions
  const openEditor = (book: Book | null) => {
    if (book) {
      setEditingBook(book);
      setBookTitle(book.title);
      setBookAuthor(book.author);
      setBookDesc(book.description);
      setBookSynopsis(book.synopsis || '');
      setBookCover(book.coverUrl);
      setBookPrice(book.price);
      setBookCategory(book.category);
      setBookIsbn(book.isbn || '');
      setBookPages(book.pagesCount);
      setBookPublisher(book.publisher || 'Lux Veritas');
      setBookChapters(book.chapters || []);
    } else {
      setEditingBook(null);
      setBookTitle('');
      setBookAuthor('');
      setBookDesc('');
      setBookSynopsis('');
      setBookCover('');
      setBookPrice(49.90);
      setBookCategory('desenvolvimento');
      setBookIsbn('');
      setBookPages(120);
      setBookPublisher('Lux Veritas');
      setBookChapters([
        { id: 'c1', title: 'Capítulo 1: O Início', content: 'Digite o conteúdo aqui...' }
      ]);
    }
    setActiveChapIndex(0);
    setShowEditorModal(true);
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookTitle || !bookAuthor) return;

    const finalBook: Book = {
      id: editingBook ? editingBook.id : 'book_' + Math.floor(Math.random() * 1000000),
      title: bookTitle,
      author: bookAuthor,
      description: bookDesc,
      synopsis: bookSynopsis,
      coverUrl: bookCover || 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=300&h=450&fit=crop',
      price: Number(bookPrice),
      category: bookCategory,
      rating: editingBook ? editingBook.rating : 5.0,
      reviewsCount: editingBook ? editingBook.reviewsCount : 0,
      isFeatured: editingBook ? editingBook.isFeatured : false,
      isbn: bookIsbn,
      pagesCount: Number(bookPages),
      publisher: bookPublisher,
      chapters: bookChapters,
      createdAt: editingBook ? editingBook.createdAt : new Date().toISOString()
    };

    try {
      await dbService.saveBook(finalBook);
      await loadData();
      setShowEditorModal(false);
      alert('Manuscrito arquivado e atualizado no acervo da Biblioteca com sucesso.');
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteBook = async (id: string) => {
    if (confirm('Tem certeza absoluta que deseja excluir este livro do catálogo de obras?')) {
      try {
        await dbService.deleteBook(id);
        await loadData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleAddChapter = () => {
    const nextIdx = bookChapters.length + 1;
    const newChap: Chapter = {
      id: 'chap_' + Math.floor(Math.random() * 1000000),
      title: `Capítulo ${nextIdx}: Novo Capítulo`,
      content: 'Conteúdo do capítulo...'
    };
    setBookChapters([...bookChapters, newChap]);
    setActiveChapIndex(bookChapters.length);
  };

  const handleUpdateChapter = (key: 'title' | 'content', value: string) => {
    const updated = [...bookChapters];
    updated[activeChapIndex] = {
      ...updated[activeChapIndex],
      [key]: value
    };
    setBookChapters(updated);
  };

  const handleDeleteChapter = (idx: number) => {
    if (bookChapters.length <= 1) {
      alert('O ebook deve conter pelo menos um capítulo de conteúdo útil.');
      return;
    }
    const updated = bookChapters.filter((_, i) => i !== idx);
    setBookChapters(updated);
    setActiveChapIndex(Math.max(0, idx - 1));
  };

  // Math sum totals
  const totalRevenue = purchases.reduce((acc, p) => acc + (p.status === 'completed' ? p.amount : 0), 0);

  return (
    <div className="pb-16 min-h-[90vh]">
      {/* Brand Identity */}
      <div className="mb-8 pl-1">
        <span className="flex items-center gap-1 text-[11px] text-amber-500 font-bold uppercase tracking-widest leading-none">
          <Sparkles className="w-3.5 h-3.5" /> Administração Central Privileged
        </span>
        <h2 className="font-title-md text-3xl font-medium italic tracking-tight text-slate-100 mt-2">Dra. Eilane Gonzaga</h2>
        <p className="text-zinc-500 text-sm">Painel de gerenciamento do acervo de obras digitais e faturamento.</p>
      </div>

      {loading ? (
        <div className="py-24 flex items-center justify-center">
          <div className="relative w-12 h-12 border-2 border-amber-500/10 border-t-amber-400 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-8">
          {/* Menu Sections Toolbar */}
          <div className="flex border-b border-zinc-900 gap-6 overflow-x-auto scrollbar-none">
            <button
              onClick={() => setActiveTab('analytics')}
              className={`flex items-center gap-2 py-3 border-b-2 text-xs font-semibold uppercase tracking-widest cursor-pointer transition-colors ${
                activeTab === 'analytics' ? 'border-amber-500 text-amber-400' : 'border-transparent text-zinc-500 hover:text-slate-350'
              }`}
            >
              <TrendingUp className="w-4 h-4 text-amber-500" /> Vendas & Métricas
            </button>
            <button
              onClick={() => setActiveTab('books')}
              className={`flex items-center gap-2 py-3 border-b-2 text-xs font-semibold uppercase tracking-widest cursor-pointer transition-colors ${
                activeTab === 'books' ? 'border-amber-500 text-amber-400' : 'border-transparent text-zinc-500 hover:text-slate-350'
              }`}
            >
              <BookOpen className="w-4 h-4 text-emerald-400" /> Acervo (Livros)
            </button>
            <button
              onClick={() => setActiveTab('sales')}
              className={`flex items-center gap-2 py-3 border-b-2 text-xs font-semibold uppercase tracking-widest cursor-pointer transition-colors ${
                activeTab === 'sales' ? 'border-amber-500 text-amber-400' : 'border-transparent text-zinc-500 hover:text-slate-350'
              }`}
            >
              <CreditCard className="w-4 h-4 text-amber-600" /> Log de Transações
            </button>
          </div>

          <AnimatePresence mode="wait">
            {activeTab === 'analytics' && (
              <motion.div
                key="analytics"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="grid grid-cols-1 md:grid-cols-3 gap-6"
              >
                {/* Stats row cards */}
                <div className="bg-zinc-950 border border-zinc-900 rounded-xl p-5 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">FATURAMENTO REALIZADO</span>
                    <div className="font-mono text-3xl font-bold text-amber-500 mt-1">R$ {totalRevenue.toFixed(2)}</div>
                    <p className="text-[10px] text-zinc-650 mt-1 uppercase tracking-widest font-bold">PIX E CARTÃO DOURADO</p>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-amber-950/40 border border-amber-900/40 flex items-center justify-center text-amber-500">
                    <DollarSign className="w-5 h-5 animate-pulse" />
                  </div>
                </div>

                <div className="bg-zinc-950 border border-zinc-900 rounded-xl p-5 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">OBRAS EXPEDIDAS</span>
                    <div className="font-mono text-3xl font-bold text-emerald-400 mt-1">{purchases.length} ex.</div>
                    <p className="text-[10px] text-zinc-650 mt-1 uppercase tracking-widest font-bold">LIVROS ADQUIRIDOS REAL</p>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-emerald-950/40 border border-emerald-900/40 flex items-center justify-center text-emerald-400">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-zinc-950 border border-zinc-900 rounded-xl p-5 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">TOTAL DO ACERVO</span>
                    <div className="font-mono text-3xl font-bold text-indigo-400 mt-1">{books.length} Títulos</div>
                    <p className="text-[10px] text-zinc-650 mt-1 uppercase tracking-widest font-bold">OBRAS EM ARQUIVOS</p>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-indigo-950/40 border border-indigo-900/40 flex items-center justify-center text-indigo-400">
                    <Layers className="w-5 h-5" />
                  </div>
                </div>

                {/* Logarithmic charts card using D3 */}
                <div className="md:col-span-2 bg-zinc-950 border border-zinc-900 rounded-xl p-6 space-y-4">
                  <div className="flex justify-between items-center pr-2">
                    <h3 className="font-title-md text-lg text-slate-200">Previsões de Escala Literária</h3>
                    <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 font-bold font-mono">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> VENDAS MENSAIS (R$)
                    </div>
                  </div>
                  
                  {/* SVG target for D3 bar chart rendering */}
                  <div className="w-full flex justify-center">
                    <svg ref={d3Ref} className="w-full max-w-lg aspect-[450/240]" />
                  </div>
                </div>

                {/* Quick Info checklist */}
                <div className="bg-zinc-950 border border-zinc-900 rounded-xl p-6 space-y-4">
                  <h3 className="font-title-md text-lg text-slate-200 flex items-center gap-1.5"><Info className="w-5 h-5 text-amber-500" /> Diretrizes</h3>
                  <div className="text-zinc-400 text-xs leading-relaxed space-y-3 font-reading-body">
                    <p>
                      <strong>Gerenciador de Obras:</strong> Use a aba "Acervo" para catalogar, excluir ou modificar capítulos editoriais de ebooks clássicos.
                    </p>
                    <p>
                      <strong>Faturamento e Transações:</strong> Toda transação por Cartão ou PIX é arquivada e registrada no banco de dados, sendo visível na aba de Log.
                    </p>
                    <p>
                      <strong>Análise de Foco:</strong> A plataforma monitora de forma síncrona a leitura e progresso de cada membro devidamente registrado.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'books' && (
              <motion.div
                key="books"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                <div className="flex justify-between items-center pr-1">
                  <h3 className="font-title-md text-lg text-slate-200">Manuscritos Cadastrados</h3>
                  <button
                    onClick={() => openEditor(null)}
                    className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:brightness-110 text-zinc-950 text-xs font-bold rounded-lg cursor-pointer transition-all"
                  >
                    <Plus className="w-4 h-4" /> Importar Nova Obra
                  </button>
                </div>

                {/* Grid table */}
                <div className="border border-zinc-900 rounded-xl overflow-hidden bg-zinc-950">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs text-slate-350">
                      <thead>
                        <tr className="bg-zinc-900/50 border-b border-zinc-900 text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
                          <th className="py-4 px-5">Capa</th>
                          <th className="py-4 px-5">Detalhes / Autor</th>
                          <th className="py-4 px-5">Categoria</th>
                          <th className="py-4 px-5">Preço</th>
                          <th className="py-4 px-5">Pág / Capítulos</th>
                          <th className="py-4 px-5 text-center">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-900">
                        {books.map((book) => (
                          <tr key={book.id} className="hover:bg-zinc-900/20 transition-colors">
                            <td className="py-3 px-5">
                              <img
                                src={book.coverUrl}
                                alt={book.title}
                                className="w-10 aspect-[2/3] object-cover rounded shadow border border-zinc-800"
                              />
                            </td>
                            <td className="py-3 px-5">
                              <div className="font-semibold text-slate-100">{book.title}</div>
                              <div className="text-zinc-550 italic mt-0.5">{book.author}</div>
                            </td>
                            <td className="py-3 px-5">
                              <span className="px-2 py-0.5 bg-zinc-900 text-[10px] text-amber-500 uppercase font-bold rounded border border-zinc-800">
                                {categories.find(c => c.id === book.category)?.name || book.category}
                              </span>
                            </td>
                            <td className="py-3 px-5 font-mono font-bold text-slate-300">
                              R$ {book.price.toFixed(2)}
                            </td>
                            <td className="py-3 px-5 font-mono text-zinc-500">
                              {book.pagesCount} pág / {book.chapters?.length || 0} cap.
                            </td>
                            <td className="py-3 px-5">
                              <div className="flex justify-center gap-3">
                                <button
                                  onClick={() => openEditor(book)}
                                  className="p-1.5 hover:bg-zinc-900 rounded text-amber-500 cursor-pointer transition-colors"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteBook(book.id)}
                                  className="p-1.5 hover:bg-zinc-900 rounded text-rose-500 cursor-pointer transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'sales' && (
              <motion.div
                key="sales"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                <div className="flex items-center gap-2 pr-1">
                  <CreditCard className="w-5 h-5 text-amber-500" />
                  <h3 className="font-title-md text-lg text-slate-200">Log de Vendas Realizadas</h3>
                </div>

                <div className="border border-zinc-900 bg-zinc-950 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto col-span-3">
                    <table className="w-full border-collapse text-left text-xs text-slate-300">
                      <thead>
                        <tr className="bg-zinc-900/50 border-b border-zinc-900 text-[10px] text-zinc-500 font-bold uppercase tracking-widest pl-2">
                          <th className="py-4 px-5">ID Transação</th>
                          <th className="py-4 px-5">Cliente ID</th>
                          <th className="py-4 px-5">Livro ID</th>
                          <th className="py-4 px-5">Preço</th>
                          <th className="py-4 px-5">Método</th>
                          <th className="py-4 px-5">Status</th>
                          <th className="py-4 px-5">Data</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-900 font-mono text-[11px]">
                        {purchases.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-10 text-center italic text-zinc-650">Nenhuma transação financeira processada até o momento.</td>
                          </tr>
                        ) : (
                          purchases.map((pur) => (
                            <tr key={pur.id} className="hover:bg-zinc-900/20 transition-all">
                              <td className="py-3.5 px-5 font-bold text-amber-500">{pur.id}</td>
                              <td className="py-3.5 px-5 text-zinc-500">{pur.userId}</td>
                              <td className="py-3.5 px-5 text-slate-205">{pur.bookId}</td>
                              <td className="py-3.5 px-5 font-bold text-slate-200">R$ {pur.amount.toFixed(2)}</td>
                              <td className="py-3.5 px-5 text-zinc-400 capitalize">{pur.paymentMethod}</td>
                              <td className="py-3.5 px-5">
                                <span className="px-2 py-0.5 rounded bg-emerald-950 border border-emerald-800 text-emerald-400 text-[9px] font-bold uppercase tracking-wider">
                                  {pur.status}
                                </span>
                              </td>
                              <td className="py-3.5 px-5 text-zinc-500">
                                {new Date(pur.createdAt).toLocaleDateString('pt-BR')}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Chapter & Book CRUD Editor Modal Canvas wrapper */}
      <AnimatePresence>
        {showEditorModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-4xl max-h-[90vh] bg-zinc-950 border border-amber-500/10 rounded-2xl overflow-hidden shadow-2xl flex flex-col justify-between"
            >
              <div className="p-4 border-b border-zinc-900 flex justify-between items-center bg-zinc-900/50">
                <h3 className="font-title-md text-lg text-slate-100 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  {editingBook ? 'Modificar Obra no Acervo' : 'Incorporar Novo Manuscrito'}
                </h3>
                <button
                  onClick={() => setShowEditorModal(false)}
                  className="p-1.5 hover:bg-zinc-800 text-zinc-500 hover:text-slate-250 rounded-full transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable form sections */}
              <form onSubmit={handleSaveBook} className="p-6 md:p-8 overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-2 gap-8 scrollbar-none">
                
                {/* Meta details column */}
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest pl-1">Título do Livro</label>
                      <input
                        type="text"
                        value={bookTitle}
                        onChange={(e) => setBookTitle(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-850 focus:border-amber-500 rounded px-3 py-2 text-xs text-slate-100"
                        placeholder="O Poder do Foco"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest pl-1">Autor da Obra</label>
                      <input
                        type="text"
                        value={bookAuthor}
                        onChange={(e) => setBookAuthor(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-850 focus:border-amber-500 rounded px-3 py-2 text-xs text-slate-100"
                        placeholder="A. K. Valerius"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest pl-1">Preço Público (R$)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={bookPrice}
                        onChange={(e) => setBookPrice(Number(e.target.value))}
                        className="w-full bg-zinc-900 border border-zinc-850 focus:border-amber-500 rounded px-3 py-2 text-xs text-slate-100 font-mono"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest pl-1">Categoria de Categoria</label>
                      <select
                        value={bookCategory}
                        onChange={(e) => setBookCategory(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-850 focus:border-amber-500 rounded px-3 py-2 text-xs text-amber-500 font-bold"
                      >
                        {categories.filter(c => c.id !== 'all').map(cat => (
                          <option key={cat.id} value={cat.id}>{cat.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest pl-1">Nº Páginas</label>
                      <input
                        type="number"
                        value={bookPages}
                        onChange={(e) => setBookPages(Number(e.target.value))}
                        className="w-full bg-zinc-900 border border-zinc-850 focus:border-amber-500 rounded px-3 py-2 text-xs text-slate-100 font-mono"
                      />
                    </div>
                    <div className="space-y-1 md:col-span-2">
                      <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest pl-1">Editora do Manuscrito</label>
                      <input
                        type="text"
                        value={bookPublisher}
                        onChange={(e) => setBookPublisher(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-850 focus:border-amber-500 rounded px-3 py-2 text-xs text-slate-100"
                        placeholder="Lux Veritas"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    <div className="space-y-1">
                      <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest pl-1">ISBN Identificador</label>
                      <input
                        type="text"
                        value={bookIsbn}
                        onChange={(e) => setBookIsbn(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-850 focus:border-amber-500 rounded px-3 py-2 text-xs text-slate-300 font-mono"
                        placeholder="978-85-..."
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest pl-1">URL da Imagem da Capa (Cover)</label>
                      <input
                        type="url"
                        value={bookCover}
                        onChange={(e) => setBookCover(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-850 focus:border-amber-500 rounded px-3 py-2 text-xs text-slate-350"
                        placeholder="https://exemplo.com/capa.jpg"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest pl-1">Breve Descrição do Catálogo</label>
                    <input
                      type="text"
                      value={bookDesc}
                      onChange={(e) => setBookDesc(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-850 focus:border-amber-500 rounded px-3 py-2 text-xs text-slate-100"
                      placeholder="Descreva em uma frase chamativa do card..."
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest pl-1">Sinopse Expandida da Ficha técnica</label>
                    <textarea
                      value={bookSynopsis}
                      onChange={(e) => setBookSynopsis(e.target.value)}
                      rows={3}
                      className="w-full bg-zinc-900 border border-zinc-850 focus:border-amber-500 rounded px-3 py-2 text-xs text-slate-100 resize-none font-reading-body"
                      placeholder="Histórico ou resumo literário completo da obra..."
                    />
                  </div>
                </div>

                {/* Chapters list column */}
                <div className="flex flex-col space-y-4">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest">Capítulos (Digitalizadores)</label>
                    <button
                      type="button"
                      onClick={handleAddChapter}
                      className="px-2 py-1 border border-zinc-800 hover:border-amber-500/20 text-amber-500 bg-zinc-950 text-[10px] font-bold rounded flex items-center gap-1 transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" /> Incluir Capítulo
                    </button>
                  </div>

                  {/* Chapter tab slider selectors */}
                  <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                    {bookChapters.map((chap, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveChapIndex(idx)}
                        className={`px-3 py-1.5 border rounded text-[10px] font-semibold tracking-wider whitespace-nowrap transition-all flex items-center gap-1.5 ${
                          idx === activeChapIndex
                            ? 'border-amber-500 bg-zinc-900 text-amber-400'
                            : 'border-zinc-850 bg-zinc-950 text-zinc-450 hover:text-slate-300'
                        }`}
                      >
                        Cap {idx + 1}
                        {bookChapters.length > 1 && (
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteChapter(idx);
                            }}
                            className="bg-black/20 hover:bg-rose-500/20 text-rose-500 hover:scale-110 p-0.5 rounded cursor-pointer"
                          >
                            ×
                          </span>
                        )}
                      </button>
                    ))}
                  </div>

                  {/* Active Chapter Details formulation */}
                  <div className="flex-1 bg-zinc-900/50 rounded-xl p-4 border border-zinc-850 space-y-3.5">
                    <div className="space-y-1">
                      <label className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest">Título do Capítulo {activeChapIndex + 1}</label>
                      <input
                        type="text"
                        value={bookChapters[activeChapIndex]?.title || ''}
                        onChange={(e) => handleUpdateChapter('title', e.target.value)}
                        placeholder="Ex: Capítulo I: A Alvorada"
                        className="w-full bg-zinc-950 border border-zinc-850 rounded px-3 py-2 text-xs text-slate-100 focus:border-amber-500"
                        required
                      />
                    </div>
                    
                    <div className="flex-1 flex flex-col space-y-1">
                      <label className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest">Parágrafos do Capítulo (separe com 2 quebras de linha para simular páginas)</label>
                      <textarea
                        value={bookChapters[activeChapIndex]?.content || ''}
                        onChange={(e) => handleUpdateChapter('content', e.target.value)}
                        placeholder="Insira os parágrafos de texto da obra aqui..."
                        className="w-full bg-zinc-950 border border-zinc-850 rounded p-3 text-xs text-slate-300 resize-none flex-1 font-reading-body leading-relaxed min-h-[160px]"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Save core controls footer */}
                <div className="col-span-1 md:col-span-2 pt-4 border-t border-zinc-900 flex justify-end gap-3.5">
                  <button
                    type="button"
                    onClick={() => setShowEditorModal(false)}
                    className="px-6 py-2.5 bg-zinc-900 border border-zinc-800 text-zinc-500 hover:text-slate-300 text-xs font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    Descartar Alterações
                  </button>
                  <button
                    type="submit"
                    className="px-8 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:brightness-110 active:scale-[0.98] text-zinc-950 text-xs font-bold rounded-lg transition-all cursor-pointer"
                  >
                    Salvar e Publicar Obra
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
