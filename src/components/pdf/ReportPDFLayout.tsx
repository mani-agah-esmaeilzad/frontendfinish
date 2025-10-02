// src/components/pdf/ReportPDFLayout.tsx

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SpiderChart } from '@/components/ui/SpiderChart';
import ReactMarkdown from 'react-markdown';
import { Bar, BarChart, XAxis, YAxis, Tooltip, ResponsiveContainer, Pie, PieChart, Cell, Line, LineChart, Legend } from 'recharts';
import { Logo } from '@/components/ui/logo'; // فرض بر اینکه لوگو در این مسیر است

// این همان اینترفیس کامل گزارش است
interface ReportDetail {
    id: number;
    username: string;
    email: string;
    firstName: string;
    lastName: string;
    questionnaire_title: string;
    completed_at: string | null;
    max_score?: number;
    analysis: {
      score?: string | number;
      report?: string;
      factor_scores?: { factor: string; score: string | number; maxScore: string | number; }[];
      sentiment_analysis?: { positive: string | number; neutral: string | number; negative: string | number; };
      keyword_analysis?: { keyword: string; mentions: string | number; }[];
      verbosity_trend?: { turn: number; word_count: string | number; }[];
      confidence_level?: { score: string | number; };
      action_orientation?: { action_words: string | number; passive_words: string | number; };
      problem_solving_approach?: { analytical: string | number; creative: string | number; collaborative: string | number; };
    };
}

interface PDFLayoutProps {
  report: ReportDetail;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];
const toNum = (val: any): number => Number(val) || 0;

export const ReportPDFLayout = React.forwardRef<HTMLDivElement, PDFLayoutProps>(({ report }, ref) => {
    
    const { analysis } = report;
    const chartData = analysis.factor_scores?.map(item => ({ subject: item.factor, score: toNum(item.score), fullMark: toNum(item.maxScore) })) || [];
    const sentimentData = analysis.sentiment_analysis ? Object.entries(analysis.sentiment_analysis).map(([name, value]) => ({ name, value: toNum(value) })) : [];
    const verbosityData = analysis.verbosity_trend?.map(item => ({ ...item, word_count: toNum(item.word_count) })) || [];
    const actionData = analysis.action_orientation ? [{ name: 'مقایسه', action_words: toNum(analysis.action_orientation.action_words), passive_words: toNum(analysis.action_orientation.passive_words) }] : [];

    // این کامپوننت فقط برای رندر شدن در پس‌زمینه و تبدیل به عکس است
    return (
        <div ref={ref} style={{ width: '800px', padding: '40px', backgroundColor: 'white', color: 'black' }}>
            {/* --- صفحه اول --- */}
            <header className="flex justify-between items-center border-b-2 pb-4 border-gray-800">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">گزارش نهایی ارزیابی شایستگی</h1>
                    <p className="text-gray-600">{report.questionnaire_title}</p>
                </div>
                <Logo variant="large" />
            </header>
            
            <main className="py-8">
                <div className="grid grid-cols-3 gap-6 mb-8 text-sm">
                    <div className="bg-gray-100 p-4 rounded-md"><strong>کاربر:</strong> {report.firstName} {report.lastName} ({report.username})</div>
                    <div className="bg-gray-100 p-4 rounded-md"><strong>ایمیل:</strong> {report.email}</div>
                    <div className="bg-gray-100 p-4 rounded-md"><strong>تاریخ:</strong> {report.completed_at ? new Date(report.completed_at).toLocaleDateString('fa-IR') : ''}</div>
                </div>

                <div className="mb-8">
                    <h2 className="text-xl font-bold mb-2 border-b pb-2">مقدمه</h2>
                    <p className="text-sm leading-relaxed text-gray-700">
                        این گزارش بر اساس عملکرد شرکت‌کننده در یک مصاحبه شبیه‌سازی شده تهیه شده است. هدف این ارزیابی، سنجش شایستگی‌های رفتاری کلیدی از طریق تحلیل پاسخ‌ها در سناریوهای کاری واقعی است. نمودارها و تحلیل‌های زیر، خلاصه‌ای از مشاهدات ثبت‌شده در طول این فرآیند را ارائه می‌دهند.
                    </p>
                </div>

                <div className="grid grid-cols-5 gap-6">
                    <div className="col-span-2 space-y-4">
                        <h2 className="text-xl font-bold border-b pb-2">امتیاز کل</h2>
                        <div className="text-center p-4 rounded-lg bg-blue-50">
                            <p className="font-bold text-6xl text-blue-800">{toNum(analysis.score)}<span className="text-2xl font-medium text-gray-500"> / {report.max_score || 100}</span></p>
                        </div>
                        <h2 className="text-xl font-bold border-b pb-2 pt-4">نمودار شایستگی‌ها</h2>
                        <div className="w-full h-[300px]"><SpiderChart data={chartData} /></div>
                    </div>
                    <div className="col-span-3">
                        <h2 className="text-xl font-bold border-b pb-2">تحلیل کیفی عملکرد</h2>
                        <div className="prose prose-sm max-w-none mt-4"><ReactMarkdown>{analysis.report || ""}</ReactMarkdown></div>
                    </div>
                </div>

                {/* --- صفحه دوم --- */}
                <div style={{ pageBreakBefore: 'always' }} className="pt-10">
                    <h2 className="text-2xl font-bold border-b-2 pb-4 border-gray-800 mb-8">تحلیل‌های تکمیلی</h2>
                    <div className="grid grid-cols-2 gap-8">
                        <Card><CardHeader><CardTitle>۱. تحلیل احساسات</CardTitle></CardHeader><CardContent className="h-64"><ResponsiveContainer><PieChart>{sentimentData.length > 0 && <Pie data={sentimentData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>{sentimentData.map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}</Pie>}<Tooltip /><Legend /></PieChart></ResponsiveContainer></CardContent></Card>
                        <Card><CardHeader><CardTitle>۳. روند پرحرفی (کلمه در هر نوبت)</CardTitle></CardHeader><CardContent className="h-64"><ResponsiveContainer><LineChart data={verbosityData}><XAxis dataKey="turn" /><YAxis /><Tooltip /><Line type="monotone" dataKey="word_count" stroke="#ffc658" /></LineChart></ResponsiveContainer></CardContent></Card>
                        <Card><CardHeader><CardTitle>۴. جهت‌گیری کنش‌محور</CardTitle></CardHeader><CardContent className="h-64"><ResponsiveContainer><BarChart data={actionData}><XAxis dataKey="name" /><YAxis /><Tooltip /><Legend /><Bar dataKey="action_words" fill="#8884d8" name="کلمات کنش‌محور" /><Bar dataKey="passive_words" fill="#82ca9d" name="کلمات انفعالی" /></BarChart></ResponsiveContainer></CardContent></Card>
                        <Card className="text-center"><CardHeader><CardTitle>۶. سطح اطمینان</CardTitle></CardHeader><CardContent><p className="text-6xl font-bold text-blue-600">{toNum(analysis.confidence_level?.score)}<span className="text-xl"> / 10</span></p></CardContent></Card>
                    </div>
                </div>
            </main>
        </div>
    );
});
