export interface OCRImage {
  id: string;
  caption: string;
  mime: string;
  base64: string;
  dataUri: string;
}

export interface OCRPage {
  pageNumber: number;
  text: string;
  markdown: string;
  markdownDataUri: string;
  images: OCRImage[];
  charCount: number;
}

export interface OCRResult {
  success: boolean;
  pages: OCRPage[];
  pageCount: number;
  pagesWithText: number;
  totalChars: number;
  totalImages: number;
  fileId?: string;
  fileName?: string;
  allMarkdownDataUri?: string;
  logs?: string[];
  processedAt?: string;
  error?: string;
}

export enum AppState {
  IDLE = 'IDLE',
  UPLOADING_OCR = 'UPLOADING_OCR',
  OCR_COMPLETE = 'OCR_COMPLETE',
  CORRECTING = 'CORRECTING',
  ERROR = 'ERROR'
}

export interface Settings {
  gasEndpoint: string;
  geminiApiKey: string;
}

// Khai báo global cho thư viện marked được import từ CDN
declare global {
  interface Window {
    marked: {
      parse: (text: string) => string;
    };
  }
}