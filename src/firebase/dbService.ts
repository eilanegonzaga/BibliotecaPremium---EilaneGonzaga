import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot
} from 'firebase/firestore';
import { db, auth, isFirebaseConfigured } from './config';
import { Book, User, Purchase, ReadingProgress, Favorite, Bookmark, Review, Category } from '../types';

// Custom operations enum as required by Firebase guides
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  };
}

// Structuring firestore error handler from firebase-skill
function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified || null,
      isAnonymous: auth?.currentUser?.isAnonymous || null,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// SEED DATA: Premium Initial Books in Portuguese
export const INITIAL_CATEGORIES: Category[] = [
  { id: 'all', name: 'Todos', slug: 'todos', icon: 'auto_stories' },
  { id: 'desenvolvimento', name: 'Desenvolvimento Pessoal', slug: 'desenvolvimento', icon: 'psychology' },
  { id: 'marketing', name: 'Marketing Digital', slug: 'marketing', icon: 'trending_up' },
  { id: 'atracao', name: 'Lei da Atração', slug: 'atracao', icon: 'auto_awesome' },
  { id: 'ficcao', name: 'Ficção Literária', slug: 'ficcao', icon: 'movie_filter' },
];

export const INITIAL_BOOKS: Book[] = [
  {
    id: 'poder_da_mente',
    title: 'O Poder da Mente',
    author: 'Elena Valerius',
    description: 'A maestria do foco e o redesenho dos limites cognitivos.',
    synopsis: 'Uma jornada tátil e científica pela maestria do foco pessoal. Aprenda a canalizar suas faculdades mentais e intelectuais para reescrever seus próprios hábitos de concentração em um mundo de ruído infinito.',
    coverUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBqC13fnA53UK_yj88umukm-WflpTd_bsSK0CZ-CxzWENC2t6NyYwmF8aFV2TDF0QiLCTP7UFPIjJslzeuTvsyrlzqqfQn4QmLnwm20dwea6ne6cxcEFmCQ9Cvk57_gYj5rVMp89SyAl1RCRmkEXrbCJNew_PSXdEyTGS_AaNx-vHpjXXPZQMfQ80Y0pHjDBQLmMM9oSbOmJxBftjYXNfn9oImQL7J5C3UjyXcJQCu-XyeLf0mREMFms4MVarps5FiHn5N6AMks2pOF',
    price: 49.90,
    category: 'desenvolvimento',
    rating: 4.9,
    reviewsCount: 384,
    isFeatured: true,
    isbn: '978-85-11-20412-1',
    pagesCount: 120,
    publisher: 'Lux Veritas',
    createdAt: new Date().toISOString(),
    chapters: [
      {
        id: 'cap1',
        title: 'Capítulo 1: A Ancoragem da Atenção',
        content: `O silêncio absoluto não é apenas a ausência de som, mas a quietude da mente em ação.\n\nNa era da hiperestimulação constante, nossa capacidade de focar tornou-se o recurso mais raro e valioso da economia humana. Aqueles que dominam a arte de manter a mente imóvel diante do furacão de notificações e agendas dominam seu próprio destino.\n\nImagine a sua atenção como um farol no mar escuro. Tudo o que necessita de luz para existir busca o reflexo desse farol. Mas, se o feixe de luz oscila a cada nova onda, nenhuma embarcação poderá encontrar o porto seguro. A ancoragem consiste em fortalecer o maquinário de foco, fixando o farol na direção desejada.`
      },
      {
        id: 'cap2',
        title: 'Capítulo 2: Ruído contra Sabor',
        content: `Muitos confundem estímulo com satisfação.\n\nO cérebro primitivo reage à velocidade. Cada sinal vibratório ou imagem colorida dispara pequenas doses de dopamina, criando um circuito vicioso de busca infrutífera. Para neutralizar esse mecanismo, o estudante do foco deve adotar a abstinência seletiva de informação de baixo impacto.\n\nAo silenciar as notificações externas, você cria o espaço necessário para a voz profunda da intuição e da criatividade surgir. O verdadeiro luxo intelectual da atualidade é possuir horas inteiras de foco ininterrupto.`
      }
    ]
  },
  {
    id: 'mestres_do_trafego',
    title: 'Mestres do Tráfego',
    author: 'Julian V. Sterling',
    description: 'Ebook de Marketing Digital focado em escala ética e de alta conversão.',
    synopsis: 'Desvende as mecânicas ocultas da engenharia de audiência. Julian Sterling expõe os segredos para estruturar campanhas precisas e fluxos de alta conversão para produtos que resolvem problemas reais estruturado sob uma ótica de negócios luxuosa.',
    coverUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDMiTt5wJGvK-5rIT22ijbjSOiJOEvKHlVY0FuO7Qfr-ouWWddZH7Qwdk8KJZvpLsNTfRbI9UmKQKm6pbsqccGIfee_oUZ9z6kj36CUL887LHBgzwf66oEHAv6o8hrhMfsTRaLkC0cDw91pKTXQ_9VT5mk83UDTBgEJdjN0HAFkRe5YW7CTP9LjR4iXwoo8axi7BLVgUeSoN_MEZlXeGy2Z-sJxZIxhkdKE66bRwhhjlboTwa4pgAXGxzCFqPVa-M84TQuJJMzMyuxX',
    price: 79.00,
    category: 'marketing',
    rating: 4.8,
    reviewsCount: 520,
    isFeatured: true,
    isbn: '978-85-23-45123-0',
    pagesCount: 154,
    publisher: 'Lux Veritas',
    createdAt: new Date().toISOString(),
    chapters: [
      {
        id: 'cap1',
        title: 'Capítulo 1: A Ciência da Atenção Comprada',
        content: `O tráfego nada mais é do que rios de consciência flutuando pela internet.\n\nComprar publicidade digital não se resume a operar painéis técnicos complexos; envolve decodificar o desejo latente da audiência. Todo clique carrega uma necessidade não verbalizada.\n\nCampanhas bem-sucedidas tratam cada usuário com a reverência de quem oferece uma solução Premium. O primeiro segundo de exibição de um anúncio dita o tom da relação que será construída com a marca.`
      },
      {
        id: 'cap2',
        title: 'Capítulo 2: Engenharia de Conversão',
        content: `Para converter, primeiro é preciso esclarecer.\n\nA clareza vence as barreiras da desconfiança. Redija ofertas que não deixem dúvidas sobre o valor intangível do seu produto. Use a estética visual e a consistência das cores escuras e douradas para guiar o olhar do comprador desde a curiosidade até o checkout confiável.`
      }
    ]
  },
  {
    id: 'manifestando_riqueza',
    title: 'Manifestando Riqueza',
    author: 'Elena Valerius',
    description: 'A psicologia da abundância baseada na Lei da Atração prática.',
    synopsis: 'Aprenda as frequências de ressonância da prosperidade de uma maneira prática e conceitual. Elena Valerius aborda como reestruturar nossa relação com o dinheiro, abandonando as mentalidades de escassez para alcançar a genuína tranquilidade financeira e a abundância criativa.',
    coverUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA8wgm6NX5Dy_4kaSFHyCTdH7UDkU7XzPjyxx97FzRCEj_mfRSlP5rrcYnWqCRKNUrtBX9GI_wsYnXJF-ipmmnlcqc-w1d-Musu2lvY44Cm8CCbvIRzqgYSpgSQ2RCM8Dew5244CHJtBNiDkE2P6LhOF5aAZtBOvF00Z8oNjV6R24OufhPMTHVCz5xj5BplqnnxO6GOCqlew7z4MD0o1qg-A_Lme7zsw03qS_sD8c__0_XC6QM6UO4DAPE91gZAL-RA9GIBwplEMXKR',
    price: 89.90,
    category: 'atracao',
    rating: 4.9,
    reviewsCount: 1250,
    isFeatured: true,
    isbn: '978-85-30-10293-8',
    pagesCount: 186,
    publisher: 'Lux Veritas',
    createdAt: new Date().toISOString(),
    chapters: [
      {
        id: 'cap1',
        title: 'Capítulo 1: O Alinhamento da Abundância',
        content: `Manifestar riqueza não é atrair moedas, mas adotar a mente que a gera de modo sustentável.\n\nA escassez é uma ótica distorcida que limita as suas ações. Quando operamos no medo da perda, tomamos decisões lentas, medrosas e pouco expansivas. Para romper esse ciclo, o participante deve visualizar o dinheiro como um fluxo de energia vital.\n\nSintonize suas energias nas lições de grandes mestres da história, harmonizando suas finanças com ações nobres e éticas.`
      },
      {
        id: 'cap2',
        title: 'Capítulo 2: Frequência e Intenção',
        content: `A sua intenção dita o resultado.\n\nNo momento em que você age com foco em expandir e educar, o universo retribui em igual intensidade. Planeje seus passos financeiros com a confiança inabalável de um ourives que molda uma joia sob medida.`
      }
    ]
  },
  {
    id: 'alquimia_do_tempo',
    title: 'A Alquimia do Tempo',
    author: 'A. K. Sterling',
    description: 'Edição de Colecionador explorando metafísica e dobras do destino.',
    synopsis: 'Uma jornada filosófica pelas dobras mais profundas do tempo humano. Através de metáforas poéticas e estudos reflexivos sobre a durabilidade da consciência, este manuscrito instiga o leitor a encontrar o eterno no efêmero.',
    coverUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBvwA43IfwhZ7ZJmqxSl9S0RQdBDutO3LbvOtp9Qdnhlal28K-p8S4_gPVYs3voH5PK8PImeL9x1a4W9DLIhMC2lK_-ZV-fGx5BVsa4SCElf4Rjfh2kC0o67TbuCLYMHaSg_D9JfvC1fDR9HwxZtoj6WRFJzWDnX5KrqXlpmyw_iXdfqgWlUzV_hREq5Fhhm0ezmkAN7aylow0zci08Ge2N_22DLp2LXA_yaGYxF8T1Ugl9N2zVHaTDGjNsg427uONB6_pMNOmFYAq-',
    price: 95.00,
    category: 'ficcao',
    rating: 4.8,
    reviewsCount: 2450,
    isFeatured: true,
    isbn: '978-3-16-148410-0',
    pagesCount: 432,
    publisher: 'Lux Veritas',
    createdAt: new Date().toISOString(),
    chapters: [
      {
        id: 'cap1',
        title: 'Capítulo I: A Ampulheta Estelar',
        content: `O tempo não passa; nós é que nos distanciamos de suas dobras.\n\nNa tranquilidade de uma noite fria, as páginas deste tom refletem segredos celestes e terrestres. Cada grão de areia que desliza pela ampulheta representa um momento eternizado na tapeçaria existencial da humanidade.\n\nAprender a gerir o tempo não é compactar agendas, mas sim conferir peso literário e experiencial a cada ato.`
      },
      {
        id: 'cap2',
        title: 'Capítulo II: O Ritmo do Silêncio',
        content: `No silêncio, a compressão dos séculos se faz visível.\n\nEscrever memórias e revivê-las através das páginas é a única máquina do tempo confiável que já inventamos.`
      }
    ]
  },
  {
    id: 'retrato_dorian_gray',
    title: 'O Retrato de Dorian Gray',
    author: 'Oscar Wilde',
    description: 'A clássica obra literária com estética cinemática premium e notas exclusivas.',
    synopsis: 'A célebre obra que examina a beleza imutável, o hedonismo e a decadência moral sob a elegante ótica editorial da Biblioteca Premium. Acompanha notas críticas exclusivas de Heloísa Machado.',
    coverUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDJNk9mJLwwbI3jMg5PfECR1QgGfqgMhUnzxJlAxPBhm_HI_Dw9uM0ULcbCdHSqC1Mrp8gb2-CqOGsHrGC1LplA0PVzhcKEz2qyalB1aAdJOx_MBoNGSdmANRqaTs1XxOFhE9o1_c-obVjLp7cIvrECj4ZPhrbI33Gry8UVxLR1NWJarEWncFSEQj8NJx_IN1vssvbpB5_bD0NqJ0Ji2jpZvgoLHoWb-V_AaFjJnn6IqbHckzlxiRLUNVlVDaDtq_DxaYeq5tgxur5Y',
    price: 39.90,
    category: 'ficcao',
    rating: 4.9,
    reviewsCount: 1540,
    isFeatured: false,
    isbn: '978-85-45-70912-3',
    pagesCount: 186,
    publisher: 'Lux Veritas',
    createdAt: new Date().toISOString(),
    chapters: [
      {
        id: 'cap1',
        title: 'Capítulo II: O Primeiro Encontro',
        content: `Enquanto entravam, viram Dorian Gray. Estava sentado ao piano, de costas para eles, voltando as folhas de um volume das "Cenas de Floresta" de Schumann. — Terá de me emprestar estas, Basil — exclamou. — Quero aprendê-las. São perfeitamente encantadoras.\n\n— Isso depende inteiramente de como posar hoje, Dorian.\n\n— Oh, estou farto de posar e não quero um retrato de tamanho natural de mim mesmo — respondeu o rapaz, voltando-se no banco do piano com um petulante movimento de cabeça. Quando viu Lord Henry, um ligeiro rubor de prazer lhe subiu às faces, e ele levantou-se. — Peço-lhe perdão, Basil, não sabia que tinha alguém consigo.\n\n— É Lord Henry Wotton, Dorian, um velho amigo meu de Oxford. Acabo de lhe dizer que você é um modelo magnífico, e agora você estragou tudo.\n\nDorian Gray olhou para o fidalgo, que o examinava com os seus olhos sonolentos e pesados. Lord Henry possuía uma voz musical, muito baixa e grave, e o rapaz sentiu logo que ele era o tipo de homem que ele gostaria de conhecer. Havia algo nele de fascinante e de perigoso, uma elegância que transcendia a mera aparência.\n\n— Não creio que eu tenha estragado nada — disse Dorian, sorrindo. — Lord Henry parece-me alguém que compreende a importância de não ser útil.`
      },
      {
        id: 'cap2',
        title: 'Capítulo IV: O Mistério das Sombras',
        content: `O silêncio na biblioteca era absoluto, interrompido apenas pelo estalar ocasional da lenha na lareira. As estantes de carvalho escuro, que se estendiam até o teto abobadado, pareciam sussurrar segredos de séculos passados. Julian deslizou os dedos pelas lombadas de couro desgastado, sentindo a textura da história em cada relevo dourado.\n\nEle sabia que o volume que procurava não estaria em um lugar comum. Era um livro que não desejava ser encontrado, uma obra cujas palavras tinham o peso do metal fundido. A luz da lua filtrava-se pelas janelas altas, desenhando padrões prateados no chão de mármore.\n\n"A curiosidade é um mestre severo", pensou ele, enquanto seus olhos encontravam uma pequena fresta entre dois tomos de filosofia clássica. Havia algo ali, um brilho baço que não pertencia ao ambiente. Ao puxar o objeto, sentiu um frio súbito percorrer sua espinha. Não era apenas papel e tinta; era uma promessa de caos.`
      }
    ]
  }
];

export const INITIAL_REVIEWS: Review[] = [
  {
    id: 'rev1',
    bookId: 'poder_da_mente',
    userName: 'Carlos Antunes',
    rating: 5,
    text: 'Um livro simplesmente espetacular sobre como reestruturar nossa relação com a agitação mundana. Clássico imediato.',
    createdAt: new Date().toISOString()
  },
  {
    id: 'rev2',
    bookId: 'manifestando_riqueza',
    userName: 'Helena Machado',
    rating: 5,
    text: 'Raramente encontro um livro que me force a parar de ler apenas para processar a beleza de uma frase. Sterling é mestre.',
    createdAt: new Date().toISOString()
  },
  {
    id: 'rev3',
    bookId: 'alquimia_do_tempo',
    userName: 'Ricardo Mendes',
    rating: 5,
    text: 'A edição da Biblioteca Premium é uma obra de arte física e textual. Vale cada centavo pela profundidade existencial.',
    createdAt: new Date().toISOString()
  }
];

const LOCAL_STORAGE_KEYS = {
  USERS: 'premium_library_users',
  BOOKS: 'premium_library_books',
  PURCHASES: 'premium_library_purchases',
  PROGRESS: 'premium_library_progress',
  FAVORITES: 'premium_library_favorites',
  BOOKMARKS: 'premium_library_bookmarks',
  REVIEWS: 'premium_library_reviews',
  CURRENT_USER: 'premium_library_current_user'
};

// Seed Local Storage
if (!localStorage.getItem(LOCAL_STORAGE_KEYS.BOOKS)) {
  localStorage.setItem(LOCAL_STORAGE_KEYS.BOOKS, JSON.stringify(INITIAL_BOOKS));
}
if (!localStorage.getItem(LOCAL_STORAGE_KEYS.REVIEWS)) {
  localStorage.setItem(LOCAL_STORAGE_KEYS.REVIEWS, JSON.stringify(INITIAL_REVIEWS));
}
if (!localStorage.getItem(LOCAL_STORAGE_KEYS.USERS)) {
  localStorage.setItem(LOCAL_STORAGE_KEYS.USERS, JSON.stringify([
    { uid: 'admin-user', email: 'EilaneGonzaga506@gmail.com', displayName: 'Dra. Eilane Gonzaga', role: 'admin', photoURL: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBVaAptAqrwERGoVaklpT1rJTu_9NQ5RHFk_GEkFjEVwC2jC0RT2EQUFjJn-PgFcp77VfR8pJjA_XN0xPXHuwZCOJ5ohaSKO3zUTQUqNaZGRsD2Ss-QYXdJ1od04-HJBBSmbPdLdhUnS4EiXJrBC9QHF-TA3XIjPSth1ZCrMqKz2sfpUJLv1XqT1qpJe0re5R-UpRaHDVUhuYoLqdj9V7yRooXLO4mifNcSeryGwiQENI9hizVJwJZ8Y_MQW_cfK2kN29mVpc69rhhf' }
  ]));
}

export const dbService = {
  // Books CRUD
  getBooks: async (): Promise<Book[]> => {
    if (isFirebaseConfigured) {
      try {
        const querySnapshot = await getDocs(collection(db, 'books'));
        const list: Book[] = [];
        querySnapshot.forEach((doc) => {
          list.push({ ...doc.data() } as Book);
        });
        if (list.length === 0) {
          // If Firestore is active but empty, let's boot it with seeded data
          for (const book of INITIAL_BOOKS) {
            await setDoc(doc(db, 'books', book.id), book);
          }
          return INITIAL_BOOKS;
        }
        return list;
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, 'books');
      }
    }
    const localBooks = localStorage.getItem(LOCAL_STORAGE_KEYS.BOOKS);
    return localBooks ? JSON.parse(localBooks) : INITIAL_BOOKS;
  },

  getBook: async (id: string): Promise<Book | null> => {
    if (isFirebaseConfigured) {
      try {
        const docRef = doc(db, 'books', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          return docSnap.data() as Book;
        }
        return null;
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `books/${id}`);
      }
    }
    const books = await dbService.getBooks();
    return books.find(b => b.id === id) || null;
  },

  saveBook: async (book: Book): Promise<void> => {
    if (isFirebaseConfigured) {
      try {
        await setDoc(doc(db, 'books', book.id), book);
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `books/${book.id}`);
      }
    }
    const books = await dbService.getBooks();
    const idx = books.findIndex(b => b.id === book.id);
    if (idx >= 0) {
      books[idx] = book;
    } else {
      books.push(book);
    }
    localStorage.setItem(LOCAL_STORAGE_KEYS.BOOKS, JSON.stringify(books));
  },

  deleteBook: async (id: string): Promise<void> => {
    if (isFirebaseConfigured) {
      try {
        await deleteDoc(doc(db, 'books', id));
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `books/${id}`);
      }
    }
    const books = await dbService.getBooks();
    const filtered = books.filter(b => b.id !== id);
    localStorage.setItem(LOCAL_STORAGE_KEYS.BOOKS, JSON.stringify(filtered));
  },

  // Users CRUD
  getUserProfile: async (uid: string): Promise<User | null> => {
    if (isFirebaseConfigured) {
      try {
        const docRef = doc(db, 'users', uid);
        const docSnap = await getDoc(docRef);
        return docSnap.exists() ? (docSnap.data() as User) : null;
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }
    }
    const local = localStorage.getItem(LOCAL_STORAGE_KEYS.USERS);
    const usersList: User[] = local ? JSON.parse(local) : [];
    return usersList.find(u => u.uid === uid) || null;
  },

  saveUserProfile: async (user: User): Promise<void> => {
    if (isFirebaseConfigured) {
      try {
        await setDoc(doc(db, 'users', user.uid), user);
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      }
    }
    const local = localStorage.getItem(LOCAL_STORAGE_KEYS.USERS);
    const usersList: User[] = local ? JSON.parse(local) : [];
    const idx = usersList.findIndex(u => u.uid === user.uid);
    if (idx >= 0) {
      usersList[idx] = user;
    } else {
      usersList.push(user);
    }
    localStorage.setItem(LOCAL_STORAGE_KEYS.USERS, JSON.stringify(usersList));
  },

  // Favorites CRUD (Reading Status Toggle / bookmark)
  getFavorites: async (userId: string): Promise<Favorite[]> => {
    if (isFirebaseConfigured) {
      try {
        const q = query(collection(db, 'favorites'), where('userId', '==', userId));
        const querySnapshot = await getDocs(q);
        const list: Favorite[] = [];
        querySnapshot.forEach((doc) => {
          list.push(doc.data() as Favorite);
        });
        return list;
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'favorites');
      }
    }
    const local = localStorage.getItem(LOCAL_STORAGE_KEYS.FAVORITES);
    const list: Favorite[] = local ? JSON.parse(local) : [];
    return list.filter(f => f.userId === userId);
  },

  toggleFavorite: async (userId: string, bookId: string): Promise<boolean> => {
    const id = `${userId}_${bookId}`;
    if (isFirebaseConfigured) {
      try {
        const ref = doc(db, 'favorites', id);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await deleteDoc(ref);
          return false;
        } else {
          const favorite: Favorite = { id, userId, bookId, createdAt: new Date().toISOString() };
          await setDoc(ref, favorite);
          return true;
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `favorites/${id}`);
      }
    }
    const local = localStorage.getItem(LOCAL_STORAGE_KEYS.FAVORITES);
    const list: Favorite[] = local ? JSON.parse(local) : [];
    const idx = list.findIndex(f => f.id === id);
    let isFav = false;
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      list.push({ id, userId, bookId, createdAt: new Date().toISOString() });
      isFav = true;
    }
    localStorage.setItem(LOCAL_STORAGE_KEYS.FAVORITES, JSON.stringify(list));
    return isFav;
  },

  // Reading Progress CRUD
  getProgress: async (userId: string, bookId: string): Promise<ReadingProgress | null> => {
    const id = `${userId}_${bookId}`;
    if (isFirebaseConfigured) {
      try {
        const snap = await getDoc(doc(db, 'reading_progress', id));
        return snap.exists() ? (snap.data() as ReadingProgress) : null;
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `reading_progress/${id}`);
      }
    }
    const local = localStorage.getItem(LOCAL_STORAGE_KEYS.PROGRESS);
    const list: ReadingProgress[] = local ? JSON.parse(local) : [];
    return list.find(p => p.id === id) || null;
  },

  saveProgress: async (progress: ReadingProgress): Promise<void> => {
    if (isFirebaseConfigured) {
      try {
        await setDoc(doc(db, 'reading_progress', progress.id), progress);
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `reading_progress/${progress.id}`);
      }
    }
    const local = localStorage.getItem(LOCAL_STORAGE_KEYS.PROGRESS);
    const list: ReadingProgress[] = local ? JSON.parse(local) : [];
    const idx = list.findIndex(p => p.id === progress.id);
    if (idx >= 0) {
      list[idx] = progress;
    } else {
      list.push(progress);
    }
    localStorage.setItem(LOCAL_STORAGE_KEYS.PROGRESS, JSON.stringify(list));
  },

  getAllProgresses: async (userId: string): Promise<ReadingProgress[]> => {
    if (isFirebaseConfigured) {
      try {
        const q = query(collection(db, 'reading_progress'), where('userId', '==', userId));
        const snap = await getDocs(q);
        const list: ReadingProgress[] = [];
        snap.forEach(d => list.push(d.data() as ReadingProgress));
        return list;
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'reading_progress');
      }
    }
    const local = localStorage.getItem(LOCAL_STORAGE_KEYS.PROGRESS);
    const list: ReadingProgress[] = local ? JSON.parse(local) : [];
    return list.filter(p => p.userId === userId);
  },

  // Purchases CRUD
  getPurchases: async (userId: string): Promise<Purchase[]> => {
    if (isFirebaseConfigured) {
      try {
        const q = query(collection(db, 'purchases'), where('userId', '==', userId));
        const snap = await getDocs(q);
        const list: Purchase[] = [];
        snap.forEach(d => list.push(d.data() as Purchase));
         return list;
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'purchases');
      }
    }
    const local = localStorage.getItem(LOCAL_STORAGE_KEYS.PURCHASES);
    const list: Purchase[] = local ? JSON.parse(local) : [];
    return list.filter(p => p.userId === userId);
  },

  // Track all purchases for an admin
  getAllPurchases: async (): Promise<Purchase[]> => {
    if (isFirebaseConfigured) {
      try {
        const snap = await getDocs(collection(db, 'purchases'));
        const list: Purchase[] = [];
        snap.forEach(d => list.push(d.data() as Purchase));
         return list;
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, 'purchases');
      }
    }
    const local = localStorage.getItem(LOCAL_STORAGE_KEYS.PURCHASES);
    return local ? JSON.parse(local) : [];
  },

  savePurchase: async (purchase: Purchase): Promise<void> => {
    if (isFirebaseConfigured) {
      try {
        await setDoc(doc(db, 'purchases', purchase.id), purchase);
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `purchases/${purchase.id}`);
      }
    }
    const local = localStorage.getItem(LOCAL_STORAGE_KEYS.PURCHASES);
    const list: Purchase[] = local ? JSON.parse(local) : [];
    list.push(purchase);
    localStorage.setItem(LOCAL_STORAGE_KEYS.PURCHASES, JSON.stringify(list));
  },

  // Bookmarks CRUD
  getBookmarks: async (userId: string, bookId: string): Promise<Bookmark[]> => {
    if (isFirebaseConfigured) {
      try {
        const q = query(
          collection(db, 'bookmarks'),
          where('userId', '==', userId),
          where('bookId', '==', bookId)
        );
        const snap = await getDocs(q);
        const list: Bookmark[] = [];
        snap.forEach(d => list.push(d.data() as Bookmark));
        return list;
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'bookmarks');
      }
    }
    const local = localStorage.getItem(LOCAL_STORAGE_KEYS.BOOKMARKS);
    const list: Bookmark[] = local ? JSON.parse(local) : [];
    return list.filter(b => b.userId === userId && b.bookId === bookId);
  },

  saveBookmark: async (bookmark: Bookmark): Promise<void> => {
    if (isFirebaseConfigured) {
      try {
        await setDoc(doc(db, 'bookmarks', bookmark.id), bookmark);
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `bookmarks/${bookmark.id}`);
      }
    }
    const local = localStorage.getItem(LOCAL_STORAGE_KEYS.BOOKMARKS);
    const list: Bookmark[] = local ? JSON.parse(local) : [];
    list.push(bookmark);
    localStorage.setItem(LOCAL_STORAGE_KEYS.BOOKMARKS, JSON.stringify(list));
  },

  deleteBookmark: async (bookmarkId: string): Promise<void> => {
    if (isFirebaseConfigured) {
      try {
        await deleteDoc(doc(db, 'bookmarks', bookmarkId));
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `bookmarks/${bookmarkId}`);
      }
    }
    const local = localStorage.getItem(LOCAL_STORAGE_KEYS.BOOKMARKS);
    const list: Bookmark[] = local ? JSON.parse(local) : [];
    const filtered = list.filter(b => b.id !== bookmarkId);
    localStorage.setItem(LOCAL_STORAGE_KEYS.BOOKMARKS, JSON.stringify(filtered));
  },

  // Review CRUD
  getReviews: async (bookId: string): Promise<Review[]> => {
    if (isFirebaseConfigured) {
      try {
        const q = query(collection(db, 'reviews'), where('bookId', '==', bookId));
        const snap = await getDocs(q);
        const list: Review[] = [];
        snap.forEach(d => list.push(d.data() as Review));
        return list;
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'reviews');
      }
    }
    const local = localStorage.getItem(LOCAL_STORAGE_KEYS.REVIEWS);
    const list: Review[] = local ? JSON.parse(local) : INITIAL_REVIEWS;
    return list.filter(r => r.bookId === bookId);
  },

  saveReview: async (review: Review): Promise<void> => {
    if (isFirebaseConfigured) {
      try {
        await setDoc(doc(db, 'reviews', review.id), review);
        return;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `reviews/${review.id}`);
      }
    }
    const local = localStorage.getItem(LOCAL_STORAGE_KEYS.REVIEWS);
    const list: Review[] = local ? JSON.parse(local) : INITIAL_REVIEWS;
    list.push(review);
    localStorage.setItem(LOCAL_STORAGE_KEYS.REVIEWS, JSON.stringify(list));
  }
};
