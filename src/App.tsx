import React, { useState, useMemo } from 'react';
import { 
  TrendingDown, 
  Wallet, 
  Utensils, 
  Bus, 
  Zap, 
  ShoppingBag, 
  Film,
  Calendar,
  ArrowRight,
  ChevronDown,
  Lightbulb,
  Plus,
  ArrowLeft,
  ChevronRight,
  Edit2,
  CheckCircle2,
  Clock,
  Briefcase,
  Store,
  TrendingUp,
  Gift,
  Sparkles,
  RotateCcw,
  MoreHorizontal,
  DollarSign,
  ArrowUpRight,
  Banknote,
  Smartphone,
  CreditCard,
  MessageSquareText
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  ReferenceDot
} from 'recharts';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import AssistantDrawer from './components/AssistantDrawer';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Types
type Category = 'Alimentación' | 'Transporte' | 'Servicios' | 'Entretenimiento' | 'Ropa' | 'Salario' | 'Trabajo independiente' | 'Negocio' | 'Inversiones' | 'Regalo' | 'Bonificación' | 'Reembolso' | 'Otro';

interface Movement {
  id: number;
  category: Category;
  amount: number;
  date: string;
  fullDate: string;
  note?: string;
  type: 'expense' | 'income';
}

const CATEGORY_MAP: Record<string, { icon: any, color: string }> = {
  'Alimentación': { icon: Utensils, color: 'bg-orange-950/50 text-orange-500 border border-orange-500/20' },
  'Transporte': { icon: Bus, color: 'bg-blue-950/50 text-blue-500 border border-blue-500/20' },
  'Servicios': { icon: Zap, color: 'bg-yellow-950/50 text-yellow-500 border border-yellow-500/20' },
  'Entretenimiento': { icon: Film, color: 'bg-purple-950/50 text-purple-500 border border-purple-500/20' },
  'Ropa': { icon: ShoppingBag, color: 'bg-pink-950/50 text-pink-500 border border-pink-500/20' },
  'Salario': { icon: Wallet, color: 'bg-emerald-950/50 text-emerald-500 border border-emerald-500/20' },
  'Trabajo independiente': { icon: Briefcase, color: 'bg-emerald-950/50 text-emerald-500 border border-emerald-500/20' },
  'Negocio': { icon: Store, color: 'bg-emerald-950/50 text-emerald-500 border border-emerald-500/20' },
  'Inversiones': { icon: TrendingUp, color: 'bg-emerald-950/50 text-emerald-500 border border-emerald-500/20' },
  'Regalo': { icon: Gift, color: 'bg-emerald-950/50 text-emerald-500 border border-emerald-500/20' },
  'Bonificación': { icon: Sparkles, color: 'bg-emerald-950/50 text-emerald-500 border border-emerald-500/20' },
  'Reembolso': { icon: RotateCcw, color: 'bg-emerald-950/50 text-emerald-500 border border-emerald-500/20' },
  'Otro': { icon: MoreHorizontal, color: 'bg-slate-900 text-slate-400 border border-slate-800' },
};

// Format currency to COP
const formatCOP = (value: number) => {
  return '$ ' + new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: 0,
  }).format(value) + ' COP';
};

// Mock Initial Data - Starting empty for empty state requirements
const INITIAL_MOVEMENTS: Movement[] = [];

const INITIAL_CHART_DATA = [
  { day: '01', current: 70000, past: 120000 },
  { day: '02', current: 140000, past: 90000 },
  { day: '03', current: 80000, past: 75000 },
  { day: '04', current: 45000, past: 130000 },
  { day: '05', current: 95000, past: 105000 },
  { day: '06', current: 120000, past: 90000 },
  { day: '07', current: 65000, past: 75000 },
  { day: '08', current: 85000, past: 70000 },
  { day: '09', current: 170000, past: 68000 },
  { day: '10', current: 105000, past: 100000 },
  { day: '11', current: 90000, past: 125000 },
  { day: '12', current: 110000, past: 105000 },
  { day: '13', current: 180000, past: 130000 },
  { day: '14', current: 130000, past: 110000 },
  { day: '15', current: 95000, past: 80000 },
];

export default function App() {
  const [view, setView] = useState<'dashboard' | 'movements' | 'detail' | 'register_expense' | 'register_income'>('dashboard');
  const [movements, setMovements] = useState<Movement[]>(INITIAL_MOVEMENTS);
  const [selectedMovement, setSelectedMovement] = useState<Movement | null>(null);
  const [budget, setBudget] = useState(3500000);
  const [userName, setUserName] = useState('Camilo');
  const [showToast, setShowToast] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  
  // Registration state
  const [newAmount, setNewAmount] = useState('');
  const [newCategory, setNewCategory] = useState<Category>('Alimentación');

  // Income registration state
  const [incomeAmount, setIncomeAmount] = useState('');
  const [incomeCategory, setIncomeCategory] = useState<Category>('Salario');
  const [incomeDescription, setIncomeDescription] = useState('');
  const [incomeDate, setIncomeDate] = useState(new Date().toISOString().split('T')[0]);
  const [incomePaymentMethod, setIncomePaymentMethod] = useState('Cuenta bancaria');
  const [incomeObservations, setIncomeObservations] = useState('');

  const spent = useMemo(() => movements.filter(m => m.type === 'expense').reduce((acc, curr) => acc + curr.amount, 0), [movements]);
  const available = budget - spent;
  const percentSpent = budget > 0 ? (spent / budget) * 100 : 0;
  const isPositiveBalance = available >= 0;

  const handleSaveExpense = () => {
    if (!newAmount || isNaN(Number(newAmount)) || Number(newAmount) <= 0) return;
    
    const amount = Number(newAmount);
    const newEntry: Movement = {
      id: Date.now(),
      category: newCategory,
      amount,
      date: 'Hoy',
      fullDate: '17 de Agosto, 2024',
      note: 'Gasto registrado recientemente',
      type: 'expense'
    };

    setMovements([newEntry, ...movements]);
    setNewAmount('');
    setView('dashboard');
  };

  const handleRegisterFromAI = (data: {
    amount: number;
    date: string;
    description: string;
    category: string;
  }) => {
    const newEntry: Movement = {
      id: Date.now(),
      category: data.category as Category,
      amount: data.amount,
      date: 'AI',
      fullDate: `${data.date} (IA)`,
      note: data.description,
      type: 'expense'
    };

    setMovements(prev => [newEntry, ...prev]);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2000);
  };

  const handleSaveIncome = () => {
    const amount = Number(incomeAmount);
    if (!incomeAmount || isNaN(amount) || amount <= 0) return;
    
    const newEntry: Movement = {
      id: Date.now(),
      category: incomeCategory,
      amount,
      date: 'Hoy',
      fullDate: `${incomeDate} (Ingreso)`,
      note: incomeDescription || incomeObservations || 'Ingreso registrado',
      type: 'income'
    };

    // Update budget and movements
    setBudget(prev => prev + amount);
    setMovements([newEntry, ...movements]);
    
    // UI Feedback
    setShowToast(true);
    setTimeout(() => {
      setShowToast(false);
      setView('dashboard');
    }, 2000);

    // Reset fields
    setIncomeAmount('');
    setIncomeDescription('');
  };

  const goToDetail = (movement: Movement) => {
    setSelectedMovement(movement);
    setView('detail');
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-white font-sans selection:bg-indigo-500/30">
      {/* Top Bar - Shared */}
      <header className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between border-b border-slate-800/50">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setView('dashboard')}>
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
            <Wallet className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white hidden sm:block">Mi Presupuesto</h1>
        </div>
        
        <div className="flex items-center gap-4">
          <button className="flex items-center gap-2 px-4 py-2 bg-[#151921] border border-slate-800 rounded-xl text-sm font-medium text-slate-300 hover:bg-[#1C212B] transition-colors">
            <Calendar className="w-4 h-4 text-slate-500" />
            <span>Agosto 2024</span>
            <ChevronDown className="w-4 h-4 text-slate-500" />
          </button>
        </div>
      </header>

      {/* View: Dashboard */}
      {view === 'dashboard' && (
        <main className="max-w-7xl mx-auto px-6 py-8">
          {/* Dashboard Header Hierarchy */}
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
            <div>
              <p className="text-xs font-bold text-indigo-500 uppercase tracking-[0.2em] mb-2">RESUMEN GENERAL</p>
              <h2 className="text-3xl font-bold text-white tracking-tight">Panel de Control</h2>
            </div>
            <div className="flex items-center gap-3">
               <div className="bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-full flex items-center gap-2">
                 <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                 <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-wider">Sistema Activo</span>
               </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            <div className="lg:col-span-8 space-y-6">
              {/* Summary Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-[#151921] p-6 rounded-2xl border border-slate-800 flex flex-col justify-between h-32 group">
                  <div className="flex justify-between items-center">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">PRESUPUESTO</p>
                    <Edit2 className="w-3 h-3 text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-bold text-indigo-400">$</span>
                    <input 
                      type="number" 
                      value={budget} 
                      onChange={(e) => setBudget(Number(e.target.value))}
                      className="bg-transparent border-none outline-none text-2xl font-bold text-white tracking-tight w-full p-0 focus:ring-0"
                    />
                  </div>
                </div>
                <div className="bg-[#151921] p-6 rounded-2xl border border-slate-800 flex flex-col justify-between h-32">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">GASTADO</p>
                  <p className="text-2xl font-bold text-[#E94E4E] tracking-tight">{formatCOP(spent)}</p>
                </div>
                <div className={cn(
                  "p-6 rounded-2xl shadow-xl flex flex-col justify-between h-32 border transition-all duration-500",
                  isPositiveBalance 
                    ? "bg-gradient-to-br from-indigo-600 to-indigo-800 shadow-indigo-900/20 border-indigo-500/20" 
                    : "bg-gradient-to-br from-red-600 to-red-800 shadow-red-900/20 border-red-500/20"
                )}>
                  <div className="flex justify-between items-start">
                    <p className="text-[10px] font-bold text-white/70 uppercase tracking-widest">DISPONIBLE</p>
                    <div className={cn(
                      "px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-tighter",
                      isPositiveBalance ? "bg-emerald-400/20 text-emerald-300" : "bg-white/20 text-white"
                    )}>
                      {isPositiveBalance ? "Balance positivo" : "Balance negativo"}
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-white tracking-tight">{formatCOP(available)}</p>
                </div>
              </div>

              {movements.length === 0 ? (
                /* Dashboard Empty State */
                <div className="bg-[#151921] border border-dashed border-slate-800 rounded-3xl p-12 flex flex-col items-center text-center">
                  <div className="w-20 h-20 bg-slate-800/50 rounded-2xl flex items-center justify-center mb-6">
                    <Wallet className="w-10 h-10 text-slate-600" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-2">Aún no hay gastos este mes</h3>
                  <p className="text-slate-500 max-w-sm mb-8 leading-relaxed">
                    Registra el primero y empieza a ver en qué se va la plata
                  </p>
                  <button 
                    onClick={() => setView('register_expense')}
                    className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-bold transition-all active:scale-[0.98] shadow-xl shadow-indigo-900/40"
                  >
                    Registrar tu primer gasto
                  </button>
                </div>
              ) : (
                <>
                  {/* Action Toolbar - Reorganized below cards */}
                  <div className="flex flex-col sm:flex-row items-center gap-4 bg-[#151921]/40 p-2 rounded-2xl border border-slate-800/50">
                    <button 
                      onClick={() => setView('register_income')}
                      className="w-full sm:w-auto flex-1 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold flex items-center justify-center gap-3 shadow-xl shadow-indigo-900/20 transition-all active:scale-[0.98]"
                    >
                      <Plus className="w-5 h-5" />
                      Registrar Ingreso
                    </button>
                    <button 
                      onClick={() => setView('register_expense')}
                      className="w-full sm:w-auto flex-1 py-4 bg-[#151921] border border-slate-800 hover:border-red-500/40 hover:bg-red-500/5 text-white rounded-xl font-bold flex items-center justify-center gap-3 transition-all active:scale-[0.98]"
                    >
                      <TrendingDown className="w-5 h-5 text-red-500" />
                      Registrar Gasto
                    </button>
                  </div>

                  {/* Progress */}
                  <div className="bg-[#151921] p-8 rounded-2xl border border-slate-800">
                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <h3 className="text-sm font-bold text-slate-500 mb-2">Progreso del Mes</h3>
                        <p className={cn(
                          "text-3xl font-bold transition-colors",
                          percentSpent > 100 ? "text-red-500" : "text-white"
                        )}>
                          {percentSpent > 100 ? "¡Límite excedido!" : `Has usado el ${percentSpent.toFixed(1)}%`}
                        </p>
                      </div>
                      <div className="bg-slate-800/50 px-3 py-1.5 rounded-lg border border-slate-700">
                        <span className="text-xs font-bold text-slate-400">Agosto</span>
                      </div>
                    </div>
                    <div className="w-full h-4 bg-slate-800 rounded-full overflow-hidden mb-3">
                      <div 
                        className={cn(
                          "h-full transition-all duration-1000 ease-out rounded-full",
                          percentSpent > 100 ? "bg-red-500" : "bg-gradient-to-r from-indigo-600 to-indigo-400"
                        )}
                        style={{ width: `${Math.min(percentSpent, 100)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <span>0%</span>
                      <span>{formatCOP(budget)}</span>
                    </div>
                  </div>

                  {/* Chart (Minimal for context) */}
                  <div className="bg-[#151921] p-8 rounded-2xl border border-slate-800 hidden md:block">
                    <h3 className="text-sm font-bold text-slate-500 mb-6 uppercase tracking-widest">Tendencia de Gastos</h3>
                    <div className="h-[200px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={INITIAL_CHART_DATA}>
                          <CartesianGrid strokeDasharray="5 5" vertical={false} stroke="#1E232D" />
                          <XAxis dataKey="day" hide />
                          <YAxis hide />
                          <Line type="monotone" dataKey="current" stroke="#818CF8" strokeWidth={2} dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="lg:col-span-4 space-y-6">
              {movements.length > 0 && (
                /* Quick Movements List */
                <div className="bg-[#151921] p-6 rounded-2xl border border-slate-800">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-sm font-bold text-slate-500 uppercase tracking-widest">Últimos Movimientos</h3>
                    <button 
                      onClick={() => setView('movements')}
                      className="text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors"
                    >
                      Ver todos
                    </button>
                  </div>
                  <div className="space-y-4">
                    {movements.slice(0, 4).map((m) => {
                      const cfg = CATEGORY_MAP[m.category];
                      const isIncome = m.type === 'income';
                      return (
                        <div 
                          key={m.id} 
                          onClick={() => goToDetail(m)}
                          className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-800/30 cursor-pointer transition-colors border border-transparent hover:border-slate-800"
                        >
                          <div className="flex items-center gap-3">
                            <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", cfg?.color)}>
                              {isIncome ? <DollarSign className="w-5 h-5" /> : (cfg ? <cfg.icon className="w-5 h-5" /> : <MoreHorizontal className="w-5 h-5" />)}
                            </div>
                            <div>
                              <p className="text-sm font-bold">{m.category}</p>
                              <p className="text-[10px] text-slate-500">{m.date}</p>
                            </div>
                          </div>
                          <p className={cn("text-sm font-bold", isIncome ? "text-emerald-500" : "text-slate-300")}>
                            {isIncome ? '+' : '-'}{formatCOP(m.amount)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      )}

      {/* View: Movements List */}
      {view === 'movements' && (
        <main className="max-w-2xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <button onClick={() => setView('dashboard')} className="p-2 hover:bg-slate-800 rounded-lg transition-colors">
                <ArrowLeft className="w-6 h-6 text-slate-400" />
              </button>
              <h2 className="text-2xl font-bold">Movimientos del Mes</h2>
            </div>
            {movements.length > 0 && (
              <div className="text-right">
                <p className="text-xs font-bold text-slate-500 uppercase">Total Gastos</p>
                <p className="text-lg font-bold text-red-500">-{formatCOP(spent)}</p>
              </div>
            )}
          </div>

          {movements.length === 0 ? (
            /* Movements Empty State */
            <div className="bg-[#151921] border border-dashed border-slate-800 rounded-3xl p-16 flex flex-col items-center text-center mt-12">
              <div className="w-20 h-20 bg-slate-800/50 rounded-2xl flex items-center justify-center mb-6">
                <Clock className="w-10 h-10 text-slate-600" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">Tus gastos van a vivir aquí</h3>
              <p className="text-slate-500 max-w-sm mb-10 leading-relaxed">
                cada vez que pagues algo, lo registras y aparece en esta lista
              </p>
              <button 
                onClick={() => setView('register_expense')}
                className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-bold transition-all active:scale-[0.98] shadow-xl shadow-indigo-900/40"
              >
                Registrar gasto
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {movements.map((m) => {
                const cfg = CATEGORY_MAP[m.category];
                const isIncome = m.type === 'income';
                return (
                  <div 
                    key={m.id} 
                    onClick={() => goToDetail(m)}
                    className="flex items-center justify-between p-4 bg-[#151921] border border-slate-800 rounded-2xl hover:bg-[#1C212B] transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-4">
                      <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center", cfg?.color)}>
                        {isIncome ? <DollarSign className="w-6 h-6" /> : (cfg ? <cfg.icon className="w-6 h-6" /> : <MoreHorizontal className="w-6 h-6" />)}
                      </div>
                      <div>
                        <p className="font-bold">{m.category}</p>
                        <p className="text-xs text-slate-500">{m.fullDate}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <p className={cn("font-bold", isIncome ? "text-emerald-500" : "text-white")}>
                        {isIncome ? '+' : '-'}{formatCOP(m.amount)}
                      </p>
                      <ChevronRight className="w-4 h-4 text-slate-700 group-hover:text-slate-500 transition-colors" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      )}

      {/* View: Detail */}
      {view === 'detail' && (
        <main className="max-w-xl mx-auto px-6 py-12">
          <button 
            onClick={() => setView('movements')}
            className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-8 group"
          >
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            <span>Volver a movimientos</span>
          </button>

          {!selectedMovement ? (
            /* Detail Empty State */
            <div className="bg-[#151921] border border-dashed border-slate-800 rounded-3xl p-20 flex flex-col items-center text-center">
              <p className="text-slate-500 font-medium">
                Selecciona un gasto en Movimientos para ver el detalle
              </p>
            </div>
          ) : (
            <div className="bg-[#151921] border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
              <div className={cn("p-12 flex flex-col items-center justify-center text-center", CATEGORY_MAP[selectedMovement.category]?.color?.split(' ')[0] || "bg-indigo-900/20")}>
                <div className={cn("w-20 h-20 rounded-2xl flex items-center justify-center mb-6", CATEGORY_MAP[selectedMovement.category]?.color)}>
                  {selectedMovement.type === 'income' ? <DollarSign className="w-10 h-10" /> : (CATEGORY_MAP[selectedMovement.category] ? React.createElement(CATEGORY_MAP[selectedMovement.category].icon, { className: "w-10 h-10" }) : <MoreHorizontal className="w-10 h-10" />)}
                </div>
                <h2 className="text-3xl font-bold mb-2">{selectedMovement.category}</h2>
                <p className={cn("text-4xl font-bold tracking-tight", selectedMovement.type === 'income' ? "text-emerald-400" : "text-white")}>
                  {selectedMovement.type === 'income' ? '+' : '-'}{formatCOP(selectedMovement.amount)}
                </p>
              </div>
              
              <div className="p-8 space-y-6">
                <div className="grid grid-cols-2 gap-8">
                  <div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Fecha</p>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-indigo-400" />
                      <p className="font-bold text-sm">{selectedMovement.fullDate}</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Estado</p>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      <p className="font-bold text-sm">Completado</p>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase mb-2">Notas</p>
                  <div className="p-4 bg-slate-800/30 rounded-xl border border-slate-800">
                    <p className="text-sm text-slate-300 leading-relaxed italic">
                      "{selectedMovement.note || 'Sin notas adicionales'}"
                    </p>
                  </div>
                </div>

                <div className="pt-4 flex gap-4">
                  <button className="flex-1 py-4 bg-slate-800 hover:bg-slate-700 text-white rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-colors">
                    <Edit2 className="w-4 h-4" />
                    Editar
                  </button>
                  <button className="flex-1 py-4 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 rounded-2xl font-bold text-sm transition-colors border border-indigo-500/20">
                    Descargar Recibo
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      )}

      {/* View: Register Expense */}
      {view === 'register_expense' && (
        <main className="max-w-xl mx-auto px-6 py-12">
          <div className="flex items-center justify-between mb-12">
            <h2 className="text-3xl font-bold">Nuevo Gasto</h2>
            <button 
              onClick={() => setView('dashboard')}
              className="w-10 h-10 flex items-center justify-center bg-slate-800 hover:bg-slate-700 rounded-full transition-colors"
            >
              <Plus className="w-6 h-6 rotate-45 text-slate-400" />
            </button>
          </div>

          <div className="space-y-10">
            {/* Amount Input */}
            <div>
              <p className="text-[11px] font-bold text-slate-500 uppercase mb-4 text-center">INGRESA EL MONTO</p>
              <div className="relative">
                <span className="absolute left-0 top-1/2 -translate-y-1/2 text-4xl font-bold text-indigo-500">$</span>
                <input 
                  autoFocus
                  type="number"
                  placeholder="0"
                  value={newAmount}
                  onChange={(e) => setNewAmount(e.target.value)}
                  className="w-full bg-transparent border-b-2 border-slate-800 focus:border-indigo-500 py-6 pl-10 text-6xl font-bold text-center transition-colors outline-none placeholder:text-slate-900"
                />
                <span className="absolute right-0 top-1/2 -translate-y-1/2 text-xl font-bold text-slate-700">COP</span>
              </div>
            </div>

            {/* Category Selection */}
            <div>
              <p className="text-[11px] font-bold text-slate-500 uppercase mb-6">SELECCIONA CATEGORÍA</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {(Object.keys(CATEGORY_MAP) as Category[]).map((cat) => {
                  const isActive = newCategory === cat;
                  const cfg = CATEGORY_MAP[cat];
                  return (
                    <button
                      key={cat}
                      onClick={() => setNewCategory(cat)}
                      className={cn(
                        "flex flex-col items-center gap-3 p-5 rounded-2xl border-2 transition-all active:scale-95",
                        isActive 
                          ? "bg-indigo-600 border-indigo-400 shadow-lg shadow-indigo-900/30" 
                          : "bg-[#151921] border-slate-800 hover:border-slate-700"
                      )}
                    >
                      <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center", isActive ? "bg-white/20" : cfg.color)}>
                        <cfg.icon className={cn("w-6 h-6", isActive ? "text-white" : "")} />
                      </div>
                      <span className={cn("text-[11px] font-bold", isActive ? "text-white" : "text-slate-500")}>{cat}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <button 
                onClick={handleSaveExpense}
                disabled={!newAmount}
                className="w-full py-6 bg-indigo-600 disabled:bg-slate-800 disabled:text-slate-600 hover:bg-indigo-500 text-white rounded-2xl font-bold text-xl shadow-2xl shadow-indigo-900/40 transition-all active:scale-[0.98]"
              >
                Guardar Gasto
              </button>
              <p className="text-center text-xs text-slate-600 flex items-center justify-center gap-2">
                <Clock className="w-3.5 h-3.5" />
                Registra en menos de 10 segundos
              </p>
            </div>
          </div>
        </main>
      )}

      {/* Shared Footer Context (Optional hint) */}
      {view === 'dashboard' && (
        <div className="max-w-7xl mx-auto px-6 pb-12 mt-12">
          <div className="p-6 bg-indigo-950/20 rounded-2xl border border-dashed border-indigo-500/30 flex items-center gap-6">
            <div className="w-12 h-12 bg-indigo-600/20 rounded-xl flex items-center justify-center flex-shrink-0">
              <Lightbulb className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <p className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-1">PRO TIP</p>
              <p className="text-sm text-slate-300">
                Puedes registrar un gasto rápidamente presionando el botón "Registrar" después de cada pago para mantener tu presupuesto al día.
              </p>
            </div>
          </div>
        </div>
      )}
      {/* View: Register Income */}
      {view === 'register_income' && (
        <main className="max-w-xl mx-auto px-6 py-12">
          <div className="flex items-center justify-between mb-10">
            <h2 className="text-3xl font-bold">Nuevo Ingreso</h2>
            <button 
              onClick={() => setView('dashboard')}
              className="w-10 h-10 flex items-center justify-center bg-slate-800 hover:bg-slate-700 rounded-full transition-colors"
            >
              <Plus className="w-6 h-6 rotate-45 text-slate-400" />
            </button>
          </div>

          <div className="space-y-8">
            {/* Amount Input */}
            <div className="bg-[#151921] p-6 rounded-2xl border border-slate-800">
              <p className="text-[11px] font-bold text-slate-500 uppercase mb-4">VALOR DEL INGRESO</p>
              <div className="relative">
                <span className="absolute left-0 top-1/2 -translate-y-1/2 text-3xl font-bold text-emerald-500">$</span>
                <input 
                  autoFocus
                  type="number"
                  placeholder="0"
                  value={incomeAmount}
                  onChange={(e) => setIncomeAmount(e.target.value)}
                  className="w-full bg-transparent border-b border-slate-800 focus:border-emerald-500 py-4 pl-8 text-4xl font-bold transition-colors outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Description */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-500 uppercase">DESCRIPCIÓN</label>
                <input 
                  type="text" 
                  placeholder="Ej. Salario"
                  value={incomeDescription}
                  onChange={(e) => setIncomeDescription(e.target.value)}
                  className="w-full bg-[#151921] border border-slate-800 rounded-xl px-4 py-3 text-sm focus:border-indigo-500 outline-none transition-colors"
                />
              </div>
              
              {/* Category */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-500 uppercase">CATEGORÍA</label>
                <select 
                  value={incomeCategory}
                  onChange={(e) => setIncomeCategory(e.target.value as Category)}
                  className="w-full bg-[#151921] border border-slate-800 rounded-xl px-4 py-3 text-sm focus:border-indigo-500 outline-none transition-colors appearance-none"
                >
                  <option value="Salario">Salario</option>
                  <option value="Trabajo independiente">Trabajo independiente</option>
                  <option value="Negocio">Negocio</option>
                  <option value="Inversiones">Inversiones</option>
                  <option value="Regalo">Regalo</option>
                  <option value="Bonificación">Bonificación</option>
                  <option value="Reembolso">Reembolso</option>
                  <option value="Otro">Otro</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Date */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-500 uppercase">FECHA DEL INGRESO</label>
                <input 
                  type="date" 
                  value={incomeDate}
                  onChange={(e) => setIncomeDate(e.target.value)}
                  className="w-full bg-[#151921] border border-slate-800 rounded-xl px-4 py-3 text-sm focus:border-indigo-500 outline-none transition-colors"
                />
              </div>
              
              {/* Payment Method */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-500 uppercase">MEDIO DE PAGO</label>
                <select 
                  value={incomePaymentMethod}
                  onChange={(e) => setIncomePaymentMethod(e.target.value)}
                  className="w-full bg-[#151921] border border-slate-800 rounded-xl px-4 py-3 text-sm focus:border-indigo-500 outline-none transition-colors appearance-none"
                >
                  <option value="Efectivo">Efectivo</option>
                  <option value="Cuenta bancaria">Cuenta bancaria</option>
                  <option value="Nequi">Nequi</option>
                  <option value="Daviplata">Daviplata</option>
                  <option value="Tarjeta">Tarjeta</option>
                  <option value="Otro">Otro</option>
                </select>
              </div>
            </div>

            {/* Observations */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-slate-500 uppercase">OBSERVACIONES (OPCIONAL)</label>
              <textarea 
                rows={3}
                placeholder="Detalles adicionales..."
                value={incomeObservations}
                onChange={(e) => setIncomeObservations(e.target.value)}
                className="w-full bg-[#151921] border border-slate-800 rounded-xl px-4 py-3 text-sm focus:border-indigo-500 outline-none transition-colors resize-none"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <button 
                onClick={handleSaveIncome}
                className="flex-1 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-bold text-lg shadow-xl shadow-indigo-900/40 transition-all active:scale-[0.98]"
              >
                Guardar ingreso
              </button>
              <button 
                onClick={() => setView('dashboard')}
                className="flex-1 py-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-2xl font-bold text-lg transition-all active:scale-[0.98]"
              >
                Cancelar
              </button>
            </div>
          </div>
        </main>
      )}

      {/* Toast Notification */}
      {showToast && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[100] animate-in fade-in slide-in-from-bottom-10 duration-500">
          <div className="bg-emerald-600 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 border border-emerald-500/50">
            <CheckCircle2 className="w-6 h-6" />
            <p className="font-bold">✅ Registro procesado correctamente.</p>
          </div>
        </div>
      )}

      {/* AI Assistant Floating Button */}
      <button 
        onClick={() => setIsAssistantOpen(true)}
        className="fixed bottom-8 right-8 w-16 h-16 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full shadow-2xl shadow-indigo-600/40 flex items-center justify-center transition-all active:scale-90 z-50 group overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/10 to-white/0 opacity-0 group-hover:opacity-100 transition-opacity" />
        <MessageSquareText className="w-8 h-8" />
      </button>

      {/* AI Assistant Drawer */}
      <AssistantDrawer 
        isOpen={isAssistantOpen} 
        onClose={() => setIsAssistantOpen(false)} 
        onRegisterExpense={handleRegisterFromAI}
        userName={userName}
        balance={available}
      />
    </div>
  );
}
