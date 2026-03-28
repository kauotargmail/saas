import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Users, 
  FileText, 
  Eye, 
  Settings as SettingsIcon, 
  ChevronRight, 
  ChevronLeft,
  Plus,
  Trash2,
  Mail,
  CheckCircle2,
  Sparkles,
  Loader2,
  Calendar,
  Clock,
  Globe
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, serverTimestamp, doc, getDoc, updateDoc } from 'firebase/firestore';
import { GoogleGenAI } from '@google/genai';

const STEPS = [
  { id: 1, label: 'Audience', icon: Users },
  { id: 2, label: 'Content', icon: FileText },
  { id: 3, label: 'Review', icon: Eye },
  { id: 4, label: 'Settings', icon: SettingsIcon },
];

export function SequenceBuilder() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [enriching, setEnriching] = useState(false);

  // Sequence State
  const [sequence, setSequence] = useState({
    name: 'New Sequence ' + new Date().toLocaleDateString(),
    status: 'draft',
    senderAccountIds: [],
    tracking: { opens: true, clicks: true },
    sendingWindow: {
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      startTime: '09:00',
      endTime: '17:00',
      timezone: 'UTC'
    }
  });

  // Steps State
  const [emailSteps, setEmailSteps] = useState([
    { type: 'initial', subject: '', body: '', delayDays: 0 }
  ]);

  // Audience State
  const [leads, setLeads] = useState<any[]>([
    { email: 'tnebo@clarkhill.com', firstName: 'Thomas', lastName: 'Nebo', companyName: 'Clark Hill Law', confidenceScore: 78, enriched: true }
  ]);

  const handleNext = () => {
    if (currentStep < 4) setCurrentStep(currentStep + 1);
  };

  const handleBack = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  const handleSave = async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    try {
      const seqData = {
        ...sequence,
        uid: auth.currentUser.uid,
        createdAt: serverTimestamp(),
      };
      
      const docRef = await addDoc(collection(db, 'sequences'), seqData);
      
      // Save steps
      for (let i = 0; i < emailSteps.length; i++) {
        await addDoc(collection(db, `sequences/${docRef.id}/steps`), {
          ...emailSteps[i],
          order: i,
          sequenceId: docRef.id,
          createdAt: serverTimestamp(),
        });
      }

      navigate('/');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'sequences');
    } finally {
      setLoading(false);
    }
  };

  const enrichLead = async (index: number) => {
    setEnriching(true);
    const lead = leads[index];
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Enrich this lead data for an email outreach tool. Lead email: ${lead.email}. Provide company name, industry, company size, and a confidence score (0-100). Return as JSON.`,
        config: { responseMimeType: 'application/json' }
      });
      
      const enrichedData = JSON.parse(response.text);
      const newLeads = [...leads];
      newLeads[index] = { ...lead, ...enrichedData, enriched: true };
      setLeads(newLeads);
    } catch (error) {
      console.error('Enrichment failed:', error);
    } finally {
      setEnriching(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-20">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/')} className="p-2 hover:bg-stone-100 rounded-xl transition-colors">
            <ChevronLeft className="w-5 h-5 text-stone-500" />
          </button>
          <input 
            type="text" 
            value={sequence.name}
            onChange={(e) => setSequence({ ...sequence, name: e.target.value })}
            className="text-2xl font-semibold text-stone-900 bg-transparent border-none focus:ring-0 p-0 w-64"
          />
        </div>
        <div className="flex items-center gap-4">
          <button className="px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100 rounded-xl transition-colors">
            Save Draft
          </button>
          <button 
            onClick={handleSave}
            disabled={loading}
            className="px-6 py-2 bg-stone-900 text-white rounded-xl text-sm font-medium hover:bg-stone-800 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            Launch Sequence
          </button>
        </div>
      </header>

      {/* Stepper */}
      <div className="flex items-center justify-between bg-white p-2 rounded-2xl border border-stone-200 shadow-sm">
        {STEPS.map((step) => (
          <button
            key={step.id}
            onClick={() => setCurrentStep(step.id)}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium transition-all",
              currentStep === step.id 
                ? "bg-stone-900 text-white shadow-md" 
                : "text-stone-500 hover:bg-stone-50"
            )}
          >
            <step.icon className="w-4 h-4" />
            {step.label}
          </button>
        ))}
      </div>

      {/* Step Content */}
      <div className="min-h-[500px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            {currentStep === 1 && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                  <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-8">
                    <h2 className="text-xl font-semibold mb-6">Add Recipients</h2>
                    <div className="grid grid-cols-3 gap-4 mb-8">
                      <button className="p-6 border-2 border-dashed border-stone-200 rounded-2xl hover:border-stone-900 hover:bg-stone-50 transition-all text-center group">
                        <Users className="w-8 h-8 text-stone-300 group-hover:text-stone-900 mx-auto mb-3" />
                        <p className="text-sm font-medium text-stone-900">From Leads</p>
                      </button>
                      <button className="p-6 border-2 border-dashed border-stone-200 rounded-2xl hover:border-stone-900 hover:bg-stone-50 transition-all text-center group">
                        <Plus className="w-8 h-8 text-stone-300 group-hover:text-stone-900 mx-auto mb-3" />
                        <p className="text-sm font-medium text-stone-900">Upload CSV</p>
                      </button>
                      <button className="p-6 border-2 border-dashed border-stone-200 rounded-2xl hover:border-stone-900 hover:bg-stone-50 transition-all text-center group">
                        <Mail className="w-8 h-8 text-stone-300 group-hover:text-stone-900 mx-auto mb-3" />
                        <p className="text-sm font-medium text-stone-900">Manually</p>
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-stone-500 uppercase tracking-wider">Recipients ({leads.length})</h3>
                        <button className="text-sm text-stone-900 font-medium hover:underline">Clear all</button>
                      </div>
                      <div className="divide-y divide-stone-100 border border-stone-100 rounded-2xl overflow-hidden">
                        {leads.map((lead, i) => (
                          <div key={i} className="p-4 flex items-center justify-between hover:bg-stone-50 group">
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 bg-stone-100 rounded-full flex items-center justify-center text-stone-500 font-bold">
                                {lead.firstName?.[0]}{lead.lastName?.[0]}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-stone-900">{lead.firstName} {lead.lastName}</p>
                                <p className="text-xs text-stone-500">{lead.email}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              {lead.enriched && (
                                <div className="flex items-center gap-1 px-2 py-1 bg-green-50 text-green-700 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                                  <CheckCircle2 className="w-3 h-3" /> {lead.confidenceScore}%
                                </div>
                              )}
                              <button 
                                onClick={() => enrichLead(i)}
                                disabled={enriching}
                                className="p-2 text-stone-400 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-all"
                              >
                                <Sparkles className={cn("w-4 h-4", enriching && "animate-pulse")} />
                              </button>
                              <button className="p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="bg-stone-900 rounded-3xl p-6 text-white">
                    <h3 className="font-semibold mb-2 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-stone-400" />
                      AI Enrichment
                    </h3>
                    <p className="text-stone-400 text-sm mb-4">Hunter automatically pulls company data, industry, and size for your leads.</p>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3 text-sm text-stone-300">
                        <CheckCircle2 className="w-4 h-4 text-green-500" /> Company Name
                      </div>
                      <div className="flex items-center gap-3 text-sm text-stone-300">
                        <CheckCircle2 className="w-4 h-4 text-green-500" /> Industry & Size
                      </div>
                      <div className="flex items-center gap-3 text-sm text-stone-300">
                        <CheckCircle2 className="w-4 h-4 text-green-500" /> Confidence Score
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-8">
                {emailSteps.map((step, i) => (
                  <div key={i} className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
                    <div className="p-6 border-b border-stone-100 bg-stone-50 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-stone-900 text-white rounded-lg flex items-center justify-center text-xs font-bold">
                          {i + 1}
                        </div>
                        <h3 className="font-semibold text-stone-900">{i === 0 ? 'Initial Email' : `Follow-up #${i}`}</h3>
                      </div>
                      {i > 0 && (
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2 text-sm text-stone-500">
                            <Clock className="w-4 h-4" />
                            Wait
                            <input 
                              type="number" 
                              value={step.delayDays}
                              onChange={(e) => {
                                const newSteps = [...emailSteps];
                                newSteps[i].delayDays = parseInt(e.target.value);
                                setEmailSteps(newSteps);
                              }}
                              className="w-12 h-8 text-center border-stone-200 rounded-lg text-stone-900 font-bold"
                            />
                            days
                          </div>
                          <button 
                            onClick={() => setEmailSteps(emailSteps.filter((_, idx) => idx !== i))}
                            className="p-2 text-stone-400 hover:text-red-600 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                    <div className="p-8 space-y-6">
                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Subject Line</label>
                        <input 
                          type="text" 
                          placeholder="Hey {{first_name}}..."
                          value={step.subject}
                          onChange={(e) => {
                            const newSteps = [...emailSteps];
                            newSteps[i].subject = e.target.value;
                            setEmailSteps(newSteps);
                          }}
                          className="w-full p-4 bg-stone-50 border-stone-200 rounded-2xl focus:ring-stone-900 focus:border-stone-900"
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Email Body</label>
                          <div className="flex items-center gap-2">
                            <button className="text-[10px] font-bold text-stone-400 hover:text-stone-900 uppercase tracking-widest px-2 py-1 bg-stone-100 rounded-md">Insert Tag</button>
                            <button className="text-[10px] font-bold text-stone-400 hover:text-stone-900 uppercase tracking-widest px-2 py-1 bg-stone-100 rounded-md">AI Draft</button>
                          </div>
                        </div>
                        <textarea 
                          rows={8}
                          placeholder="Write your email here. Use {{first_name}} for personalization."
                          value={step.body}
                          onChange={(e) => {
                            const newSteps = [...emailSteps];
                            newSteps[i].body = e.target.value;
                            setEmailSteps(newSteps);
                          }}
                          className="w-full p-6 bg-stone-50 border-stone-200 rounded-3xl focus:ring-stone-900 focus:border-stone-900 font-sans leading-relaxed"
                        />
                      </div>
                    </div>
                  </div>
                ))}
                <button 
                  onClick={() => setEmailSteps([...emailSteps, { type: 'follow-up', subject: 'Re: ' + emailSteps[0].subject, body: '', delayDays: 3 }])}
                  className="w-full py-6 border-2 border-dashed border-stone-200 rounded-3xl text-stone-400 hover:text-stone-900 hover:border-stone-900 hover:bg-stone-50 transition-all font-medium flex items-center justify-center gap-2"
                >
                  <Plus className="w-5 h-5" />
                  Add Follow-up Step
                </button>
              </div>
            )}

            {currentStep === 3 && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                  <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-8">
                    <div className="flex items-center justify-between mb-8">
                      <h2 className="text-xl font-semibold">Preview Outreach</h2>
                      <div className="flex items-center gap-4">
                        <span className="text-sm text-stone-500">Recipient 1 of {leads.length}</span>
                        <div className="flex items-center gap-2">
                          <button className="p-2 hover:bg-stone-100 rounded-xl"><ChevronLeft className="w-4 h-4" /></button>
                          <button className="p-2 hover:bg-stone-100 rounded-xl"><ChevronRight className="w-4 h-4" /></button>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="p-6 bg-stone-50 rounded-2xl border border-stone-100">
                        <div className="flex items-center gap-4 mb-4 pb-4 border-b border-stone-200">
                          <div className="w-10 h-10 bg-stone-900 text-white rounded-full flex items-center justify-center font-bold">TN</div>
                          <div>
                            <p className="text-sm font-semibold text-stone-900">Thomas Nebo</p>
                            <p className="text-xs text-stone-500">tnebo@clarkhill.com</p>
                          </div>
                        </div>
                        <div className="space-y-4">
                          <p className="text-sm font-bold text-stone-400 uppercase tracking-widest">Subject: {emailSteps[0].subject || '(No Subject)'}</p>
                          <div className="text-stone-700 whitespace-pre-wrap font-sans leading-relaxed">
                            {emailSteps[0].body || '(No Body Content)'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-6">
                    <h3 className="font-semibold text-stone-900 mb-4">Enriched Data</h3>
                    <div className="space-y-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-stone-100 rounded-2xl flex items-center justify-center">
                          <Globe className="w-6 h-6 text-stone-400" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-stone-900">Clark Hill Law</p>
                          <p className="text-xs text-stone-500">clarkhill.com</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-3 bg-stone-50 rounded-xl">
                          <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-1">Industry</p>
                          <p className="text-xs font-semibold text-stone-900">Law Practice</p>
                        </div>
                        <div className="p-3 bg-stone-50 rounded-xl">
                          <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-1">Size</p>
                          <p className="text-xs font-semibold text-stone-900">1001-5000</p>
                        </div>
                      </div>
                      <div className="p-4 bg-green-50 rounded-2xl border border-green-100">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-green-700 uppercase tracking-widest">Confidence</span>
                          <span className="text-xs font-bold text-green-700">78%</span>
                        </div>
                        <div className="w-full h-1.5 bg-green-200 rounded-full overflow-hidden">
                          <div className="w-[78%] h-full bg-green-600" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {currentStep === 4 && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                  <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-8 space-y-8">
                    <section className="space-y-4">
                      <h3 className="text-lg font-semibold">Sending Engine</h3>
                      <div className="space-y-3">
                        <label className="text-sm font-medium text-stone-700">Select Sender Accounts</label>
                        <div className="p-4 border border-stone-200 rounded-2xl flex items-center justify-between hover:border-stone-900 transition-colors cursor-pointer">
                          <div className="flex items-center gap-3">
                            <Mail className="w-5 h-5 text-stone-400" />
                            <span className="text-sm font-medium">ZakariaeMenaouar@gmail.com</span>
                          </div>
                          <div className="w-5 h-5 rounded-full border-2 border-stone-900 flex items-center justify-center">
                            <div className="w-2.5 h-2.5 bg-stone-900 rounded-full" />
                          </div>
                        </div>
                      </div>
                    </section>

                    <section className="space-y-4">
                      <h3 className="text-lg font-semibold">Tracking & Compliance</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 border border-stone-200 rounded-2xl flex items-center justify-between">
                          <span className="text-sm font-medium">Track Email Opens</span>
                          <div className="w-10 h-5 bg-stone-900 rounded-full p-0.5 cursor-pointer">
                            <div className="w-4 h-4 bg-white rounded-full ml-auto" />
                          </div>
                        </div>
                        <div className="p-4 border border-stone-200 rounded-2xl flex items-center justify-between">
                          <span className="text-sm font-medium">Track Link Clicks</span>
                          <div className="w-10 h-5 bg-stone-900 rounded-full p-0.5 cursor-pointer">
                            <div className="w-4 h-4 bg-white rounded-full ml-auto" />
                          </div>
                        </div>
                      </div>
                    </section>

                    <section className="space-y-4">
                      <h3 className="text-lg font-semibold">Sending Window</h3>
                      <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Start Time</label>
                          <input type="time" defaultValue="09:00" className="w-full p-3 bg-stone-50 border-stone-200 rounded-xl" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-semibold text-stone-500 uppercase tracking-wider">End Time</label>
                          <input type="time" defaultValue="17:00" className="w-full p-3 bg-stone-50 border-stone-200 rounded-xl" />
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
                          <button 
                            key={day}
                            className={cn(
                              "px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all",
                              ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(day)
                                ? "bg-stone-900 text-white"
                                : "bg-stone-100 text-stone-400"
                            )}
                          >
                            {day}
                          </button>
                        ))}
                      </div>
                    </section>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="bg-stone-50 rounded-3xl p-6 border border-stone-200">
                    <h3 className="font-semibold text-stone-900 mb-4">Summary</h3>
                    <div className="space-y-4">
                      <div className="flex justify-between text-sm">
                        <span className="text-stone-500">Recipients</span>
                        <span className="font-semibold">{leads.length}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-stone-500">Total Steps</span>
                        <span className="font-semibold">{emailSteps.length}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-stone-500">Estimated Duration</span>
                        <span className="font-semibold">~{emailSteps.length * 3} days</span>
                      </div>
                      <div className="pt-4 border-t border-stone-200">
                        <div className="flex items-center gap-2 text-xs text-stone-500">
                          <Calendar className="w-3 h-3" />
                          Sends Mon-Fri, 9am-5pm
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer Navigation */}
      <footer className="fixed bottom-0 left-64 right-0 bg-white border-t border-stone-200 p-4 z-10">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <button 
            onClick={handleBack}
            disabled={currentStep === 1}
            className="px-6 py-2 text-sm font-medium text-stone-600 hover:bg-stone-50 rounded-xl transition-colors disabled:opacity-0"
          >
            Back
          </button>
          <div className="flex items-center gap-2">
            {STEPS.map(s => (
              <div key={s.id} className={cn("w-1.5 h-1.5 rounded-full", currentStep === s.id ? "bg-stone-900" : "bg-stone-200")} />
            ))}
          </div>
          <button 
            onClick={handleNext}
            disabled={currentStep === 4}
            className="px-8 py-2 bg-stone-900 text-white rounded-xl text-sm font-medium hover:bg-stone-800 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            Next Step
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </footer>
    </div>
  );
}
