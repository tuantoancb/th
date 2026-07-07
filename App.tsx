import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileText,
  ArrowRight,
  Wand2,
  Download,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Image as ImageIcon,
  FileDown,
  Loader2,
  Zap,
  Server,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { OCRResult, AppState } from './types';
import { uploadToGAS } from './services/ocrService';
import { GeminiService } from './services/geminiService';
import { GeminiOcrTab } from './GeminiOcrTab';

// ============================================================================
// CONFIG: Google Apps Script Endpoint
const DEPLOYED_GAS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbyrnvMFG1XnIRxVHEOmxVM3-BBLvyE1oGDsstkK2Bw5vvW_N3Xqr2jvtd89WuDs_kpf/exec';
// ============================================================================

type MainTab = 'gas' | 'gemini';

const App: React.FC = () => {
  // ── Tab state ─────────────────────────────────────────────────────────────
  const [mainTab, setMainTab] = useState<MainTab>('gas');

  // ── GAS OCR tab state ─────────────────────────────────────────────────────
  const [state, setState] = useState<AppState>(AppState.IDLE);
  const [file, setFile] = useState<File | null>(null);
  const [ocrResult, setOcrResult] = useState<OCRResult | null>(null);
  const [correctedText, setCorrectedText] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  const geminiServiceRef = useRef<GeminiService>(
    new GeminiService(process.env.API_KEY || '')
  );

  // ── GAS OCR handlers ──────────────────────────────────────────────────────
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setState(AppState.IDLE);
      setOcrResult(null);
      setCorrectedText('');
      setErrorMsg('');
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setState(AppState.UPLOADING_OCR);
    setErrorMsg('');
    try {
      const result = await uploadToGAS(file, DEPLOYED_GAS_SCRIPT_URL);
      setOcrResult(result);
      setState(AppState.OCR_COMPLETE);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Lỗi khi kết nối tới máy chủ OCR.');
      setState(AppState.ERROR);
    }
  };

  const handleCorrection = async () => {
    if (!ocrResult?.allMarkdownDataUri) return;
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      setErrorMsg(
        'Chưa tìm thấy Gemini API Key. Vui lòng thêm API_KEY vào biến môi trường.'
      );
      return;
    }
    setState(AppState.CORRECTING);
    setCorrectedText('');
    try {
      geminiServiceRef.current.updateKey(apiKey);
      const finalRestoredText = await geminiServiceRef.current.correctTextStream(
        ocrResult.allMarkdownDataUri,
        (chunk) => setCorrectedText((prev) => prev + chunk)
      );
      setCorrectedText(finalRestoredText);
      setState(AppState.OCR_COMPLETE);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Lỗi khi xử lý AI.');
      setState(AppState.ERROR);
    }
  };

  const handleDownloadMarkdown = () => {
    const textToSave = correctedText || ocrResult?.allMarkdownDataUri || '';
    if (!textToSave) return;
    const blob = new Blob([textToSave], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (file?.name.replace('.pdf', '') || 'document') + '_converted.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportWord = () => {
    const textToSave = correctedText || ocrResult?.allMarkdownDataUri || '';
    if (!textToSave) return;
    let htmlContent = '';
    try {
      if (window.marked?.parse) {
        htmlContent = window.marked.parse(textToSave);
      } else {
        alert('Thư viện marked chưa được tải. Vui lòng refresh trang.');
        return;
      }
    } catch (e) {
      alert('Lỗi khi chuyển đổi Markdown sang HTML');
      return;
    }
    const wordTemplate = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>Export Document</title>
        <style>
          body { font-family: 'Times New Roman', serif; line-height: 1.5; font-size: 12pt; }
          table { border-collapse: collapse; width: 100%; margin-bottom: 1em; }
          td, th { border: 1px solid #000; padding: 6px 8px; vertical-align: top; }
          th { background-color: #f2f2f2; font-weight: bold; }
          img { max-width: 100%; height: auto; display: block; margin: 10px 0; }
          pre, code { font-family: 'Courier New', monospace; background-color: #f5f5f5; padding: 2px 4px; }
          pre { padding: 10px; white-space: pre-wrap; }
          h1, h2, h3, h4, h5, h6 { margin-top: 1em; margin-bottom: 0.5em; font-weight: bold; }
        </style>
      </head>
      <body>${htmlContent}</body>
      </html>`;
    const blob = new Blob(['\ufeff', wordTemplate], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (file?.name.replace('.pdf', '') || 'document') + '_export.doc';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const currentDisplayMarkdown = correctedText || ocrResult?.allMarkdownDataUri || '';
  const isCorrecting = state === AppState.CORRECTING;
  const isProcessingOCR = state === AppState.UPLOADING_OCR;

  return (
    <div className="min-h-screen bg-primary-50 text-slate-800 font-sans selection:bg-primary-200">
      {/* ── HEADER ─────────────────────────────────────────────────────────── */}
      <header className="bg-white border-b border-primary-100 sticky top-0 z-40 shadow-sm backdrop-blur-md bg-white/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary-500/30">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary-700 to-primary-500">
                Smart OCR & Fixer
              </h1>
              <p className="text-xs text-slate-500 font-medium tracking-wide">
                AI-POWERED PDF CONVERTER
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* ── TAB SWITCHER ────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-slate-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-1 py-2">
            <button
              onClick={() => setMainTab('gas')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                mainTab === 'gas'
                  ? 'bg-primary-600 text-white shadow-md shadow-primary-500/25'
                  : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Server className="w-4 h-4" />
              GAS OCR
              <span
                className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                  mainTab === 'gas'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                Google Script
              </span>
            </button>

            <button
              onClick={() => setMainTab('gemini')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                mainTab === 'gemini'
                  ? 'bg-orange-600 text-white shadow-md shadow-orange-500/25'
                  : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Zap className="w-4 h-4" />
              Gemini Direct OCR
              <span
                className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                  mainTab === 'gemini'
                    ? 'bg-white/20 text-white'
                    : 'bg-orange-100 text-orange-600'
                }`}
              >
                Vision AI
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ── MAIN CONTENT ────────────────────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* ── GEMINI DIRECT TAB ──────────────────────────────────────────────── */}
        {mainTab === 'gemini' && <GeminiOcrTab />}

        {/* ── GAS OCR TAB ────────────────────────────────────────────────────── */}
        {mainTab === 'gas' && (
          <>
            {/* Error */}
            {errorMsg && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div className="text-sm text-red-700 font-medium">{errorMsg}</div>
              </div>
            )}

            {/* Upload section */}
            {!ocrResult && !isProcessingOCR && (
              <div className="max-w-2xl mx-auto mt-10">
                <div className="bg-white rounded-3xl shadow-xl shadow-primary-900/5 border border-primary-100 overflow-hidden">
                  <div className="p-8 md:p-12 text-center">
                    <div className="w-20 h-20 bg-primary-50 rounded-full flex items-center justify-center mx-auto mb-6 relative group">
                      <div className="absolute inset-0 bg-primary-200 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 scale-110 blur-xl" />
                      <UploadCloud className="w-10 h-10 text-primary-600 relative z-10" />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-800 mb-3">
                      Tải lên tài liệu PDF
                    </h2>
                    <p className="text-slate-500 mb-8 max-w-md mx-auto">
                      Hỗ trợ nhận diện tiếng Việt chính xác, giữ nguyên định dạng bảng biểu
                      và hình ảnh.
                    </p>
                    <div className="relative">
                      <input
                        type="file"
                        accept=".pdf"
                        onChange={handleFileChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                      />
                      <div className="flex items-center justify-center gap-3 mx-auto px-8 py-4 bg-primary-600 hover:bg-primary-700 text-white font-semibold rounded-xl transition-all shadow-lg shadow-primary-500/30 transform hover:scale-[1.02] active:scale-[0.98]">
                        <span>Chọn file PDF</span>
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                    {file && (
                      <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-primary-50 text-primary-700 rounded-lg text-sm font-medium border border-primary-100">
                        <CheckCircle2 className="w-4 h-4" />
                        {file.name}
                      </div>
                    )}
                  </div>
                  {file && (
                    <div className="bg-primary-50/50 p-6 border-t border-primary-100 flex justify-center">
                      <button
                        onClick={handleUpload}
                        className="w-full sm:w-auto px-8 py-3 bg-gradient-to-r from-slate-800 to-slate-700 hover:from-slate-700 hover:to-slate-600 text-white font-semibold rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
                      >
                        <Wand2 className="w-4 h-4" />
                        Bắt đầu Xử lý OCR
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
                  {[
                    { icon: FileText, title: 'OCR Thông minh', desc: 'Giữ nguyên layout & Table' },
                    { icon: ImageIcon, title: 'Trích xuất Ảnh', desc: 'Lấy ảnh gốc chất lượng cao' },
                    { icon: Sparkles, title: 'AI Sửa lỗi', desc: 'Chuẩn hóa chính tả tiếng Việt' },
                  ].map((item, idx) => (
                    <div key={idx} className="p-4 rounded-2xl bg-white/60 border border-white shadow-sm">
                      <item.icon className="w-8 h-8 text-primary-500 mx-auto mb-3" />
                      <h3 className="font-semibold text-slate-800 mb-1">{item.title}</h3>
                      <p className="text-xs text-slate-500">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Loading */}
            {isProcessingOCR && (
              <div className="flex flex-col items-center justify-center py-20 animate-in fade-in duration-500">
                <div className="relative w-20 h-20 mb-8">
                  <div className="absolute inset-0 border-4 border-primary-100 rounded-full" />
                  <div className="absolute inset-0 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
                  <FileText className="absolute inset-0 m-auto w-8 h-8 text-primary-600 animate-pulse" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">
                  Đang xử lý tài liệu...
                </h3>
                <p className="text-slate-500 max-w-sm text-center">
                  Hệ thống đang thực hiện OCR và tái tạo cấu trúc văn bản. Quá trình này có
                  thể mất từ 30-60 giây.
                </p>
              </div>
            )}

            {/* Result section */}
            {(ocrResult || isCorrecting) && !isProcessingOCR && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                {/* Toolbar */}
                <div className="bg-white rounded-2xl shadow-sm border border-primary-100 p-4 mb-6 flex flex-col md:flex-row items-center justify-between gap-4 sticky top-20 z-30">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-100 text-green-600 rounded-lg flex items-center justify-center">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800">Xử lý hoàn tất</h3>
                      <p className="text-xs text-slate-500">
                        {ocrResult?.pageCount} trang · {ocrResult?.totalImages} hình ảnh ·{' '}
                        {ocrResult?.totalChars.toLocaleString()} ký tự
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap justify-end">
                    {!correctedText && !isCorrecting && (
                      <button
                        onClick={handleCorrection}
                        className="px-4 py-2 bg-gradient-to-r from-yellow-400 to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 text-white font-semibold rounded-lg shadow-md shadow-yellow-500/20 flex items-center gap-2 transition-all"
                      >
                        <Sparkles className="w-4 h-4" />
                        Sửa lỗi bằng Gemini AI
                      </button>
                    )}
                    {isCorrecting && (
                      <div className="px-4 py-2 bg-yellow-50 text-yellow-700 font-medium rounded-lg flex items-center gap-2 border border-yellow-200">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Đang sửa lỗi...
                      </div>
                    )}
                    <div className="h-8 w-px bg-slate-200 mx-2 hidden md:block" />
                    <button
                      onClick={handleDownloadMarkdown}
                      className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium rounded-lg flex items-center gap-2 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      Tải Markdown
                    </button>
                    <button
                      onClick={handleExportWord}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-md shadow-blue-500/20 flex items-center gap-2 transition-all"
                    >
                      <FileDown className="w-4 h-4" />
                      Xuất Word (.doc)
                    </button>
                  </div>
                </div>

                {/* Preview */}
                <div className="bg-white rounded-2xl shadow-sm border border-primary-100 overflow-hidden min-h-[600px] flex flex-col">
                  <div className="px-6 py-4 border-b border-primary-100 bg-primary-50/30 flex justify-between items-center">
                    <span className="font-semibold text-slate-700 flex items-center gap-2">
                      {correctedText ? (
                        <>
                          <Sparkles className="w-4 h-4 text-yellow-500" />
                          Kết quả đã sửa lỗi (AI)
                        </>
                      ) : (
                        <>
                          <FileText className="w-4 h-4 text-primary-500" />
                          Kết quả OCR gốc
                        </>
                      )}
                    </span>
                    {correctedText && (
                      <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded font-medium">
                        Đã tối ưu hóa
                      </span>
                    )}
                  </div>
                  <div className="flex-1 p-8 overflow-auto max-h-[800px] bg-white markdown-body">
                    <article className="prose prose-slate max-w-none prose-img:rounded-xl prose-img:shadow-lg prose-headings:text-primary-800 prose-a:text-primary-600">
                      <ReactMarkdown>{currentDisplayMarkdown}</ReactMarkdown>
                    </article>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default App;
