// src/pages/admin/AdminReportDetail.tsx

import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import apiFetch from '@/services/apiService';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, User, Calendar, FileText, LoaderCircle, AlertTriangle, Download } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { SpiderChart } from '@/components/ui/SpiderChart';
import { Bar, BarChart, XAxis, YAxis, Tooltip, ResponsiveContainer, Pie, PieChart, Cell, Line, LineChart, Legend } from 'recharts';

// کامپوننت چیدمان PDF که در مرحله قبل ساختیم
import { ReportPDFLayout } from '@/components/pdf/ReportPDFLayout'; 
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// --- Type Definitions ---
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
    communication_style?: { question_ratio: string | number; statement_ratio: string | number; };
    confidence_level?: { score: string | number; };
    action_orientation?: { action_words: string | number; passive_words: string | number; };
    problem_solving_approach?: { analytical: string | number; creative: string | number; collaborative: string | number; };
  };
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];
const toNum = (val: any): number => Number(val) || 0;

const AdminReportDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [report, setReport] = useState<ReportDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pdfPrintRef = useRef<HTMLDivElement>(null); // Ref برای کامپوننت PDF

  useEffect(() => {
    if (!id || isNaN(Number(id))) {
      toast.error('شناسه گزارش معتبر نیست.');
      navigate('/admin/reports');
      return;
    }
    const fetchReportDetail = async () => {
      try {
        const response = await apiFetch(`admin/reports/${id}`);
        if (response.success && response.data) {
          setReport(response.data);
        } else { throw new Error(response.message || 'جزئیات گزارش یافت نشد.'); }
      } catch (err: any) {
        setError(err.message);
        toast.error(`خطا: ${err.message}`);
      } finally { setIsLoading(false); }
    };
    fetchReportDetail();
  }, [id, navigate]);

  const handleDownloadPDF = async () => {
    const input = pdfPrintRef.current;
    if (!input || !report) return;

    setIsDownloading(true);
    toast.info("در حال ساخت فایل PDF، لطفاً شکیبا باشید...");

    try {
        const canvas = await html2canvas(input, {
            scale: 2, 
            useCORS: true,
            backgroundColor: '#ffffff',
        });
        const imgData = canvas.toDataURL('image/png');
        
        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'px',
            format: 'a4'
        });

        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        const ratio = canvasWidth / pdfWidth;
        const imgHeight = canvasHeight / ratio;
        
        let heightLeft = imgHeight;
        let position = 0;

        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
        heightLeft -= pdfHeight;

        while (heightLeft > 0) {
            position = heightLeft - imgHeight;
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
            heightLeft -= pdfHeight;
        }
        
        pdf.save(`Report-${report.username}-${report.id}.pdf`);
        toast.success("فایل PDF با موفقیت ساخته شد.");

    } catch (e) {
        toast.error("خطا در ساخت فایل PDF.");
        console.error(e);
    } finally {
        setIsDownloading(false);
    }
  };

  if (isLoading) return <div className="flex justify-center items-center h-full p-10"><LoaderCircle className="animate-spin h-10 w-10 text-primary" /></div>;
  if (error || !report) return <div className="text-center p-8"><AlertTriangle className="mx-auto h-12 w-12 text-destructive" /><p className="mt-4 text-destructive font-semibold">خطا در دریافت گزارش: {error}</p></div>;

  const { analysis } = report;
  const chartData = analysis.factor_scores?.map(item => ({ subject: item.factor, score: toNum(item.score), fullMark: toNum(item.maxScore) })) || [];
  const sentimentData = analysis.sentiment_analysis ? Object.entries(analysis.sentiment_analysis).map(([name, value]) => ({ name, value: toNum(value) })) : [];
  const problemSolvingData = analysis.problem_solving_approach ? Object.entries(analysis.problem_solving_approach).map(([name, value]) => ({ name, value: toNum(value) })) : [];
  const keywordData = analysis.keyword_analysis?.map(item => ({ ...item, mentions: toNum(item.mentions) })) || [];
  const verbosityData = analysis.verbosity_trend?.map(item => ({ ...item, word_count: toNum(item.word_count) })) || [];
  const actionData = analysis.action_orientation ? [{ name: 'مقایسه', action_words: toNum(analysis.action_orientation.action_words), passive_words: toNum(analysis.action_orientation.passive_words) }] : [];


  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">جزئیات گزارش: {report.firstName} {report.lastName}</h1>
        <div className="flex gap-2">
            <Button onClick={handleDownloadPDF} disabled={isDownloading}>
                {isDownloading ? <LoaderCircle className="ml-2 h-4 w-4 animate-spin" /> : <Download className="ml-2 h-4 w-4" />}
                دانلود PDF
            </Button>
            <Button variant="outline" onClick={() => navigate('/admin/reports')}><ArrowRight className="ml-2 h-4 w-4" />بازگشت</Button>
        </div>
      </div>

      {/* کامپوننت لایه PDF در پس‌زمینه و به صورت پنهان رندر می‌شود */}
      <div style={{ position: 'absolute', left: '-9999px', top: 0, zIndex: -1 }}>
          {report && <ReportPDFLayout report={report} ref={pdfPrintRef} />}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card><CardHeader><CardTitle className="text-sm">کاربر</CardTitle></CardHeader><CardContent><p className="font-bold">{report.username}</p><p className="text-xs text-muted-foreground">{report.email}</p></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm">پرسشنامه</CardTitle></CardHeader><CardContent className="font-bold">{report.questionnaire_title}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm">تاریخ تکمیل</CardTitle></CardHeader><CardContent className="font-bold">{report.completed_at ? new Date(report.completed_at).toLocaleDateString('fa-IR') : 'نامشخص'}</CardContent></Card>
        <Card className="bg-primary text-primary-foreground"><CardHeader><CardTitle className="text-sm">امتیاز کل</CardTitle></CardHeader><CardContent className="text-3xl font-bold">{toNum(analysis.score)} / {report.max_score || 100}</CardContent></Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Card className="lg:col-span-2"><CardHeader><CardTitle>نمودار شایستگی‌ها</CardTitle></CardHeader><CardContent className="h-[350px]">{chartData.length > 0 ? <SpiderChart data={chartData} /> : <p className="text-center text-muted-foreground pt-16">داده‌ای برای نمودار وجود ندارد.</p>}</CardContent></Card>
        <Card className="lg:col-span-3"><CardHeader><CardTitle>تحلیل کلی</CardTitle></CardHeader><CardContent><div className="prose prose-sm dark:prose-invert max-w-none"><ReactMarkdown>{analysis.report || "تحلیل متنی ثبت نشده است."}</ReactMarkdown></div></CardContent></Card>
      </div>

      <h2 className="text-2xl font-bold pt-4">تحلیل‌های تکمیلی</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card><CardHeader><CardTitle>۱. تحلیل احساسات</CardTitle></CardHeader><CardContent className="h-64"><ResponsiveContainer><PieChart>{sentimentData.length > 0 && <Pie data={sentimentData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} fill="#8884d8" label>{sentimentData.map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}</Pie>}<Tooltip /><Legend /></PieChart></ResponsiveContainer></CardContent></Card>
        <Card><CardHeader><CardTitle>۲. تحلیل کلمات کلیدی</CardTitle></CardHeader><CardContent className="h-64"><ResponsiveContainer><BarChart data={keywordData} layout="vertical"><XAxis type="number" /><YAxis type="category" dataKey="keyword" width={80} tick={{ fontSize: 12 }} /><Tooltip cursor={{ fill: '#f5f5f5' }} /><Bar dataKey="mentions" fill="#82ca9d" /></BarChart></ResponsiveContainer></CardContent></Card>
        <Card><CardHeader><CardTitle>۳. روند پرحرفی (تعداد کلمات)</CardTitle></CardHeader><CardContent className="h-64"><ResponsiveContainer><LineChart data={verbosityData}><XAxis dataKey="turn" label={{ value: "نوبت پاسخ", position: 'insideBottom', offset: -5 }} /><YAxis /><Tooltip /><Line type="monotone" dataKey="word_count" stroke="#ffc658" strokeWidth={2} /></LineChart></ResponsiveContainer></CardContent></Card>
        <Card><CardHeader><CardTitle>۴. جهت‌گیری کنش‌محور</CardTitle></CardHeader><CardContent className="h-64"><ResponsiveContainer><BarChart data={actionData}><XAxis dataKey="name" /><YAxis /><Tooltip /><Legend /><Bar dataKey="action_words" fill="#8884d8" name="کلمات کنش‌محور" /><Bar dataKey="passive_words" fill="#82ca9d" name="کلمات انفعالی" /></BarChart></ResponsiveContainer></CardContent></Card>
        <Card><CardHeader><CardTitle>۵. رویکرد حل مسئله</CardTitle></CardHeader><CardContent className="h-64"><ResponsiveContainer><PieChart>{problemSolvingData.length > 0 && <Pie data={problemSolvingData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={80} fill="#8884d8" paddingAngle={5} label>{problemSolvingData.map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}</Pie>}<Tooltip /><Legend /></PieChart></ResponsiveContainer></CardContent></Card>
        <Card className="text-center flex flex-col justify-center"><CardHeader><CardTitle>۶. سطح اطمینان</CardTitle></CardHeader><CardContent><p className="text-6xl font-bold text-primary">{toNum(analysis.confidence_level?.score)}<span className="text-xl"> / 10</span></p></CardContent></Card>
      </div>
    </div>
  );
};

export default AdminReportDetail;
