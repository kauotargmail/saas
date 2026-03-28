import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { 
  BarChart3, 
  Mail, 
  Users, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  ArrowUpRight,
  Plus
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

export function Dashboard() {
  const [sequences, setSequences] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'sequences'),
      where('uid', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc'),
      limit(5)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setSequences(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });

    const accountsQ = query(
      collection(db, 'emailAccounts'),
      where('uid', '==', auth.currentUser.uid)
    );

    const accountsUnsubscribe = onSnapshot(accountsQ, (snapshot) => {
      setAccounts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubscribe();
      accountsUnsubscribe();
    };
  }, []);

  const totalUsage = accounts.reduce((acc, curr) => acc + (curr.dailyUsage || 0), 0);
  const totalLimit = accounts.reduce((acc, curr) => acc + (curr.dailyLimit || 150), 0);
  const usagePercentage = totalLimit > 0 ? (totalUsage / totalLimit) * 100 : 0;

  const stats = [
    { label: 'Total Sent', value: totalUsage, icon: Mail, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Active Sequences', value: sequences.filter(s => s.status === 'active').length, icon: BarChart3, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Total Leads', value: '338', icon: Users, color: 'text-purple-600', bg: 'bg-purple-50' },
    { label: 'Avg. Open Rate', value: '42%', icon: CheckCircle2, color: 'text-orange-600', bg: 'bg-orange-50' },
  ];

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-stone-900 font-sans tracking-tight">Dashboard</h1>
          <p className="text-stone-500 font-sans">Overview of your outreach performance.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right mr-4">
            <p className="text-xs font-medium text-stone-500 uppercase tracking-wider">Today's Usage</p>
            <p className="text-sm font-semibold text-stone-900">{totalUsage} / {totalLimit} emails</p>
          </div>
          <div className="w-32 h-2 bg-stone-200 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${usagePercentage}%` }}
              className={cn(
                "h-full transition-all duration-500",
                usagePercentage > 90 ? "bg-red-500" : usagePercentage > 70 ? "bg-orange-500" : "bg-stone-900"
              )}
            />
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm"
          >
            <div className={cn("w-10 h-10 rounded-2xl flex items-center justify-center mb-4", stat.bg)}>
              <stat.icon className={cn("w-5 h-5", stat.color)} />
            </div>
            <p className="text-sm font-medium text-stone-500 mb-1">{stat.label}</p>
            <p className="text-2xl font-semibold text-stone-900">{stat.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-stone-100 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-stone-900">Recent Sequences</h2>
              <Link to="/sequences/new" className="text-sm font-medium text-stone-900 hover:underline flex items-center gap-1">
                View all <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="divide-y divide-stone-100">
              {sequences.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="w-12 h-12 bg-stone-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Mail className="w-6 h-6 text-stone-300" />
                  </div>
                  <p className="text-stone-500 mb-4">No sequences created yet.</p>
                  <Link to="/sequences/new" className="inline-flex items-center gap-2 px-4 py-2 bg-stone-900 text-white rounded-xl text-sm font-medium">
                    <Plus className="w-4 h-4" /> Create your first sequence
                  </Link>
                </div>
              ) : (
                sequences.map((seq) => (
                  <div key={seq.id} className="p-6 hover:bg-stone-50 transition-colors flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center",
                        seq.status === 'active' ? "bg-green-50 text-green-600" : "bg-stone-100 text-stone-400"
                      )}>
                        {seq.status === 'active' ? <Clock className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                      </div>
                      <div>
                        <h3 className="font-medium text-stone-900">{seq.name}</h3>
                        <p className="text-xs text-stone-500">Created {format(seq.createdAt?.toDate() || new Date(), 'MMM d, yyyy')}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-8 text-right">
                      <div>
                        <p className="text-xs font-medium text-stone-400 uppercase tracking-wider">Sent</p>
                        <p className="text-sm font-semibold text-stone-900">113</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-stone-400 uppercase tracking-wider">Opens</p>
                        <p className="text-sm font-semibold text-stone-900">42%</p>
                      </div>
                      <div className={cn(
                        "px-3 py-1 rounded-full text-xs font-medium capitalize",
                        seq.status === 'active' ? "bg-green-100 text-green-700" : "bg-stone-100 text-stone-600"
                      )}>
                        {seq.status}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-6">
            <h2 className="text-lg font-semibold text-stone-900 mb-4">Reputation Health</h2>
            <div className="space-y-4">
              {accounts.map((acc) => (
                <div key={acc.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-stone-50 rounded-lg flex items-center justify-center">
                      <Mail className="w-4 h-4 text-stone-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-stone-900 truncate max-w-[120px]">{acc.email}</p>
                      <p className="text-[10px] text-stone-500 uppercase tracking-wider">{acc.provider}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="text-xs font-medium text-stone-600">Healthy</span>
                  </div>
                </div>
              ))}
              {accounts.length === 0 && (
                <p className="text-sm text-stone-500 text-center py-4">No accounts connected.</p>
              )}
            </div>
            <Link to="/accounts" className="w-full mt-6 py-2.5 border border-stone-200 rounded-xl text-sm font-medium text-stone-900 hover:bg-stone-50 transition-colors flex items-center justify-center gap-2">
              Manage Accounts
            </Link>
          </div>

          <div className="bg-stone-900 rounded-3xl p-6 text-white">
            <h3 className="font-semibold mb-2">Protect your reputation</h3>
            <p className="text-stone-400 text-sm mb-4">We throttle your sending to mimic human behavior and keep you out of spam.</p>
            <div className="p-4 bg-white/10 rounded-2xl border border-white/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-stone-300">Daily Limit</span>
                <span className="text-xs font-bold">150 / day</span>
              </div>
              <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div className="w-3/4 h-full bg-white" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
