import { useState, useCallback } from "react";
import { Shield, Terminal, Settings as SettingsIcon, Network, Cpu, Trash2, Globe, BookOpen, Eye, Copy, CheckCircle2, BarChart3, Monitor, Layers, KeyRound, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── Types ───
type Tab = 'scanner' | 'monitoring' | 'linux' | 'windows' | 'ip_ranges' | 'processes' | 'settings' | 'docs';
type Language = 'en' | 'fa';
type ServerOS = 'linux' | 'windows';

interface VPSServer {
  id: string;
  ip: string;
  port: number;
  hostname: string;
  os: ServerOS;
  osVersion: string;
  username: string;
  status: 'online' | 'offline' | 'maintenance';
  datacenter: string;
  country: string;
  countryCode: string;
  responseTime: number;
  uptime: string;
  cpu: string;
  ram: string;
  disk: string;
  lastChecked: string;
}

interface Process {
  id: number;
  name: string;
  cpu: string;
  memory: string;
  status: 'running' | 'idle';
}

interface CountryRange {
  country: string;
  countryCode: string;
  provider: string;
  ranges: string[];
  totalIps: string;
}

// ─── Country flag emoji from code ───
const getFlag = (code: string) => {
  const codePoints = code
    .toUpperCase()
    .split('')
    .map((c) => 127397 + c.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
};

// ─── Demo Inventory ───
const MOCK_VPS: VPSServer[] = [
  { id: 'vps-001', ip: '192.0.2.1', port: 22, hostname: 'web-prod-eu1', os: 'linux', osVersion: 'Ubuntu 22.04 LTS', username: 'root', status: 'online', datacenter: 'Hetzner FSN1', country: 'Germany', countryCode: 'DE', responseTime: 12, uptime: '99.98%', cpu: 'AMD EPYC × 4', ram: '8 GB', disk: '80 GB NVMe', lastChecked: '' },
  { id: 'vps-002', ip: '192.0.2.2', port: 22, hostname: 'api-backend-01', os: 'linux', osVersion: 'Debian 12', username: 'admin', status: 'online', datacenter: 'OVH GRA', country: 'France', countryCode: 'FR', responseTime: 18, uptime: '99.95%', cpu: 'Intel Xeon × 2', ram: '4 GB', disk: '40 GB SSD', lastChecked: '' },
  { id: 'vps-003', ip: '192.0.2.3', port: 22, hostname: 'db-master-us', os: 'linux', osVersion: 'CentOS Stream 9', username: 'centos', status: 'online', datacenter: 'Vultr NJ', country: 'United States', countryCode: 'US', responseTime: 45, uptime: '99.99%', cpu: 'Intel Xeon × 8', ram: '32 GB', disk: '500 GB NVMe', lastChecked: '' },
  { id: 'vps-004', ip: '192.0.2.4', port: 3389, hostname: 'win-rdp-eu1', os: 'windows', osVersion: 'Win Server 2022', username: 'Administrator', status: 'online', datacenter: 'Vultr AMS', country: 'Netherlands', countryCode: 'NL', responseTime: 22, uptime: '99.9%', cpu: 'Intel Xeon × 4', ram: '16 GB', disk: '200 GB SSD', lastChecked: '' },
  { id: 'vps-005', ip: '192.0.2.5', port: 22, hostname: 'cache-redis-sg', os: 'linux', osVersion: 'Alpine 3.19', username: 'alpine', status: 'online', datacenter: 'DigitalOcean SGP', country: 'Singapore', countryCode: 'SG', responseTime: 85, uptime: '100%', cpu: 'AMD EPYC × 2', ram: '2 GB', disk: '50 GB SSD', lastChecked: '' },
  { id: 'vps-006', ip: '192.0.2.6', port: 3389, hostname: 'win-app-de1', os: 'windows', osVersion: 'Win Server 2019', username: 'sysadmin', status: 'maintenance', datacenter: 'Contabo MUC', country: 'Germany', countryCode: 'DE', responseTime: 0, uptime: '97.5%', cpu: 'Intel Xeon × 6', ram: '24 GB', disk: '400 GB SSD', lastChecked: '' },
  { id: 'vps-007', ip: '192.0.2.7', port: 22, hostname: 'monitor-prom-01', os: 'linux', osVersion: 'Ubuntu 24.04 LTS', username: 'ubuntu', status: 'online', datacenter: 'Contabo NUE', country: 'Germany', countryCode: 'DE', responseTime: 8, uptime: '99.97%', cpu: 'AMD EPYC × 4', ram: '8 GB', disk: '200 GB NVMe', lastChecked: '' },
  { id: 'vps-008', ip: '192.0.2.8', port: 3389, hostname: 'win-dev-us1', os: 'windows', osVersion: 'Windows 11 Pro', username: 'DevTeam', status: 'online', datacenter: 'DigitalOcean NYC', country: 'United States', countryCode: 'US', responseTime: 38, uptime: '99.8%', cpu: 'Intel Xeon × 4', ram: '8 GB', disk: '160 GB SSD', lastChecked: '' },
];

// ─── Top Datacenter & Country IP Ranges ───
const TOP_HOSTING_RANGES: CountryRange[] = [
  { country: 'Germany', countryCode: 'DE', provider: 'Hetzner Online GmbH', ranges: ['185.220.101.0/24', '159.69.0.0/16', '168.119.0.0/16'], totalIps: '131,072' },
  { country: 'France', countryCode: 'FR', provider: 'OVH SAS Datacenters', ranges: ['51.89.0.0/16', '141.94.0.0/16', '217.182.0.0/16'], totalIps: '196,608' },
  { country: 'United States', countryCode: 'US', provider: 'DigitalOcean / Vultr', ranges: ['104.238.128.0/18', '64.227.0.0/16', '143.198.0.0/16'], totalIps: '147,456' },
  { country: 'Netherlands', countryCode: 'NL', provider: 'LeaseWeb B.V.', ranges: ['45.76.0.0/16', '178.249.0.0/16', '212.192.0.0/16'], totalIps: '196,608' },
  { country: 'United Kingdom', countryCode: 'GB', provider: 'Linode UK Datacenters', ranges: ['178.128.0.0/16', '212.71.224.0/19', '178.79.128.0/18'], totalIps: '81,920' },
  { country: 'Singapore', countryCode: 'SG', provider: 'DigitalOcean Asia Pacific', ranges: ['139.59.0.0/16', '128.199.0.0/16'], totalIps: '131,072' },
  { country: 'Finland', countryCode: 'FI', provider: 'Hetzner Helsinki Hub', ranges: ['95.216.0.0/16', '65.21.0.0/16'], totalIps: '131,072' },
];

const INITIAL_PROCESSES: Process[] = [
  { id: 1024, name: 'nginx', cpu: '2.4%', memory: '256MB', status: 'running' },
  { id: 2048, name: 'postgresql', cpu: '8.1%', memory: '1.2GB', status: 'running' },
  { id: 4096, name: 'redis-server', cpu: '1.2%', memory: '128MB', status: 'running' },
  { id: 8192, name: 'node (api)', cpu: '5.8%', memory: '512MB', status: 'running' },
];

// ─── Translations ───
const translations = {
  en: {
    scanner: 'Network Scanner', monitoring: 'Live Monitoring', linux: 'Linux Servers',
    windows: 'Windows Servers', ipRanges: 'Target IP Ranges', processes: 'Processes',
    settings: 'Settings', docs: 'Documentation', start: 'Start Scan', stop: 'Stop',
    clear: 'Clear Logs', totalHosts: 'Total', onlineHosts: 'Online', offlineHosts: 'Offline',
    warningHosts: 'Warning', scanProgress: 'Progress', elapsedTime: 'Elapsed', hostname: 'Hostname',
    ip: 'IP Address', port: 'Port', os: 'OS', username: 'User',
    status: 'Status', responseTime: 'Latency', uptime: 'Uptime', lastChecked: 'Checked',
    datacenter: 'Datacenter', country: 'Country', actions: 'Actions', copy: 'Copy Access',
    copied: 'Copied!', exportCsv: 'Export CSV', refresh: 'Refresh', copyAll: 'Copy All (IP:Port@User:Pass)',
    selectedRange: 'Selected Range', injectRange: 'Inject to Scanner', injectedSuccess: 'Range injected into Scanner engine!',
    provider: 'Hosting Provider', totalIps: 'Total IPs',
  },
  fa: {
    scanner: 'اسکنر شبکه', monitoring: 'مانیتورینگ زنده', linux: 'سرورهای لینوکس',
    windows: 'سرورهای ویندوز', ipRanges: 'رنج‌های آی‌پی کشورها', processes: 'فرآیندها',
    settings: 'تنظیمات', docs: 'مستندات', start: 'شروع اسکن', stop: 'توقف',
    clear: 'پاک‌سازی لاگ', totalHosts: 'کل', onlineHosts: 'آنلاین', offlineHosts: 'آفلاین',
    warningHosts: 'هشدار', scanProgress: 'پیشرفت', elapsedTime: 'زمان', hostname: 'نام سرور',
    ip: 'آدرس IP', port: 'پورت', os: 'سیستم‌عامل', username: 'کاربر',
    status: 'وضعیت', responseTime: 'تأخیر', uptime: 'آپتایم', lastChecked: 'بررسی',
    datacenter: 'دیتاسنتر', country: 'کشور', actions: 'عملیات', copy: 'کپی دسترسی',
    copied: '✓ کپی شد', exportCsv: 'خروجی CSV', refresh: 'بروزرسانی', copyAll: 'کپی تمام دسترسی‌ها (یکجا)',
    selectedRange: 'رنج انتخابی', injectRange: 'تزریق به اسکنر', injectedSuccess: 'رنج با موفقیت به موتور اسکن تزریق شد!',
    provider: 'دیتاسنتر و میزبانی', totalIps: 'تعداد آی‌پی',
  },
};

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('scanner');
  const [lang, setLang] = useState<Language>('fa');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [personalIp, setPersonalIp] = useState('');
  const [servers] = useState<VPSServer[]>(MOCK_VPS);
  const [processes, setProcesses] = useState<Process[]>(INITIAL_PROCESSES);
  const octets = personalIp.trim().split('.');
  const validIp = octets.length === 4 && octets.every(
    (part) => /^(0|[1-9][0-9]{0,2})$/.test(part) && Number(part) <= 255
  );
  const command = validIp ? `Test-NetConnection -ComputerName ${octets.join('.')} -Port 3389` : '';
  const ct = translations[lang];

  const linuxServers = servers.filter((s) => s.os === 'linux');
  const windowsServers = servers.filter((s) => s.os === 'windows');
  const onlineCount = servers.filter((s) => s.status === 'online').length;
  const offlineCount = servers.filter((s) => s.status === 'offline').length;
  const maintCount = servers.filter((s) => s.status === 'maintenance').length;

  // ─── Clipboard Copy (Exact format: IP:Port@User:Pass) ───
  const copyToClipboard = useCallback((text: string, id: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  }, []);

  const copyServerAccess = useCallback((svc: VPSServer) => {
    const formatted = `${svc.ip}:${svc.port}`;
    copyToClipboard(formatted, svc.id);
  }, [copyToClipboard]);

  const copyAllAccess = useCallback((list: VPSServer[], id: string) => {
    const formattedAll = list
      .map((s) => `${s.ip}:${s.port}`)
      .join('\n');
    copyToClipboard(formattedAll, id);
  }, [copyToClipboard]);

  // ─── Compact / Mobile-Friendly Server Card Grid ───
  const ServerCardList = ({ list, copyAllId }: { list: VPSServer[]; copyAllId: string }) => (
    <div className="space-y-3">
      <div className="flex items-center justify-between pb-1">
        <span className="text-[11px] font-mono text-zinc-400">
          {ct.totalHosts}: <strong className="text-emerald-400">{list.length}</strong>
        </span>
        <button
          onClick={() => copyAllAccess(list, copyAllId)}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold tracking-wider transition-all',
            copiedId === copyAllId
              ? 'bg-emerald-500 text-black'
              : 'bg-zinc-800 text-emerald-400 border border-emerald-500/30 hover:bg-zinc-700'
          )}
        >
          {copiedId === copyAllId ? <CheckCircle2 size={13} /> : <Copy size={13} />}
          {copiedId === copyAllId ? ct.copied : ct.copyAll}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {list.map((svc) => (
          <motion.div
            key={svc.id}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-zinc-900/80 border border-zinc-800 hover:border-zinc-700 rounded-xl p-3.5 space-y-2.5 shadow-lg relative overflow-hidden"
          >
            {/* Header: Flag, Host, Status */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xl">{getFlag(svc.countryCode)}</span>
                <div>
                  <h4 className="text-xs font-bold text-white leading-tight">{svc.hostname}</h4>
                  <span className="text-[9px] text-zinc-500">{svc.datacenter}</span>
                </div>
              </div>
              <span
                className={cn(
                  'px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider',
                  svc.status === 'online' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                  svc.status === 'maintenance' ? 'bg-amber-500/10 text-amber-400' : 'bg-red-500/10 text-red-400'
                )}
              >
                {svc.status}
              </span>
            </div>

            {/* Demo Endpoint */}
            <div className="bg-black/60 rounded-lg p-2 border border-zinc-800/80 font-mono text-[10px] flex items-center justify-between gap-1">
              <div className="truncate text-cyan-400 select-all">
                {svc.ip}:{svc.port}
              </div>
            </div>

            {/* Details & Copy Button */}
            <div className="flex items-center justify-between text-[10px] pt-1 border-t border-zinc-800/50">
              <div className="flex items-center gap-2 text-zinc-400">
                <span>{svc.os === 'linux' ? '🐧 Linux' : '🪟 Windows'}</span>
                <span>•</span>
                <span className="text-emerald-400 font-mono">{svc.responseTime}ms</span>
              </div>

              <button
                onClick={() => copyServerAccess(svc)}
                className={cn(
                  'flex items-center gap-1 px-2.5 py-1 rounded text-[9px] font-bold uppercase tracking-wider transition-all',
                  copiedId === svc.id
                    ? 'bg-emerald-500 text-black'
                    : 'bg-zinc-800 text-zinc-300 hover:bg-emerald-500/20 hover:text-emerald-300 border border-zinc-700'
                )}
              >
                {copiedId === svc.id ? <CheckCircle2 size={11} /> : <Copy size={11} />}
                {copiedId === svc.id ? ct.copied : ct.copy}
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );

  return (
    <div className={cn('min-h-screen bg-[#080808] text-zinc-300 font-sans selection:bg-emerald-500/30 overflow-x-hidden', lang === 'fa' && 'rtl')}>
      {/* Top Accent Bar */}
      <p className="bg-amber-950 px-4 py-2 text-center text-xs text-amber-200">{lang === 'fa' ? 'داده‌های مانیتورینگ نمایشی هستند؛ هیچ اتصال یا ورودی تأیید نشده است.' : 'Monitoring data is demo-only; no connection or sign-in has been verified.'}</p>
      <div className="h-1 bg-gradient-to-r from-emerald-500 via-cyan-500 to-emerald-600" />

      <div className="flex flex-col md:flex-row h-screen">
        {/* Sidebar */}
        <aside className="w-full md:w-56 bg-[#0c0c0c] border-b md:border-b-0 md:border-r border-zinc-800 flex flex-col shrink-0">
          <div className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 bg-emerald-500/10 rounded-lg"><Shield className="text-emerald-400" size={20} /></div>
              <div>
                <h1 className="text-white font-bold text-sm tracking-tight">NetMonitor</h1>
                <p className="text-[8px] text-emerald-500 font-mono tracking-widest uppercase">v2.0 Pro</p>
              </div>
            </div>
            <button
              onClick={() => setLang(lang === 'en' ? 'fa' : 'en')}
              className="text-[10px] bg-zinc-800 px-2 py-1 rounded text-zinc-300 hover:text-emerald-400 flex items-center gap-1"
            >
              <Globe size={11} /> {lang === 'en' ? 'فارسی' : 'EN'}
            </button>
          </div>

          <nav className="flex-1 px-2 space-y-0.5 overflow-y-auto">
            {[
              { id: 'monitoring', icon: Eye, label: ct.monitoring, badge: servers.length },
              { id: 'scanner', icon: Network, label: ct.scanner },
              { id: 'ip_ranges', icon: Layers, label: ct.ipRanges },
              { id: 'linux', icon: Terminal, label: ct.linux, badge: linuxServers.length },
              { id: 'windows', icon: Monitor, label: ct.windows, badge: windowsServers.length },
              { id: 'processes', icon: Cpu, label: ct.processes },
              { id: 'settings', icon: SettingsIcon, label: ct.settings },
              { id: 'docs', icon: BookOpen, label: ct.docs },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as Tab)}
                  className={cn(
                    'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all text-right',
                    active ? 'bg-emerald-500/10 text-emerald-400 font-bold' : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200'
                  )}
                >
                  <Icon size={15} className={active ? 'text-emerald-400' : 'text-zinc-500'} />
                  <span className="flex-1">{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span className="text-[9px] bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded-full">{tab.badge}</span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Quick Counter */}
          <div className="p-3 border-t border-zinc-800/80 grid grid-cols-3 gap-1 text-center font-mono">
            <div className="bg-zinc-900 p-1.5 rounded">
              <span className="text-emerald-400 text-xs font-bold block">{onlineCount}</span>
              <span className="text-[7px] text-zinc-500 uppercase">{ct.onlineHosts}</span>
            </div>
            <div className="bg-zinc-900 p-1.5 rounded">
              <span className="text-amber-400 text-xs font-bold block">{maintCount}</span>
              <span className="text-[7px] text-zinc-500 uppercase">{ct.warningHosts}</span>
            </div>
            <div className="bg-zinc-900 p-1.5 rounded">
              <span className="text-red-400 text-xs font-bold block">{offlineCount}</span>
              <span className="text-[7px] text-zinc-500 uppercase">{ct.offlineHosts}</span>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col overflow-hidden bg-[#090909]">
          {/* Top Info Header */}
          <header className="h-10 border-b border-zinc-800/80 flex items-center justify-between px-4 bg-zinc-900/30 text-[10px] font-mono shrink-0">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-zinc-400">RDP TARGET: <strong className="text-emerald-400">{personalIp || "—"}</strong></span>
            </div>
            <div className="text-zinc-500 flex items-center gap-1.5">
              <KeyRound size={12} className="text-emerald-400" />
              <span>FORMAT: IP:PORT</span>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto p-4 md:p-6">
            <AnimatePresence mode="wait">
              {/* MONITORING TAB */}
              {activeTab === 'monitoring' && (
                <motion.div key="mon" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="max-w-6xl mx-auto space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-white flex items-center gap-2">
                        <BarChart3 size={18} className="text-emerald-400" />
                        {ct.monitoring}
                      </h2>
                      <p className="text-[10px] text-zinc-500">لیست کارتی سرورها همراه با ساختار دسترسی مستقیم</p>
                    </div>
                  </div>
                  <ServerCardList list={servers} copyAllId="all-copy" />
                </motion.div>
              )}

              {/* LINUX FLEET */}
              {activeTab === 'linux' && (
                <motion.div key="lin" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="max-w-6xl mx-auto space-y-4">
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <span>🐧</span> {ct.linux}
                  </h2>
                  <ServerCardList list={linuxServers} copyAllId="linux-copy" />
                </motion.div>
              )}

              {/* WINDOWS FLEET */}
              {activeTab === 'windows' && (
                <motion.div key="win" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="max-w-6xl mx-auto space-y-4">
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <span>🪟</span> {ct.windows}
                  </h2>
                  <ServerCardList list={windowsServers} copyAllId="win-copy" />
                </motion.div>
              )}

              {/* IP RANGES SELECTION (MYIP.MS TOP HOSTING) */}
              {activeTab === 'ip_ranges' && (
                <motion.div key="ranges" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="max-w-5xl mx-auto space-y-4">
                  <div>
                    <h2 className="text-base font-bold text-white flex items-center gap-2">
                      <Layers size={18} className="text-cyan-400" />
                      {ct.ipRanges} (Top Global Hosting & Datacenters)
                    </h2>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      انتخاب رنج‌های معتبر دیتاسنترها و تزریق به موتور اسکنر
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {TOP_HOSTING_RANGES.map((item, idx) => (
                      <div
                        key={idx}
                        className="bg-zinc-900/60 border border-zinc-800 hover:border-cyan-500/40 rounded-xl p-4 space-y-3 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-2xl">{getFlag(item.countryCode)}</span>
                            <div>
                              <h3 className="text-xs font-bold text-white">{item.country} ({item.countryCode})</h3>
                              <p className="text-[10px] text-zinc-400">{item.provider}</p>
                            </div>
                          </div>
                          <span className="text-[9px] bg-zinc-800 text-cyan-400 font-mono px-2 py-0.5 rounded">
                            {item.totalIps} IPs
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          {item.ranges.map((rng) => (
                            <div key={rng} className="flex items-center justify-between bg-black/40 px-2.5 py-1.5 rounded border border-zinc-800/80 font-mono text-[11px]">
                              <span className="text-zinc-300">{rng}</span>
                              <button
                                disabled
                                className="flex items-center gap-1 text-[9px] bg-cyan-500/10 hover:bg-cyan-500 text-cyan-400 hover:text-black font-bold px-2 py-1 rounded transition-colors"
                              >
                                {ct.injectRange} <ChevronRight size={10} />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* SCANNER TAB */}
              {activeTab === 'scanner' && (
                <motion.div key="scan" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-3xl mx-auto rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4">
                  <h2 className="font-bold text-white">{lang === 'fa' ? 'عیب‌یابی Remote Desktop' : 'Remote Desktop diagnostics'}</h2>
                  <label htmlFor="rdp-ip" className="block text-sm">{lang === 'fa' ? 'آدرس IPv4 سرور شخصی یا تحت مدیریت شما' : 'IPv4 address of a server you manage'}</label>
                  <input id="rdp-ip" dir="ltr" value={personalIp} onChange={(e) => setPersonalIp(e.target.value)}
                    placeholder="192.168.1.10" aria-invalid={personalIp.length > 0 && !validIp}
                    className="w-full rounded border border-zinc-700 bg-black p-2 font-mono text-cyan-400" />
                  {personalIp.length > 0 && !validIp && <p role="status" className="text-amber-300">{lang === 'fa' ? 'فقط یک IPv4 معتبر، بدون پورت یا بازه، وارد کنید.' : 'Enter one valid IPv4 address, without a port or range.'}</p>}
                  {validIp && <div className="space-y-2">
                    <pre dir="ltr" className="overflow-x-auto rounded bg-black p-3 text-sm">{command}</pre>
                    <button type="button" onClick={() => copyToClipboard(command, 'rdp-command')} className="rounded bg-zinc-800 px-3 py-2 text-sm">
                      {copiedId === 'rdp-command' ? ct.copied : lang === 'fa' ? 'کپی دستور' : 'Copy command'}
                    </button>
                  </div>}
                  <p className="text-sm">{lang === 'fa' ? 'دستور را در PowerShell همان کامپیوتری اجرا کنید که از آن ریموت می‌زنید. این صفحه هیچ اتصال یا ورود RDP انجام نمی‌دهد.' : 'Run the command in PowerShell on the same computer you use for Remote Desktop. This page does not connect to or sign in to the RDP server.'}</p>
                  <p className="text-sm">{lang === 'fa' ? 'TcpTestSucceeded=True فقط یعنی پورت TCP در دسترس است؛ ورود RDP تأیید نشده است.' : 'TcpTestSucceeded=True means only that the TCP port is reachable. RDP sign-in is not verified.'}</p>
                </motion.div>
              )}

              {/* PROCESSES */}
              {activeTab === 'processes' && (
                <motion.div key="proc" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-4xl mx-auto space-y-3">
                  <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl overflow-hidden">
                    <table className="w-full text-right border-collapse text-xs font-mono">
                      <thead>
                        <tr className="border-b border-zinc-800 bg-zinc-900/80 text-[10px] text-zinc-500">
                          <th className="p-3">پردازش</th>
                          <th className="p-3">PID</th>
                          <th className="p-3">CPU</th>
                          <th className="p-3">Memory</th>
                          <th className="p-3">عملیات</th>
                        </tr>
                      </thead>
                      <tbody>
                        {processes.map((p) => (
                          <tr key={p.id} className="border-b border-zinc-800/40 hover:bg-zinc-800/20">
                            <td className="p-3 text-white font-bold">{p.name}</td>
                            <td className="p-3 text-zinc-500">{p.id}</td>
                            <td className="p-3 text-emerald-400">{p.cpu}</td>
                            <td className="p-3 text-zinc-400">{p.memory}</td>
                            <td className="p-3">
                              <button onClick={() => setProcesses((prev) => prev.filter((x) => x.id !== p.id))} className="text-zinc-600 hover:text-red-400">
                                <Trash2 size={13} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              )}

              {/* SETTINGS & DOCS */}
              {(activeTab === 'settings' || activeTab === 'docs') && (
                <motion.div key="info" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-2xl mx-auto bg-zinc-900/60 border border-zinc-800 rounded-xl p-5 space-y-3 text-xs">
                  <h3 className="text-sm font-bold text-emerald-400">تنظیمات و راهنما</h3>
                  <p className="text-zinc-400 leading-relaxed">
                    اطلاعات مانیتورینگ نمونه هستند. برای عیب‌یابی اتصال به سرور خودتان، از تب اسکنر شبکه استفاده کنید.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
}