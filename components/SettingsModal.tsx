import React, { useState } from 'react';
import { Settings } from '../types';
import { Settings as SettingsIcon, X, Save, Server, Key, Code2, Copy, Check, AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  settings: Settings;
  onSave: (settings: Settings) => void;
}

export const SettingsModal: React.FC<Props> = ({ isOpen, onClose, settings, onSave }) => {
  const [localSettings, setLocalSettings] = useState<Settings>(settings);
  const [activeTab, setActiveTab] = useState<'config' | 'code'>('config');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  // Đoạn code snippet mới khớp với Code.gs người dùng cung cấp
  const gasCodeSnippet = `// === COPY ĐOẠN NÀY THAY THẾ CHO HÀM DOPOST CŨ CỦA BẠN ===

function _jsonOutput(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doOptions(e) {
  return _jsonOutput({ ok: true });
}

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var payload;

    try {
      payload = JSON.parse(raw);
    } catch (err) {
      return _jsonOutput({ success: false, error: 'INVALID_JSON: ' + err.message });
    }

    // Xử lý action mặc định là 'ocr'
    var action = payload.action || 'ocr';
    
    if (action === 'ocr') {
      var base64Data = payload.base64Data;
      var fileName = payload.fileName || 'input.pdf';
      var useGemini = !!payload.useGemini;
      
      if (!base64Data) throw new Error('Thiếu tham số base64Data');

      // (Giả sử bạn đã có hàm processPdfOcr như code cũ)
      var ocrResult = useGemini
        ? processPdfOcrWithGemini(base64Data, fileName)
        : processPdfOcr(base64Data, fileName);

      return _jsonOutput({
        success: true,
        action: 'ocr',
        ocrResult: ocrResult
      });
    }
    
    // ... các action khác ...
    
    return _jsonOutput({ success: false, error: 'UNKNOWN_ACTION' });

  } catch (err) {
    return _jsonOutput({ success: false, error: 'SERVER_ERROR: ' + err.message });
  }
}`;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(gasCodeSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-primary-900/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in duration-200 border border-gray-100 flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-5 border-b border-gray-100 bg-gray-50/50">
          <h3 className="font-bold text-gray-800 flex items-center gap-2 text-lg">
            <div className="p-1.5 bg-white rounded-lg shadow-sm border border-gray-200">
                <SettingsIcon className="w-5 h-5 text-primary-600" />
            </div>
            Cấu hình Hệ thống
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors p-1 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100 px-6">
            <button 
                onClick={() => setActiveTab('config')}
                className={`py-3 px-4 text-sm font-medium border-b-2 transition-colors ${activeTab === 'config' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
                Cài đặt API
            </button>
            <button 
                onClick={() => setActiveTab('code')}
                className={`py-3 px-4 text-sm font-medium border-b-2 transition-colors ${activeTab === 'code' ? 'border-primary-500 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
                Sửa lỗi Backend
            </button>
        </div>
        
        <div className="p-6 space-y-5 overflow-y-auto">
          {activeTab === 'config' ? (
              <div className="space-y-5">
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <Server className="w-4 h-4 text-primary-500" />
                    OCR Endpoint URL
                    </label>
                    <input
                    type="text"
                    value={localSettings.gasEndpoint}
                    onChange={(e) => setLocalSettings(prev => ({ ...prev, gasEndpoint: e.target.value }))}
                    placeholder="https://script.google.com/macros/s/.../exec"
                    className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all text-sm bg-gray-50 focus:bg-white font-mono"
                    />
                    <p className="text-xs text-gray-500 mt-2 ml-1">
                    Link Web App đã được cấu hình mặc định. Chỉ thay đổi nếu bạn Deploy bản mới có ID khác.
                    </p>
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <Key className="w-4 h-4 text-gold-500" />
                    Gemini API Key (Cho tính năng AI Premium)
                    </label>
                    <input
                    type="password"
                    value={localSettings.geminiApiKey}
                    onChange={(e) => setLocalSettings(prev => ({ ...prev, geminiApiKey: e.target.value }))}
                    placeholder="AIzaSy..."
                    className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-gold-400 focus:border-gold-400 outline-none transition-all text-sm bg-gray-50 focus:bg-white font-mono"
                    />
                    <p className="text-xs text-gray-500 mt-2 ml-1">
                    Nhập Key để mở khóa tính năng sửa lỗi chính tả bằng Gemini AI tại Client.
                    </p>
                </div>
              </div>
          ) : (
              <div className="space-y-6">
                  <div className="bg-red-50 border border-red-200 p-4 rounded-xl text-sm text-red-800 flex gap-3">
                      <AlertTriangle className="w-5 h-5 shrink-0 text-red-600 mt-0.5" />
                      <div>
                          <p className="font-bold mb-1">Cấu trúc Code.gs mới</p>
                          <ul className="list-disc pl-4 space-y-1 text-red-700/90">
                            <li>Nếu bạn đã copy code mới vào GAS, hãy đảm bảo đã <strong>Deploy New Version</strong>.</li>
                            <li>Nếu chưa, dưới đây là logic <code>doPost</code> tương thích:</li>
                          </ul>
                      </div>
                  </div>

                  <div className="space-y-2">
                    <div className="relative">
                        <div className="absolute top-2 right-2">
                            <button 
                              onClick={handleCopyCode}
                              className="bg-white/90 hover:bg-white text-gray-700 border border-gray-200 px-3 py-1.5 rounded-lg text-xs font-medium shadow-sm flex items-center gap-1.5 transition-all"
                            >
                                {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                                {copied ? 'Đã copy' : 'Copy Code'}
                            </button>
                        </div>
                        <pre className="bg-gray-900 text-gray-100 p-4 rounded-xl text-xs font-mono overflow-x-auto leading-relaxed border border-gray-700 h-64">
                            {gasCodeSnippet}
                        </pre>
                    </div>
                  </div>
              </div>
          )}
        </div>

        <div className="p-5 border-t border-gray-100 flex justify-end gap-3 bg-gray-50/50">
          <button
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
          >
            Đóng
          </button>
          {activeTab === 'config' && (
            <button
                onClick={() => {
                onSave(localSettings);
                onClose();
                }}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-xl shadow-lg shadow-primary-500/20 flex items-center gap-2 transition-all hover:translate-y-[-1px]"
            >
                <Save className="w-4 h-4" />
                Lưu Cấu hình
            </button>
          )}
        </div>
      </div>
    </div>
  );
};