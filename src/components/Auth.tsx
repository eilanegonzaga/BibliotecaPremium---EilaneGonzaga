import React, { useState } from 'react';
import { Mail, Lock, User as UserIcon, ArrowRight, Sparkles, Check, AlertCircle, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, isFirebaseConfigured } from '../firebase/config';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { dbService } from '../firebase/dbService';
import { User } from '../types';

interface AuthProps {
  onSuccess: (user: User) => void;
}

export default function Auth({ onSuccess }: AuthProps) {
  const [view, setView] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setFeedback(null);

    if (isFirebaseConfigured) {
      try {
        const credentials = await signInWithEmailAndPassword(auth, email, password);
        const savedProfile = await dbService.getUserProfile(credentials.user.uid);
        if (savedProfile) {
          onSuccess(savedProfile);
        } else {
          // If no profile, create standard user profile
          const newProfile: User = {
            uid: credentials.user.uid,
            email: credentials.user.email || email,
            displayName: credentials.user.displayName || 'Membro Clássico',
            photoURL: credentials.user.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop',
            role: email.toLowerCase() === 'eilanegonzaga506@gmail.com' ? 'admin' : 'user',
            createdAt: new Date().toISOString()
          };
          await dbService.saveUserProfile(newProfile);
          onSuccess(newProfile);
        }
      } catch (err: any) {
        setFeedback({ type: 'error', message: 'Credenciais inválidas. Por favor revise seu e-mail e senha.' });
      } finally {
        setIsLoading(false);
      }
    } else {
      // Mock LocalStorage login
      setTimeout(() => {
        setIsLoading(false);
        const lowerEmail = email.toLowerCase();
        const mockProfile: User = {
          uid: lowerEmail === 'eilanegonzaga506@gmail.com' ? 'admin-user' : 'mock-user-' + Math.floor(Math.random() * 1000),
          email: email,
          displayName: lowerEmail === 'eilanegonzaga506@gmail.com' ? 'Dra. Eilane Gonzaga' : name || 'Membro Clássico',
          photoURL: lowerEmail === 'eilanegonzaga506@gmail.com'
            ? 'https://lh3.googleusercontent.com/aida-public/AB6AXuBVaAptAqrwERGoVaklpT1rJTu_9NQ5RHFk_GEkFjEVwC2jC0RT2EQUFjJn-PgFcp77VfR8pJjA_XN0xPXHuwZCOJ5ohaSKO3zUTQUqNaZGRsD2Ss-QYXdJ1od04-HJBBSmbPdLdhUnS4EiXJrBC9QHF-TA3XIjPSth1ZCrMqKz2sfpUJLv1XqT1qpJe0re5R-UpRaHDVUhuYoLqdj9V7yRooXLO4mifNcSeryGwiQENI9hizVJwJZ8Y_MQW_cfK2kN29mVpc69rhhf'
            : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop',
          role: lowerEmail === 'eilanegonzaga506@gmail.com' ? 'admin' : 'user',
          createdAt: new Date().toISOString()
        };
        // Save current user to localStorage mock state
        localStorage.setItem('premium_library_current_user', JSON.stringify(mockProfile));
        onSuccess(mockProfile);
      }, 1500);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setFeedback(null);

    if (isFirebaseConfigured) {
      try {
        const credentials = await createUserWithEmailAndPassword(auth, email, password);
        const newProfile: User = {
          uid: credentials.user.uid,
          email: email,
          displayName: name || 'Membro Clássico',
          photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop',
          role: email.toLowerCase() === 'eilanegonzaga506@gmail.com' ? 'admin' : 'user',
          createdAt: new Date().toISOString()
        };
        await dbService.saveUserProfile(newProfile);
        onSuccess(newProfile);
      } catch (err: any) {
        setFeedback({ type: 'error', message: err.message || 'Erro ao registrar usuário. Tente novamente.' });
      } finally {
        setIsLoading(false);
      }
    } else {
      // Mock LocalStorage register
      setTimeout(() => {
        setIsLoading(false);
        const lowerEmail = email.toLowerCase();
        const mockProfile: User = {
          uid: lowerEmail === 'eilanegonzaga506@gmail.com' ? 'admin-user' : 'mock-user-' + Math.floor(Math.random() * 1000),
          email: email,
          displayName: name || 'Membro Clássico',
          photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop',
          role: lowerEmail === 'eilanegonzaga506@gmail.com' ? 'admin' : 'user',
          createdAt: new Date().toISOString()
        };
        localStorage.setItem('premium_library_current_user', JSON.stringify(mockProfile));
        onSuccess(mockProfile);
      }, 1500);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setFeedback(null);

    if (isFirebaseConfigured) {
      try {
        await sendPasswordResetEmail(auth, email);
        setFeedback({ type: 'success', message: 'E-mail de redefinição de senha enviado com sucesso!' });
      } catch (err: any) {
        setFeedback({ type: 'error', message: 'Ocorreu um erro ao enviar e-mail. Revise o endereço fornecido.' });
      } finally {
        setIsLoading(false);
      }
    } else {
      setTimeout(() => {
        setIsLoading(false);
        setFeedback({ type: 'success', message: 'Instruções de redefinição de senha virtuais enviadas para o seu e-mail!' });
      }, 1200);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setFeedback(null);

    if (isFirebaseConfigured) {
      try {
        const provider = new GoogleAuthProvider();
        const credentials = await signInWithPopup(auth, provider);
        const savedProfile = await dbService.getUserProfile(credentials.user.uid);
        
        if (savedProfile) {
          onSuccess(savedProfile);
        } else {
          const lowerEmail = (credentials.user.email || '').toLowerCase();
          const newProfile: User = {
            uid: credentials.user.uid,
            email: credentials.user.email || '',
            displayName: credentials.user.displayName || 'Membro Clássico',
            photoURL: credentials.user.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop',
            role: lowerEmail === 'eilanegonzaga506@gmail.com' ? 'admin' : 'user',
            createdAt: new Date().toISOString()
          };
          await dbService.saveUserProfile(newProfile);
          onSuccess(newProfile);
        }
      } catch (err: any) {
        setFeedback({ type: 'error', message: 'Erro ao autenticar com o Google.' });
      } finally {
        setIsLoading(false);
      }
    } else {
      // Mock Google Login as admin
      setTimeout(() => {
        setIsLoading(false);
        const mockProfile: User = {
          uid: 'admin-user',
          email: 'EilaneGonzaga506@gmail.com',
          displayName: 'Dra. Eilane Gonzaga',
          photoURL: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBVaAptAqrwERGoVaklpT1rJTu_9NQ5RHFk_GEkFjEVwC2jC0RT2EQUFjJn-PgFcp77VfR8pJjA_XN0xPXHuwZCOJ5ohaSKO3zUTQUqNaZGRsD2Ss-QYXdJ1od04-HJBBSmbPdLdhUnS4EiXJrBC9QHF-TA3XIjPSth1ZCrMqKz2sfpUJLv1XqT1qpJe0re5R-UpRaHDVUhuYoLqdj9V7yRooXLO4mifNcSeryGwiQENI9hizVJwJZ8Y_MQW_cfK2kN29mVpc69rhhf',
          role: 'admin',
          createdAt: new Date().toISOString()
        };
        localStorage.setItem('premium_library_current_user', JSON.stringify(mockProfile));
        onSuccess(mockProfile);
      }, 1000);
    }
  };

  const quickLoginAsAdmin = () => {
    setEmail('EilaneGonzaga506@gmail.com');
    setPassword('senha123');
    setName('Dra. Eilane Gonzaga');
  };

  return (
    <div className="relative min-h-[100dvh] flex flex-col items-center justify-center px-6 py-12 z-10 selection:bg-amber-400/20">
      {/* Cinematic Background Image & Vignette Filter Overlay */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <img
          src="https://lh3.googleusercontent.com/aida-public/AB6AXuDWjGTu1gR3vu3-vikUrvSFVCPfgfTCplbixOhKQkMtnEjSYfavjrwAgfXWxXNw7dD66bRMbTXaL4IApoE2yT5vxq7aR1Vay1Tv-VJrHhilO9nSIHA4e1De_z_j0hVfGMWTT1pwemqn0I-w4MJDFUFvzNGzSeJPs7GWfwB9LShZiHdSVdgWKhymf3I2Z06reVcWeZTnSRv9ogEx1e9XULr-CW8UTw2hZjvu3PmaBbL5TROV7puz-yzUBvZHUCwVHxN_Z4BUYM_bZk3D"
          alt="Luxury Library Background"
          className="w-full h-full object-cover scale-105 blur-[3px] opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-black/30" />
      </div>

      {/* Main Core Identity */}
      <header className="relative z-10 text-center mb-8 animate-fade-in">
        <div className="inline-flex items-center justify-center w-16 h-16 mb-4 rounded-full bg-zinc-950/85 border border-amber-500/20 backdrop-blur shadow-xl">
          <span className="material-symbols-outlined text-amber-500 text-3xl" style={{ fontVariationSettings: "'FILL' 0" }}>auto_stories</span>
        </div>
        <h1 className="font-title-md text-3xl md:text-4xl italic text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-amber-600 drop-shadow-2xl">
          Biblioteca Premium
        </h1>
        <p className="font-ui-main text-[11px] tracking-[0.25em] text-zinc-500 uppercase font-semibold mt-1">
          O Santuário da Leitura Exclusiva
        </p>
      </header>

      {/* Login Card Surface */}
      <div className="relative z-10 w-full max-w-[420px] p-8 bg-zinc-950/80 backdrop-blur-xl border border-amber-500/10 rounded-xl shadow-2xl relative overflow-hidden group">
        
        {/* Sleek Golden Ambient Line decoration */}
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-amber-500/50 to-transparent" />

        <AnimatePresence mode="wait">
          {view === 'login' && (
            <motion.div
              key="login"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.2 }}
            >
              <form onSubmit={handleLogin} className="space-y-6">
                <div className="space-y-4">
                  
                  {/* Email Input */}
                  <div className="space-y-1">
                    <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest pl-1">E-mail</label>
                    <div className="flex items-center bg-zinc-900/50 border border-zinc-800/80 focus-within:border-amber-400/50 rounded-lg px-3.5 py-2.5 transition-all">
                      <Mail className="w-4 h-4 text-zinc-600 mr-2.5" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="bg-transparent border-none p-0 focus:ring-0 w-full text-slate-100 placeholder:text-zinc-700 text-sm"
                        placeholder="seu@endereco.com"
                        required
                      />
                    </div>
                  </div>

                  {/* Password Input */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center px-1">
                      <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest">Senha</label>
                      <button
                        type="button"
                        onClick={() => setView('forgot')}
                        className="text-[10px] text-amber-500/70 hover:text-amber-400 font-semibold uppercase tracking-widest hover:underline transition-colors"
                      >
                        Esqueci a senha
                      </button>
                    </div>
                    <div className="flex items-center bg-zinc-900/50 border border-zinc-800/80 focus-within:border-amber-400/50 rounded-lg px-3.5 py-2.5 transition-all">
                      <Lock className="w-4 h-4 text-zinc-600 mr-2.5" />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="bg-transparent border-none p-0 focus:ring-0 w-full text-slate-100 placeholder:text-zinc-700 text-sm"
                        placeholder="••••••••"
                        required
                      />
                    </div>
                  </div>
                </div>

                {feedback && (
                  <div className="flex items-center gap-2 p-3 bg-red-950/20 border border-red-500/30 rounded-lg text-red-500 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{feedback.message}</span>
                  </div>
                )}

                {/* Submit Action */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2 py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:brightness-110 active:scale-[0.98] disabled:opacity-50 text-zinc-950 font-semibold text-sm rounded-lg shadow-lg shadow-amber-500/10 transition-all cursor-pointer"
                >
                  {isLoading ? 'Acessando biblioteca...' : 'Entrar na Biblioteca'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Developer Helper Quick Login */}
              <div className="mt-4 p-3 bg-zinc-900/30 border border-zinc-800/50 rounded-lg text-center flex flex-col items-center justify-center text-[11px] text-zinc-500">
                <span className="flex items-center gap-1 font-semibold text-amber-500/40 cursor-default">
                  <Sparkles className="w-3 h-3" /> ATALHO DE DESENVOLVEDOR <Sparkles className="w-3 h-3" />
                </span>
                <p className="mt-1">Clique para preencher a conta da administradora do sistema.</p>
                <button
                  onClick={quickLoginAsAdmin}
                  className="mt-2 text-amber-500 hover:text-amber-400 font-bold hover:underline py-1 px-3 border border-amber-600/25 bg-amber-500/5 hover:bg-amber-500/10 rounded transition-all"
                >
                  Entrar como Dra. Eilane (Admin)
                </button>
              </div>

              {/* Divider */}
              <div className="relative my-6 flex items-center">
                <div className="flex-grow border-t border-zinc-800/80"></div>
                <span className="flex-shrink mx-3 text-[10px] text-zinc-600 uppercase tracking-widest font-bold">OU</span>
                <div className="flex-grow border-t border-zinc-800/80"></div>
              </div>

              {/* Google Connection Buttons */}
              <button
                type="button"
                onClick={handleGoogleLogin}
                className="w-full flex items-center justify-center gap-2.5 py-3 border border-zinc-800 hover:border-amber-500/20 hover:bg-zinc-900/30 text-slate-100 font-semibold text-sm rounded-lg transition-all cursor-pointer"
              >
                <svg className="w-4 h-4 mr-1" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"></path>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></path>
                </svg>
                Google
              </button>

              <p className="mt-6 text-center text-xs text-zinc-500">
                Novo assinante?{' '}
                <button
                  type="button"
                  onClick={() => setView('register')}
                  className="text-amber-500 font-bold hover:underline"
                >
                  Criar uma conta
                </button>
              </p>
            </motion.div>
          )}

          {view === 'register' && (
            <motion.div
              key="register"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
            >
              <form onSubmit={handleRegister} className="space-y-6">
                <div className="space-y-4">
                  {/* Name Input */}
                  <div className="space-y-1">
                    <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest pl-1">Nome Completo</label>
                    <div className="flex items-center bg-zinc-900/50 border border-zinc-800/80 focus-within:border-amber-400/50 rounded-lg px-3.5 py-2.5 transition-all">
                      <UserIcon className="w-4 h-4 text-zinc-600 mr-2.5" />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="bg-transparent border-none p-0 focus:ring-0 w-full text-slate-100 placeholder:text-zinc-700 text-sm"
                        placeholder="Seu Nome completo"
                        required
                      />
                    </div>
                  </div>

                  {/* Email Input */}
                  <div className="space-y-1">
                    <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest pl-1">E-mail</label>
                    <div className="flex items-center bg-zinc-900/50 border border-zinc-800/80 focus-within:border-amber-400/50 rounded-lg px-3.5 py-2.5 transition-all">
                      <Mail className="w-4 h-4 text-zinc-600 mr-2.5" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="bg-transparent border-none p-0 focus:ring-0 w-full text-slate-100 placeholder:text-zinc-700 text-sm"
                        placeholder="seu@endereco.com"
                        required
                      />
                    </div>
                  </div>

                  {/* Password Input */}
                  <div className="space-y-1">
                    <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest pl-1">Senha</label>
                    <div className="flex items-center bg-zinc-900/50 border border-zinc-800/80 focus-within:border-amber-400/50 rounded-lg px-3.5 py-2.5 transition-all">
                      <Lock className="w-4 h-4 text-zinc-600 mr-2.5" />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="bg-transparent border-none p-0 focus:ring-0 w-full text-slate-100 placeholder:text-zinc-700 text-sm"
                        placeholder="Mínimo 6 caracteres"
                        required
                      />
                    </div>
                  </div>
                </div>

                {feedback && (
                  <div className="flex items-center gap-2 p-3 bg-red-950/20 border border-red-500/30 rounded-lg text-red-500 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{feedback.message}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2 py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:brightness-110 active:scale-[0.98] text-zinc-950 font-semibold text-sm rounded-lg transition-all cursor-pointer"
                >
                  {isLoading ? 'Registrando...' : 'Criar Conta Exclusiva'}
                  <Check className="w-4 h-4" />
                </button>
              </form>

              <p className="mt-6 text-center text-xs text-zinc-500">
                Já possui conta?{' '}
                <button
                  type="button"
                  onClick={() => setView('login')}
                  className="text-amber-500 font-bold hover:underline"
                >
                  Entrar
                </button>
              </p>
            </motion.div>
          )}

          {view === 'forgot' && (
            <motion.div
              key="forgot"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="mb-4 text-center">
                <HelpCircle className="w-8 h-8 text-amber-500/80 mx-auto mb-2" />
                <h4 className="font-semibold text-slate-200">Recuperar Senha</h4>
                <p className="text-xs text-zinc-500 mt-1">Insira seu e-mail cadastrado que enviaremos as orientações.</p>
              </div>

              <form onSubmit={handleForgotPassword} className="space-y-6">
                {/* Email Input */}
                <div className="space-y-1">
                  <label className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest pl-1">E-mail</label>
                  <div className="flex items-center bg-zinc-900/50 border border-zinc-800/80 focus-within:border-amber-400/50 rounded-lg px-3.5 py-2.5 transition-all">
                    <Mail className="w-4 h-4 text-zinc-600 mr-2.5" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="bg-transparent border-none p-0 focus:ring-0 w-full text-slate-100 placeholder:text-zinc-700 text-sm"
                      placeholder="seu@endereco.com"
                      required
                    />
                  </div>
                </div>

                {feedback && (
                  <div className={`flex items-center gap-2 p-3 rounded-lg text-xs ${
                    feedback.type === 'success' ? 'bg-green-950/20 border border-green-500/30 text-green-500' : 'bg-red-950/20 border border-red-500/30 text-red-500'
                  }`}>
                    {feedback.type === 'success' ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                    <span>{feedback.message}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 text-zinc-950 font-semibold text-sm rounded-lg transition-all cursor-pointer"
                >
                  {isLoading ? 'Aguarde...' : 'Enviar E-mail de Recuperação'}
                </button>
              </form>

              <button
                type="button"
                onClick={() => setView('login')}
                className="mt-6 w-full text-center text-xs text-zinc-500 hover:text-amber-400 font-bold transition-colors"
              >
                Voltar para o Login
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer Notes */}
      <footer className="relative z-10 mt-8 text-center text-zinc-600 text-[10px] tracking-widest uppercase font-bold space-y-4">
        <p className="font-reading-body text-zinc-500 italic lowercase tracking-normal max-w-xs leading-relaxed">
          "Um livro deve ser o machado para o mar congelado dentro de nós."
        </p>
        <div className="flex justify-center gap-6">
          <a href="#" className="hover:text-amber-500 transition-colors">Privacidade</a>
          <a href="#" className="hover:text-amber-500 transition-colors">Termos de uso</a>
          <a href="#" className="hover:text-amber-500 transition-colors">Suporte</a>
        </div>
      </footer>
    </div>
  );
}
