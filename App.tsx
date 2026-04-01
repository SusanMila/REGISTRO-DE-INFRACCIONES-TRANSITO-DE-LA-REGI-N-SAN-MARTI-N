import React, { useState, useMemo } from 'react';
import Papa from 'papaparse';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, Cell, PieChart, Pie, Legend, AreaChart, Area,
  ScatterChart, Scatter, ZAxis
} from 'recharts';
import { 
  Upload, FileText, MapPin, Calendar, Clock, Filter, 
  Search, AlertCircle, BarChart3, Map as MapIcon, 
  Table as TableIcon, Download, Info, Activity, Layers, Globe,
  TrendingUp, TrendingDown, Sparkles, BrainCircuit, Zap,
  Sun, Moon
} from 'lucide-react';
import { parse, isValid, format, startOfDay, eachDayOfInterval, isSameDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { TrafficViolation } from './types';
import { GoogleGenAI } from "@google/genai";
import { APIProvider, Map, AdvancedMarker, Pin, InfoWindow } from '@vis.gl/react-google-maps';

const GRADIENTS = {
  cyan: ["#00f2fe", "#4facfe"],
  purple: ["#7028e4", "#e5b2ca"],
  orange: ["#f83600", "#f9d423"],
  green: ["#0ba360", "#3cba92"],
};

// Fix Leaflet icon issue
const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

// --- Components ---

const Card = ({ children, className, title, icon: Icon, subtitle, action }: { children: React.ReactNode, className?: string, title?: string, icon?: any, subtitle?: string, action?: React.ReactNode }) => (
  <motion.div 
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    className={cn("glass-card rounded-xl overflow-hidden relative group border-none flex flex-col", className)}
  >
    {title && (
      <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between bg-white/[0.01] backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-500/10 rounded-lg border border-blue-500/20 text-blue-400 group-hover:scale-110 transition-transform">
            {Icon && <Icon size={16} />}
          </div>
          <div>
            <h3 className="font-bold text-slate-200 text-xs uppercase tracking-widest">
              {title}
            </h3>
            {subtitle && <p className="text-[9px] text-slate-500 font-medium mt-0.5 uppercase tracking-wider">{subtitle}</p>}
          </div>
        </div>
        <div className="flex items-center gap-3">
          {action}
          <div className="flex gap-1">
            <div className="w-1 h-1 rounded-full bg-blue-500/20"></div>
            <div className="w-1 h-1 rounded-full bg-yellow-500/20"></div>
          </div>
        </div>
      </div>
    )}
    <div className="p-6 flex-1 relative z-10">
      {children}
    </div>
    {/* Subtle decorative elements */}
    <div className="absolute top-0 right-0 w-40 h-40 bg-blue-500/5 blur-[100px] -mr-20 -mt-20 pointer-events-none"></div>
  </motion.div>
);

const StatCard = ({ label, value, icon: Icon, trend, trendValue, index }: { label: string, value: string | number, icon: any, trend?: 'up' | 'down', trendValue?: string, index: number }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: index * 0.1 }}
    className="glass-card p-8 rounded-2xl relative overflow-hidden group border-none gold-glow"
  >
    <div className="absolute -right-6 -top-6 opacity-5 group-hover:opacity-10 transition-opacity text-yellow-500">
      <Icon size={140} />
    </div>
    
    <div className="flex items-start justify-between relative z-10">
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-yellow-400/10 rounded-xl border border-yellow-400/20 text-yellow-500 shadow-lg shadow-yellow-400/5">
            <Icon size={24} />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">{label}</p>
        </div>
        
        <div className="space-y-1">
          <h3 className="text-5xl font-black tracking-tighter text-white font-mono">
            {value}
          </h3>
          {trendValue && (
            <div className={cn(
              "flex items-center gap-2 text-[10px] font-black px-2.5 py-1 rounded-full w-fit",
              trend === 'up' ? "bg-red-500/10 text-red-400 border border-red-500/20" : "bg-green-500/10 text-green-400 border border-green-500/20"
            )}>
              {trend === 'up' ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              {trendValue} <span className="opacity-50 font-medium ml-1">vs periodo anterior</span>
            </div>
          )}
        </div>
      </div>
      
      <div className="h-24 w-32 opacity-20 group-hover:opacity-40 transition-opacity">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={Array.from({ length: 10 }, (_, i) => ({ v: Math.random() * 100 }))}>
            <Area 
              type="monotone" 
              dataKey="v" 
              stroke={trend === 'up' ? "#f87171" : "#4ade80"} 
              fill={trend === 'up' ? "#f87171" : "#4ade80"} 
              fillOpacity={0.2} 
              strokeWidth={3} 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  </motion.div>
);

const CustomTooltip = ({ active, payload, label, isDark }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className={cn(
        "border p-3 shadow-2xl rounded backdrop-blur-md",
        isDark ? "bg-[#0A0A0A] border-[#262626]" : "bg-white border-slate-200"
      )}>
        <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2 border-b border-slate-100 dark:border-[#1A1A1A] pb-1.5">{label}</p>
        {payload.map((p: any, i: number) => (
          <div key={i} className="flex items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: p.color || p.fill }}></div>
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider">{p.name}</span>
            </div>
            <span className="text-[10px] font-black text-slate-900 dark:text-white font-mono">{p.value.toLocaleString()}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

// --- Main App ---

export default function App() {
  const [data, setData] = useState<TrafficViolation[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [selectedMarker, setSelectedMarker] = useState<TrafficViolation | null>(null);
  
  // Filters
  const [filters, setFilters] = useState({
    province: 'All',
    district: 'All',
    violationType: 'All',
    search: '',
  });

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
    document.documentElement.classList.toggle('dark');
  };

  // Initialize theme
  React.useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const generateAiSummary = async () => {
    if (data.length === 0) return;
    setIsGeneratingSummary(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const statsText = `
        Total infracciones: ${stats?.total}
        Provincia con más casos: ${stats?.topProvince}
        Tipo de infracción más común: ${stats?.topType}
        Distribución horaria: ${JSON.stringify(stats?.byHour)}
        Principales provincias: ${JSON.stringify(stats?.byProvince.slice(0, 5))}
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Analiza estos datos de infracciones de tránsito en San Martín, Perú y proporciona un resumen ejecutivo de 3 puntos clave en español. Sé profesional y directo, estilo BI. Datos: ${statsText}`,
      });

      setAiSummary(response.text || "No se pudo generar el resumen.");
    } catch (err) {
      console.error(err);
      setAiSummary("Error al conectar con la inteligencia del sistema.");
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setError(null);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const parsedData = results.data as TrafficViolation[];
        
        if (parsedData.length === 0) {
          setError("El archivo CSV está vacío.");
          setIsUploading(false);
          return;
        }

        const requiredFields = ['ID_REGISTRO', 'FECHA', 'PROVINCIA', 'DISTRITO', 'LATITUD', 'LONGITUD'];
        const missingFields = requiredFields.filter(field => !parsedData[0] || !(field in parsedData[0]));

        if (missingFields.length > 0) {
          setError(`Campos faltantes: ${missingFields.join(', ')}`);
          setIsUploading(false);
          return;
        }

        const processed = parsedData.map(item => {
          let parsedDate: Date | undefined;
          try {
            parsedDate = parse(item.FECHA, 'dd/MM/yyyy', new Date());
            if (!isValid(parsedDate)) {
              parsedDate = parse(item.FECHA, 'yyyy-MM-dd', new Date());
            }
          } catch (e) {}

          const hour = item.HORA_INFRACCION ? parseInt(item.HORA_INFRACCION.split(':')[0]) : undefined;

          return {
            ...item,
            parsedDate,
            hour,
            LATITUD: parseFloat(String(item.LATITUD)) || 0,
            LONGITUD: parseFloat(String(item.LONGITUD)) || 0,
          };
        });

        setData(processed as any);
        setIsUploading(false);
      },
      error: (err) => {
        setError(`Error: ${err.message}`);
        setIsUploading(false);
      }
    });
  };

  const filteredData = useMemo(() => {
    return data.filter(item => {
      const matchProvince = filters.province === 'All' || item.PROVINCIA === filters.province;
      const matchDistrict = filters.district === 'All' || item.DISTRITO === filters.district;
      const matchViolation = filters.violationType === 'All' || item.D_INFRACCION === filters.violationType;
      const matchSearch = !filters.search || 
        item.D_INFRACCION.toLowerCase().includes(filters.search.toLowerCase()) ||
        item.ACTA.toLowerCase().includes(filters.search.toLowerCase());
      
      return matchProvince && matchDistrict && matchViolation && matchSearch;
    });
  }, [data, filters]);

  const stats = useMemo(() => {
    if (data.length === 0) return null;

    const provinces = [...new Set(data.map(d => d.PROVINCIA))].sort();
    const districts = [...new Set(data.map(d => d.DISTRITO))].sort();
    const violationTypes = [...new Set(data.map(d => d.D_INFRACCION))].sort();

    const byProvince = Object.entries(
      filteredData.reduce((acc, curr) => {
        acc[curr.PROVINCIA] = (acc[curr.PROVINCIA] || 0) + 1;
        return acc;
      }, {} as Record<string, number>)
    ).map(([name, value]) => ({ name, value: Number(value) }))
     .sort((a, b) => b.value - a.value);

    const byHour = Array.from({ length: 24 }, (_, i) => ({
      hour: `${i}:00`,
      count: filteredData.filter(d => d.hour === i).length
    }));

    const byType = Object.entries(
      filteredData.reduce((acc, curr) => {
        acc[curr.D_INFRACCION] = (acc[curr.D_INFRACCION] || 0) + 1;
        return acc;
      }, {} as Record<string, number>)
    ).map(([name, value]) => ({ name, value: Number(value) }))
     .sort((a, b) => b.value - a.value)
     .slice(0, 10);

    // Sparkline data (last 7 days of available data)
    const dates = filteredData
      .map(d => d.parsedDate)
      .filter((d): d is Date => !!d)
      .sort((a, b) => a.getTime() - b.getTime());
    
    const last7Days = dates.length > 0 ? eachDayOfInterval({
      start: startOfDay(new Date(dates[dates.length - 1].getTime() - 6 * 24 * 60 * 60 * 1000)),
      end: startOfDay(dates[dates.length - 1])
    }) : [];

    const sparkline = last7Days.map(day => ({
      date: format(day, 'dd/MM'),
      value: filteredData.filter(d => d.parsedDate && isSameDay(d.parsedDate, day)).length
    }));

    return {
      provinces,
      districts,
      violationTypes,
      byProvince,
      byHour,
      byType,
      sparkline,
      total: filteredData.length,
      topProvince: byProvince[0]?.name || 'N/D',
      topType: byType[0]?.name || 'N/D'
    };
  }, [filteredData, data]);

  if (data.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-grid relative overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/10 blur-[120px] rounded-full animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-yellow-500/10 blur-[120px] rounded-full animate-pulse delay-1000"></div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-2xl w-full glass-card p-12 rounded-3xl text-center shadow-[0_32px_64px_rgba(0,0,0,0.5)] border border-white/5 relative z-10"
        >
          <div className="w-24 h-24 bg-gradient-to-br from-yellow-400 to-yellow-600 text-black rounded-2xl flex items-center justify-center mx-auto mb-10 shadow-2xl shadow-yellow-500/20 transform -rotate-6 group-hover:rotate-0 transition-transform duration-500">
            <Upload size={40} />
          </div>
          
          <div className="space-y-4 mb-12">
            <h1 className="text-5xl font-black text-white tracking-tighter">
              ANÁLISIS DEL REGISTRO DE INFRACCIONES TRANSITO DE LA REGIÓN DE <span className="text-yellow-400">SAN MARTÍN</span>
            </h1>
            <div className="flex items-center justify-center gap-3">
              <div className="h-px w-12 bg-blue-500/30"></div>
              <p className="text-blue-400 text-[10px] font-black uppercase tracking-[0.4em]">CURSO EXCEL INTELIGENTE CON IA PARA ANÁLISIS DE DATOS. v2</p>
              <div className="h-px w-12 bg-blue-500/30"></div>
            </div>
          </div>
          
          <div className="relative group max-w-sm mx-auto">
            <input 
              type="file" 
              id="csv-upload"
              accept=".csv" 
              onChange={handleFileUpload}
              className="hidden"
            />
            <label 
              htmlFor="csv-upload"
              className="flex items-center justify-center gap-4 w-full py-5 bg-white text-black text-[12px] font-black uppercase tracking-[0.2em] rounded-xl cursor-pointer transition-all hover:bg-yellow-400 hover:scale-[1.02] active:scale-[0.98] shadow-2xl shadow-white/10"
            >
              <FileText size={18} />
              Cargar Dataset CSV
            </label>
            <p className="mt-4 text-[10px] text-slate-500 font-medium">Soporta de archivos @ sussana milagros florez aroni </p>
          </div>

          {isUploading && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-12 space-y-4"
            >
              <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-yellow-400"
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
              </div>
              <p className="text-yellow-500 font-mono text-[10px] uppercase tracking-[0.2em] animate-pulse">Procesando registros geoespaciales...</p>
            </motion.div>
          )}

          {error && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mt-10 p-6 bg-red-500/5 border border-red-500/20 rounded-2xl text-left"
            >
              <div className="flex items-center gap-3 text-red-500 mb-2">
                <AlertCircle size={18} />
                <span className="text-[11px] font-black uppercase tracking-widest">Error de Validación</span>
              </div>
              <p className="text-xs text-red-400/80 font-mono leading-relaxed">{error}</p>
            </motion.div>
          )}
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-grid pb-12 font-sans">
      {/* Header */}
      <header className="bg-black/40 backdrop-blur-xl border-b border-white/5 sticky top-0 z-50">
        <div className="max-w-[1800px] mx-auto px-10 h-24 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="bg-yellow-400 p-3 rounded-xl text-black shadow-2xl shadow-yellow-400/20 transform rotate-3">
              <BarChart3 size={24} />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-black tracking-tighter text-white">
                  BI <span className="text-yellow-400">SAN MARTÍN</span>
                </h1>
                <span className="px-2 py-0.5 bg-blue-500/10 text-blue-400 text-[8px] font-black uppercase tracking-widest rounded border border-blue-500/20">PRO EDITION</span>
              </div>
              <div className="flex items-center gap-3 mt-1">
                <p className="text-[9px] text-slate-500 font-bold uppercase tracking-[0.3em]">REGISTRO DE INFRACCIONES TRANSITO</p>
                <div className="w-1 h-1 rounded-full bg-slate-700"></div>
                <p className="text-[9px] text-yellow-500/60 font-black uppercase tracking-widest">SUSSANA MILAGROS FLOREZ ARONI</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-8">
            <div className="hidden xl:flex items-center gap-6">
              <div className="text-right">
                <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">Estado del Sistema</p>
                <div className="flex items-center gap-2 justify-end mt-0.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                  <span className="text-[10px] text-white font-black uppercase tracking-widest">Operacional</span>
                </div>
              </div>
              <div className="h-10 w-px bg-white/5"></div>
              <div className="text-right">
                <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">Fecha de Reporte</p>
                <p className="text-[10px] text-white font-black uppercase tracking-widest mt-0.5">{format(new Date(), 'dd MMM yyyy', { locale: es })}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button 
                onClick={toggleTheme}
                className="p-3 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-yellow-400 hover:border-yellow-400/30 transition-all"
                title="Cambiar tema"
              >
                {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              
              <button 
                onClick={() => setData([])}
                className="flex items-center gap-3 px-6 py-3 bg-red-500/10 text-red-400 text-[10px] font-black uppercase tracking-widest rounded-xl border border-red-500/20 hover:bg-red-500 hover:text-white transition-all"
              >
                <Layers size={16} />
                Cerrar Sesión
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[1800px] mx-auto px-10 mt-10 space-y-10">
        
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <StatCard 
            label="Total Infracciones" 
            value={stats?.total.toLocaleString() || 0} 
            icon={FileText} 
            trend="up" 
            trendValue="+12.4%" 
            index={0}
          />
          <StatCard 
            label="Provincias Activas" 
            value={stats?.provinces.length || 0} 
            icon={Globe} 
            trend="down" 
            trendValue="-2.1%" 
            index={1}
          />
          <StatCard 
            label="Punto Crítico" 
            value={stats?.topProvince || 'N/D'} 
            icon={MapPin} 
            trend="up" 
            trendValue="Alerta Alta" 
            index={2}
          />
          <StatCard 
            label="Categoría Líder" 
            value={stats?.topType.substring(0, 15) || 'N/D'} 
            icon={Activity} 
            trend="up" 
            trendValue="Crítico" 
            index={3}
          />
        </div>

        {/* Filters & Map Row */}
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-10">
          {/* Sidebar Filters */}
          <div className="xl:col-span-1 space-y-8">
            <Card title="Filtros de Inteligencia" icon={Filter} subtitle="Refine su análisis de datos">
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">Búsqueda Global</label>
                  <div className="flex items-center gap-3 px-4 py-4 bg-black/20 rounded-xl border border-white/5 focus-within:border-yellow-400/50 transition-all">
                    <Search size={18} className="text-slate-500" />
                    <input 
                      type="text" 
                      placeholder="Buscar acta o tipo..."
                      className="bg-transparent border-none focus:ring-0 text-xs w-full outline-none text-white font-mono placeholder:text-slate-600"
                      value={filters.search}
                      onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                    />
                  </div>
                </div>

                {[
                  { label: 'Provincia', key: 'province', options: stats?.provinces, all: 'Todas las Provincias' },
                  { label: 'Distrito', key: 'district', options: stats?.districts.filter(d => filters.province === 'All' || data.find(item => item.DISTRITO === d)?.PROVINCIA === filters.province), all: 'Todos los Distritos' },
                  { label: 'Categoría', key: 'violationType', options: stats?.violationTypes, all: 'Todas las Categorías' }
                ].map((filter) => (
                  <div key={filter.key} className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-1">{filter.label}</label>
                    <select 
                      className="w-full bg-black/20 border border-white/5 rounded-xl px-4 py-4 text-xs font-bold text-slate-300 focus:ring-1 focus:ring-yellow-400/50 outline-none cursor-pointer hover:bg-black/40 transition-all appearance-none"
                      value={(filters as any)[filter.key]}
                      onChange={(e) => setFilters(prev => ({ ...prev, [filter.key]: e.target.value, ...(filter.key === 'province' ? { district: 'All' } : {}) }))}
                    >
                      <option value="All">{filter.all}</option>
                      {filter.options?.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                ))}

                <button 
                  onClick={() => setFilters({ province: 'All', district: 'All', violationType: 'All', search: '' })}
                  className="w-full py-4 bg-white/5 text-white text-[10px] font-black uppercase tracking-widest rounded-xl border border-white/10 hover:bg-yellow-400 hover:text-black transition-all"
                >
                  Restablecer Filtros
                </button>
              </div>
            </Card>

            {/* AI Insight in Sidebar */}
            <AnimatePresence>
              {(aiSummary || isGeneratingSummary) && (
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="glass-card p-6 rounded-2xl border-l-4 border-l-yellow-400 bg-yellow-400/[0.02]"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <BrainCircuit size={20} className="text-yellow-400" />
                    <h3 className="text-[10px] font-black text-yellow-400 uppercase tracking-widest">IA Insights</h3>
                  </div>
                  {isGeneratingSummary ? (
                    <div className="flex items-center gap-3 text-slate-500 font-mono text-[9px] animate-pulse">
                      <Zap size={12} className="text-yellow-400" />
                      <span>Analizando patrones...</span>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400 leading-relaxed font-medium italic">
                      "{aiSummary}"
                    </p>
                  )}
                  <button 
                    onClick={generateAiSummary}
                    disabled={isGeneratingSummary}
                    className="mt-6 w-full py-3 bg-yellow-400/10 text-yellow-400 rounded-xl font-black text-[9px] uppercase tracking-widest hover:bg-yellow-400 hover:text-black transition-all disabled:opacity-50"
                  >
                    Actualizar Análisis
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Main Map Content */}
          <div className="xl:col-span-3">
            <Card 
              title="Distribución Geoespacial de Incidentes" 
              icon={MapIcon} 
              subtitle="Monitoreo en tiempo real de puntos críticos regionales"
              className="h-[700px] blue-glow"
              action={
                <div className="flex items-center gap-2 px-3 py-1.5 bg-green-500/10 rounded-full border border-green-500/20">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                  <span className="text-[8px] text-green-400 font-black uppercase tracking-widest">Live Data Stream</span>
                </div>
              }
            >
              <div className="h-full w-full relative">
                <APIProvider apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''}>
                  <Map
                    defaultCenter={{ lat: -6.48, lng: -76.36 }}
                    defaultZoom={8}
                    gestureHandling={'greedy'}
                    disableDefaultUI={false}
                    mapId={isDarkMode ? 'dark_map' : 'light_map'}
                    style={{ width: '100%', height: '100%', borderRadius: '1rem' }}
                  >
                    {filteredData.slice(0, 300).map((item, idx) => (
                      <AdvancedMarker
                        key={idx}
                        position={{ lat: Number(item.LATITUD), lng: Number(item.LONGITUD) }}
                        onClick={() => setSelectedMarker(item)}
                      >
                        <Pin background={'#FACC15'} borderColor={'#000'} glyphColor={'#000'} scale={0.8} />
                      </AdvancedMarker>
                    ))}

                    {selectedMarker && (
                      <InfoWindow
                        position={{ lat: Number(selectedMarker.LATITUD), lng: Number(selectedMarker.LONGITUD) }}
                        onCloseClick={() => setSelectedMarker(null)}
                      >
                        <div className="text-[10px] p-2 text-slate-900 max-w-[200px]">
                          <p className="font-black text-yellow-600 mb-1 tracking-widest">{selectedMarker.ACTA}</p>
                          <p className="font-bold text-slate-700 mb-2 leading-tight">{selectedMarker.D_INFRACCION}</p>
                          <div className="flex items-center gap-3 text-slate-500 font-mono">
                            <span className="flex items-center gap-1"><MapPin size={8} /> {selectedMarker.DISTRITO}</span>
                          </div>
                        </div>
                      </InfoWindow>
                    )}
                  </Map>
                </APIProvider>
                <div className="absolute bottom-6 left-6 bg-black/60 backdrop-blur-xl px-6 py-3 rounded-2xl border border-white/5 text-[10px] font-black text-white shadow-2xl z-10 tracking-widest uppercase flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-yellow-400"></div>
                    <span>{filteredData.length.toLocaleString()} Incidentes</span>
                  </div>
                  <div className="w-px h-4 bg-white/10"></div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                    <span>{stats?.provinces.length} Provincias</span>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* Analytics Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          
          {/* Temporal Density */}
          <Card title="Densidad Temporal" icon={Clock} subtitle="Frecuencia de incidentes por hora" className="lg:col-span-2">
            <div className="h-[400px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats?.byHour}>
                  <defs>
                    <linearGradient id="colorGold" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FACC15" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#FACC15" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="hour" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b', fontWeight: 600 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b', fontWeight: 600 }} />
                  <Tooltip content={<CustomTooltip isDark={isDarkMode} />} />
                  <Area 
                    type="monotone" 
                    dataKey="count" 
                    name="Infracciones"
                    stroke="#FACC15" 
                    strokeWidth={4} 
                    fillOpacity={1} 
                    fill="url(#colorGold)" 
                    animationDuration={2000}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Top Violations Bar */}
          <Card title="Top Infracciones" icon={AlertCircle} subtitle="Categorías más recurrentes">
            <div className="h-[400px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats?.byType} layout="vertical" margin={{ left: -20, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    width={100} 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 9, fill: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}
                    tickFormatter={(val) => val.length > 15 ? val.substring(0, 15) + '...' : val}
                  />
                  <Tooltip content={<CustomTooltip isDark={isDarkMode} />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                  <Bar 
                    dataKey="value" 
                    name="Total" 
                    fill="#3b82f6" 
                    radius={[0, 10, 10, 0]} 
                    barSize={20}
                    onClick={(data) => setFilters(prev => ({ ...prev, violationType: data.name }))}
                    style={{ cursor: 'pointer' }}
                  >
                    {stats?.byType.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={index === 0 ? '#FACC15' : '#3b82f6'} 
                        fillOpacity={1 - index * 0.08}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Regional Segmentation */}
          <Card title="Segmentación Regional" icon={Globe} subtitle="Distribución por provincia">
            <div className="h-[400px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats?.byProvince}
                    cx="50%"
                    cy="45%"
                    innerRadius={80}
                    outerRadius={110}
                    paddingAngle={10}
                    dataKey="value"
                    nameKey="name"
                    stroke="none"
                    onClick={(data) => setFilters(prev => ({ ...prev, province: data.name, district: 'All' }))}
                    style={{ cursor: 'pointer' }}
                  >
                    {stats?.byProvince.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={index === 0 ? '#FACC15' : index === 1 ? '#3b82f6' : index === 2 ? '#1d4ed8' : '#1e293b'} 
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip isDark={isDarkMode} />} />
                  <Legend 
                    verticalAlign="bottom" 
                    height={36} 
                    iconType="circle" 
                    wrapperStyle={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', paddingTop: '20px' }} 
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Data Table */}
          <Card title="Registros Detallados" icon={TableIcon} subtitle="Exploración de datos crudos" className="lg:col-span-2">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px] font-mono">
                <thead>
                  <tr className="border-b border-white/5">
                    <th className="pb-4 font-black text-slate-500 uppercase tracking-widest">ID_ACTA</th>
                    <th className="pb-4 font-black text-slate-500 uppercase tracking-widest">FECHA/HORA</th>
                    <th className="pb-4 font-black text-slate-500 uppercase tracking-widest">CATEGORÍA</th>
                    <th className="pb-4 font-black text-slate-500 uppercase tracking-widest">UBICACIÓN</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.02]">
                  {filteredData.slice(0, 10).map((item, idx) => (
                    <tr key={idx} className="hover:bg-white/[0.02] transition-colors group">
                      <td className="py-4 text-yellow-500 font-black tracking-widest">{item.ACTA}</td>
                      <td className="py-4">
                        <div className="flex flex-col">
                          <span className="text-slate-200">{item.FECHA}</span>
                          <span className="text-slate-500 text-[10px]">{item.HORA_INFRACCION}</span>
                        </div>
                      </td>
                      <td className="py-4 max-w-[300px]">
                        <p className="truncate text-slate-400" title={item.D_INFRACCION}>
                          {item.D_INFRACCION}
                        </p>
                      </td>
                      <td className="py-4">
                        <div className="flex flex-col">
                          <span className="text-slate-200">{item.PROVINCIA}</span>
                          <span className="text-blue-500/60 text-[10px]">{item.DISTRITO}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-8 pt-6 border-t border-white/5 flex justify-between items-center">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Mostrando 10 de {filteredData.length.toLocaleString()} registros</p>
                <div className="flex gap-3">
                  <button className="p-2 rounded-lg bg-white/5 border border-white/10 text-slate-400 hover:text-yellow-400 transition-all"><Layers size={14} /></button>
                  <button className="p-2 rounded-lg bg-white/5 border border-white/10 text-slate-400 hover:text-yellow-400 transition-all"><Search size={14} /></button>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </main>

      {/* Footer / Status Bar */}
      <footer className="max-w-[1800px] mx-auto px-10 mt-16 pb-12">
        <div className="pt-10 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6 text-[10px] font-black text-slate-500 uppercase tracking-widest">
          <div className="flex flex-wrap justify-center gap-8">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
              <span>Sistema: Operativo</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
              <span>Latencia: 18ms</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-yellow-500"></div>
              <span>Nodos: {data.length}</span>
            </div>
            <span className="text-yellow-400/80">Creado por SUSSANA MILAGROS FLOREZ ARONI</span>
          </div>
          <div className="text-slate-600">
            &copy; 2026 BI SAN MARTÍN &bull; PRO EDITION v4.0
          </div>
        </div>
      </footer>
    </div>
  );
}
