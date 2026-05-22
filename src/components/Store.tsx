import React, { useState, useEffect } from 'react';
import { Book, Category, Review, Purchase, ReadingProgress } from '../types';
import { dbService, INITIAL_CATEGORIES } from '../firebase/dbService';
import BookCard from './BookCard';
import PaymentModal from './PaymentModal';
import { Search, Compass, Star, ChevronLeft, ShoppingBag, Sparkles, BookOpen, Clock, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface StoreProps {
  userId: string | null;
  purchases: Purchase[];
  purchasedBookIds: string[];
  progresses: ReadingProgress[];
  onBookSelected: (book: Book) => void;
  onRefreshPurchases: () => void;
}

export default function Store({
  userId,
  purchases,
  purchasedBookIds,
  progresses,
  onBookSelected,
  onRefreshPurchases
}: StoreProps) {
  const [books, setBooks] = useState<Book[]>([]);
  const [categories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [selectedBookReviews, setSelectedBookReviews] = useState<Review[]>([]);
  const [showPayment, setShowPayment] = useState(false);
  const [loading, setLoading] = useState(true);

  // Review state
  const [newReviewText, setNewReviewText] = useState('');
  const [newReviewRating, setNewReviewRating] = useState(5);

  useEffect(() => {
    loadBooks();
  }, []);

  const loadBooks = async () => {
    setLoading(true);
    try {
      const allBooks = await dbService.getBooks();
      setBooks(allBooks);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const getReviews = async (bookId: string) => {
    try {
      const reviews = await dbService.getReviews(bookId);
      setSelectedBookReviews(reviews);
    } catch (e) {
      console.error(e);
    }
  };

  const selectBook = async (book: Book) => {
    setSelectedBook(book);
    getReviews(book.id);
  };

  const handlePurchaseSuccess = async (method: 'pix' | 'credit_card') => {
    if (!userId || !selectedBook) return;

    const newPurchase: Purchase = {
      id: 'purch-' + Math.floor(Math.random() * 1000000),
      userId,
      bookId: selectedBook.id,
      amount: selectedBook.price,
      status: 'completed',
      paymentMethod: method,
      createdAt: new Date().toISOString()
    };

    try {
      await dbService.savePurchase(newPurchase);
      setShowPayment(false);
      onRefreshPurchases();
      alert(`Parabéns! "${selectedBook.title}" foi adquirido com sucesso e já está disponível em sua biblioteca.`);
    } catch (error) {
      console.error('Error recording purchase:', error);
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !selectedBook || !newReviewText.trim()) return;

    const newReview: Review = {
      id: 'rev-' + Math.floor(Math.random() * 1000000),
      bookId: selectedBook.id,
      userName: localStorage.getItem('premium_library_current_user') 
        ? JSON.parse(localStorage.getItem('premium_library_current_user')!).displayName 
        : 'Assinante Anônimo',
      rating: newReviewRating,
      text: newReviewText,
      createdAt: new Date().toISOString()
    };

    try {
      await dbService.saveReview(newReview);
      
      // Update book cached stars slightly
      const reviewsC = [...selectedBookReviews, newReview];
      setSelectedBookReviews(reviewsC);
      
      const avg = reviewsC.reduce((acc, r) => acc + r.rating, 0) / reviewsC.length;
      const updatedBook = {
        ...selectedBook,
        rating: Number(avg.toFixed(1)),
        reviewsCount: reviewsC.length
      };

      await dbService.saveBook(updatedBook);
      setSelectedBook(updatedBook);

      // Reload
      const allB = await dbService.getBooks();
      setBooks(allB);

      setNewReviewText('');
      setNewReviewRating(5);
    } catch (error) {
      console.error('Error adding review:', error);
    }
  };

  // Recommendations: Filters out purchased books, matching similar interests
  const recommendations = books
    .filter(b => !purchasedBookIds.includes(b.id))
    .slice(0, 3);

  // Featured books
  const featuredBooks = books.filter(b => b.isFeatured);

  // Dynamic book filtering
  const filteredBooks = books.filter(book => {
    const matchCategory = selectedCategory === 'all' || book.category === selectedCategory;
    const matchSearch = book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        book.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        book.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  return (
    <div className="pb-16 min-h-[90vh]">
      <AnimatePresence mode="wait">
        {!selectedBook ? (
          <motion.div
            key="catalog"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-8"
          >
            {/* Header branding */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <span className="flex items-center gap-1.5 text-xs text-amber-500 font-bold uppercase tracking-widest pl-0.5">
                  <Compass className="w-4 h-4" /> Editorial de Obras Exclusivas
                </span>
                <h2 className="font-title-md text-3xl italic font-medium tracking-tight text-slate-100">Cataratas de Conhecimento</h2>
                <p className="text-zinc-500 text-sm mt-1">Navegue por nossa seleta seleção de sabedoria literária refinada.</p>
              </div>

              {/* Enhanced Search Input */}
              <div className="relative w-full md:max-w-xs">
                <Search className="absolute left-3.5 top-3 w-4 h-4 text-zinc-650" />
                <input
                  type="text"
                  placeholder="Pesquisar autor ou livro..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-zinc-950/70 border border-zinc-900 focus:border-amber-500 rounded-lg pl-10 pr-4 py-2.5 text-sm text-slate-200 placeholder:text-zinc-600 focus:ring-0 transition-all shadow-md"
                />
              </div>
            </div>

            {loading ? (
              <div className="py-24 flex items-center justify-center">
                <div className="relative w-12 h-12 border-2 border-amber-500/10 border-t-amber-400 rounded-full animate-spin" />
              </div>
            ) : (
              <>
                {/* Category Slider Tabs */}
                <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-none">
                  {categories.map((cat) => {
                    const isSelected = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`flex items-center gap-2 px-5 py-2 rounded-full border text-xs font-semibold tracking-wider transition-all cursor-pointer whitespace-nowrap ${
                          isSelected
                            ? 'bg-gradient-to-r from-amber-500 to-amber-600 border-amber-500 text-zinc-950 shadow-lg shadow-amber-500/10'
                            : 'bg-zinc-950 border-zinc-900 text-zinc-400 hover:border-zinc-800 hover:text-slate-200'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          {cat.icon}
                        </span>
                        {cat.name}
                      </button>
                    );
                  })}
                </div>

                {/* Featured carousel (only if no category filtering) */}
                {selectedCategory === 'all' && searchQuery === '' && featuredBooks.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-amber-500" />
                      <h3 className="font-title-md text-xl text-slate-200">Recomendados em Destaque</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gradient-to-br from-zinc-950 to-zinc-900 border border-zinc-900 rounded-2xl p-6 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 blur-3xl rounded-full" />
                      <div className="relative flex flex-col justify-between space-y-6 md:pr-4">
                        <div className="space-y-2">
                          <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-500 text-[10px] font-bold uppercase tracking-widest leading-none">A Obra do Mês</span>
                          <h4 className="font-title-md text-2xl text-slate-100 italic leading-snug">{featuredBooks[0].title}</h4>
                          <p className="text-zinc-400 text-sm italic font-reading-body leading-relaxed">{featuredBooks[0].author}</p>
                          <p className="text-zinc-500 text-xs leading-relaxed line-clamp-3 mt-2">{featuredBooks[0].description}</p>
                        </div>
                        <div className="flex items-center justify-between gap-4 pt-4 border-t border-zinc-900">
                          <div>
                            <div className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">Valor Exclusivo</div>
                            <div className="text-amber-500 font-bold text-xl font-mono">R$ {featuredBooks[0].price.toFixed(2)}</div>
                          </div>
                          <button
                            onClick={() => selectBook(featuredBooks[0])}
                            className="bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-title font-bold px-5 py-2.5 rounded-lg shadow-lg active:scale-95 transition-all cursor-pointer"
                          >
                            Analisar Obra
                          </button>
                        </div>
                      </div>
                      <div className="hidden md:flex justify-end pr-4">
                        <div className="w-48 aspect-[2/3] transform rotate-3 hover:rotate-0 transition-transform duration-500 shadow-2xl rounded-lg overflow-hidden border border-amber-500/10 relative">
                          <img src={featuredBooks[0].coverUrl} alt={featuredBooks[0].title} className="w-full h-full object-cover" />
                          <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/80 via-black/10 to-transparent pointer-events-none" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Main Catalogue Grid */}
                <div className="space-y-4">
                  <h3 className="font-title-md text-xl text-slate-200">
                    {selectedCategory === 'all' ? 'Toda a Coleção' : categories.find(c => c.id === selectedCategory)?.name}
                  </h3>
                  {filteredBooks.length === 0 ? (
                    <div className="py-16 text-center border border-dashed border-zinc-900 rounded-xl text-zinc-500">
                      <AlertCircle className="w-12 h-12 mx-auto text-zinc-700 mb-2" />
                      <p className="text-sm">Nenhum livro condizente com a seleção foi encontrado.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                      {filteredBooks.map((book) => {
                        const progress = progresses.find(p => p.bookId === book.id);
                        return (
                          <BookCard
                            key={book.id}
                            book={book}
                            progress={progress}
                            isPurchased={purchasedBookIds.includes(book.id)}
                            onClick={() => selectBook(book)}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </motion.div>
        ) : (
          /* Book Detail Screen */
          <motion.div
            key="detail"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="space-y-6"
          >
            {/* Back button */}
            <button
              onClick={() => setSelectedBook(null)}
              className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-amber-400 font-bold uppercase tracking-widest cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" /> Catálogo
            </button>

            {/* Book Info Panel */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Cover Column */}
              <div className="flex flex-col items-center">
                <div className="w-56 aspect-[2/3] shadow-2xl rounded-xl overflow-hidden shelf-shadow border border-amber-500/20 relative">
                  <img src={selectedBook.coverUrl} alt={selectedBook.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/80 via-black/10 to-transparent pointer-events-none" />
                </div>
                <div className="mt-4 flex items-center gap-1 font-mono text-xs text-zinc-650">
                  <span>ISBN: {selectedBook.isbn || 'Mencionar fólio'}</span> • <span>Editora: {selectedBook.publisher || 'Lux Veritas'}</span>
                </div>
              </div>

              {/* Text Meta Column */}
              <div className="md:col-span-2 space-y-6">
                <div>
                  <h2 className="font-title-md text-3xl md:text-4xl text-slate-100 leading-tight italic font-medium">
                    {selectedBook.title}
                  </h2>
                  <p className="text-zinc-500 hover:text-amber-400 italic text-sm mt-1 cursor-default">{selectedBook.author}</p>
                  
                  {/* Category tag */}
                  <div className="inline-block mt-3 px-3 py-1 bg-zinc-950 border border-zinc-800 rounded-full text-[10px] uppercase font-bold tracking-widest text-amber-500">
                    {categories.find(c => c.id === selectedBook.category)?.name}
                  </div>
                </div>

                {/* Rating blocks */}
                <div className="flex items-center gap-6 py-4 border-y border-zinc-900">
                  <div className="text-center md:text-left">
                    <div className="flex items-center justify-center md:justify-start gap-1 font-mono text-slate-100 text-lg font-bold">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400 inline" /> {selectedBook.rating}
                    </div>
                    <div className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest mt-0.5">{selectedBook.reviewsCount} Avaliações</div>
                  </div>
                  <div className="h-8 w-[1px] bg-zinc-900" />
                  <div className="text-center md:text-left">
                    <div className="font-mono text-slate-100 text-lg font-bold flex items-center gap-1 justify-center md:justify-start">
                      <BookOpen className="w-4 h-4 text-amber-500" /> {selectedBook.pagesCount}
                    </div>
                    <div className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest mt-0.5">Páginas de Leitura</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs uppercase font-bold tracking-widest text-zinc-500">Sinopse da Obra</h4>
                  <p className="text-zinc-400 text-sm font-reading-body leading-relaxed max-w-xl">
                    {selectedBook.synopsis || selectedBook.description}
                  </p>
                </div>

                {/* Purchase Button Block */}
                <div className="flex items-center gap-6 pt-4">
                  {purchasedBookIds.includes(selectedBook.id) ? (
                    <button
                      onClick={() => onBookSelected(selectedBook)}
                      className="flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:brightness-110 px-8 py-4 text-zinc-950 font-bold rounded-lg shadow-lg shadow-amber-500/10 cursor-pointer active:scale-95 transition-all text-sm w-full md:w-auto"
                    >
                      <BookOpen className="w-4 h-4" /> Ler Agora Mesmo
                    </button>
                  ) : (
                    <div className="flex flex-col md:flex-row md:items-center gap-4 w-full">
                      <div className="px-5 py-3.5 bg-zinc-950 border border-zinc-900 rounded-lg text-center md:text-left min-w-[140px]">
                        <div className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest">Preço Unificado</div>
                        <div className="text-amber-500 font-bold text-2xl font-mono mt-0.5">R$ {selectedBook.price.toFixed(2)}</div>
                      </div>
                      <button
                        onClick={() => {
                          if (!userId) {
                            alert('Acesse com sua conta para poder efetuar de forma oficial a compra do livro.');
                            return;
                          }
                          setShowPayment(true);
                        }}
                        className="flex-1 md:flex-initial flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-amber-650 hover:brightness-110 px-10 py-4 text-zinc-950 font-bold rounded-lg shadow-lg shadow-amber-500/10 cursor-pointer active:scale-95 transition-all text-sm"
                      >
                        <ShoppingBag className="w-4 h-4" /> Comprar ebook
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Critique and reviews block */}
            <div className="border-t border-zinc-900 pt-8 mt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Writing reviews form */}
              <div className="space-y-4">
                <h3 className="font-title-md text-lg text-slate-200">Deixar Crítica Literária</h3>
                <form onSubmit={handleAddReview} className="space-y-4 bg-zinc-950/40 border border-zinc-900/60 rounded-xl p-5">
                  <div className="space-y-1">
                    <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest pl-1">Seu Veredito (Nota)</label>
                    <div className="flex gap-1.5 py-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setNewReviewRating(star)}
                          className="p-1 focus:outline-none transition-transform active:scale-95"
                        >
                          <Star className={`w-6 h-6 ${star <= newReviewRating ? 'fill-amber-400 text-amber-400' : 'text-zinc-700'}`} />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest pl-1">Texto da Crítica</label>
                    <textarea
                      value={newReviewText}
                      onChange={(e) => setNewReviewText(e.target.value)}
                      rows={4}
                      placeholder="Redija aqui os insights estéticos e acadêmicos sobre este fólio..."
                      className="w-full bg-zinc-900/50 border border-zinc-800/80 focus:border-amber-400/50 rounded-lg p-3 text-xs text-slate-100 placeholder:text-zinc-600 focus:ring-0 resize-none font-reading-body leading-relaxed"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-zinc-900 hover:bg-zinc-850 hover:border-amber-500/20 border border-zinc-800 text-amber-500 font-semibold text-xs rounded-lg transition-all cursor-pointer select-none"
                  >
                    Publicar Crítica
                  </button>
                </form>
              </div>

              {/* Displaying reviews list and stats */}
              <div className="md:col-span-2 space-y-4">
                <h3 className="font-title-md text-lg text-slate-200">Críticas Publicadas</h3>
                {selectedBookReviews.length === 0 ? (
                  <p className="text-zinc-550 text-xs italic py-10 pl-2">Nenhuma observação foi tecida para esta obra ainda.</p>
                ) : (
                  <div className="space-y-4 max-h-[360px] overflow-y-auto pr-2 scrollbar-none">
                    {selectedBookReviews.map((rev) => (
                      <div key={rev.id} className="p-4 bg-zinc-950 border border-zinc-900 rounded-lg space-y-2">
                        <div className="flex justify-between items-center">
                          <div className="text-xs text-slate-300 font-bold tracking-tight">{rev.userName}</div>
                          <div className="flex gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star key={i} className={`w-2.5 h-2.5 ${i < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-zinc-800'}`} />
                            ))}
                          </div>
                        </div>
                        <p className="text-zinc-400 text-xs font-reading-body leading-relaxed">
                          {rev.text}
                        </p>
                        <div className="text-[9px] text-zinc-600 font-bold uppercase tracking-wider font-mono">
                          {new Date(rev.createdAt).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Checkout Modal Payment Frame */}
      <AnimatePresence>
        {showPayment && selectedBook && (
          <PaymentModal
            book={selectedBook}
            onClose={() => setShowPayment(false)}
            onSuccess={handlePurchaseSuccess}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
