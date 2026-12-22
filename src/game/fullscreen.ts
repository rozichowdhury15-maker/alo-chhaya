import { useCallback, useEffect, useState } from 'react';
import { Language } from './types';

const FULLSCREEN_LABELS: Partial<Record<Language, { enter: string; exit: string }>> = {
  en: { enter: 'Enter Full Screen', exit: 'Exit Full Screen' },
  bn: { enter: 'পূর্ণ স্ক্রিন চালু করুন', exit: 'পূর্ণ স্ক্রিন বন্ধ করুন' },
  ar: { enter: 'ملء الشاشة', exit: 'إنهاء ملء الشاشة' },
  hi: { enter: 'फ़ुल स्क्रीन खोलें', exit: 'फ़ुल स्क्रीन बंद करें' },
  es: { enter: 'Pantalla completa', exit: 'Salir de pantalla completa' },
  fr: { enter: 'Plein écran', exit: 'Quitter le plein écran' },
  de: { enter: 'Vollbild', exit: 'Vollbild beenden' },
  pt: { enter: 'Tela cheia', exit: 'Sair da tela cheia' },
  ru: { enter: 'Полный экран', exit: 'Выйти из полноэкранного режима' },
  ja: { enter: '全画面表示', exit: '全画面を終了' },
  ko: { enter: '전체 화면', exit: '전체 화면 종료' },
  zh: { enter: '全屏模式', exit: '退出全屏' },
  'zh-TW': { enter: '全螢幕模式', exit: '退出全螢幕' },
  it: { enter: 'Schermo intero', exit: 'Esci da schermo intero' },
  tr: { enter: 'Tam ekran', exit: 'Tam ekrandan çık' },
  ur: { enter: 'مکمل اسکرین', exit: 'مکمل اسکرین بند کریں' },
  fa: { enter: 'تمام‌صفحه', exit: 'خروج از تمام‌صفحه' },
  id: { enter: 'Layar penuh', exit: 'Keluar layar penuh' },
  vi: { enter: 'Toàn màn hình', exit: 'Thoát toàn màn hình' },
  th: { enter: 'เต็มหน้าจอ', exit: 'ออกจากเต็มหน้าจอ' },
};

export function getFullscreenLabel(lang: Language, isFullscreen: boolean): string {
  const pair = FULLSCREEN_LABELS[lang] ?? FULLSCREEN_LABELS.en!;
  return isFullscreen ? pair.exit : pair.enter;
}

const ZOOM_LABELS: Partial<Record<Language, { zoomIn: string; zoomOut: string; fit: string }>> = {
  en: { zoomIn: 'Zoom In', zoomOut: 'Zoom Out', fit: 'Fit' },
  bn: { zoomIn: 'বড় করুন', zoomOut: 'ছোট করুন', fit: 'ফিট' },
  ar: { zoomIn: 'تكبير', zoomOut: 'تصغير', fit: 'ملاءمة' },
  hi: { zoomIn: 'ज़ूम इन', zoomOut: 'ज़ूम आउट', fit: 'फ़िट' },
  es: { zoomIn: 'Acercar', zoomOut: 'Alejar', fit: 'Ajustar' },
  fr: { zoomIn: 'Zoom avant', zoomOut: 'Zoom arrière', fit: 'Ajuster' },
  de: { zoomIn: 'Vergrößern', zoomOut: 'Verkleinern', fit: 'Anpassen' },
  pt: { zoomIn: 'Ampliar', zoomOut: 'Reduzir', fit: 'Ajustar' },
  ru: { zoomIn: 'Приблизить', zoomOut: 'Отдалить', fit: 'Авто' },
  ja: { zoomIn: '拡大', zoomOut: '縮小', fit: 'フィット' },
  ko: { zoomIn: '확대', zoomOut: '축소', fit: '맞춤' },
  zh: { zoomIn: '放大', zoomOut: '缩小', fit: '适应' },
  'zh-TW': { zoomIn: '放大', zoomOut: '縮小', fit: '適應' },
  it: { zoomIn: 'Ingrandisci', zoomOut: 'Riduci', fit: 'Adatta' },
  tr: { zoomIn: 'Yakınlaştır', zoomOut: 'Uzaklaştır', fit: 'Sığdır' },
  ur: { zoomIn: 'زوم ان', zoomOut: 'زوم آؤٹ', fit: 'فٹ' },
  fa: { zoomIn: 'بزرگ‌نمایی', zoomOut: 'کوچک‌نمایی', fit: 'اندازه' },
  id: { zoomIn: 'Perbesar', zoomOut: 'Perkecil', fit: 'Pas' },
  vi: { zoomIn: 'Phóng to', zoomOut: 'Thu nhỏ', fit: 'Vừa' },
  th: { zoomIn: 'ซูมเข้า', zoomOut: 'ซูมออก', fit: 'พอดี' },
};

export function getZoomLabels(lang: Language): { zoomIn: string; zoomOut: string; fit: string } {
  return ZOOM_LABELS[lang] ?? ZOOM_LABELS.en!;
}

export function canUseFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  return Boolean(
    document.fullscreenEnabled ||
      typeof el.requestFullscreen === 'function' ||
      typeof el.webkitRequestFullscreen === 'function'
  );
}

export function useFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    const doc = document as Document & { webkitFullscreenElement?: Element | null };
    return Boolean(document.fullscreenElement || doc.webkitFullscreenElement);
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const sync = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(document.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync as EventListener);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync as EventListener);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (typeof document === 'undefined') return;
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    try {
      if (document.fullscreenElement || doc.webkitFullscreenElement) {
        if (typeof document.exitFullscreen === 'function') {
          await document.exitFullscreen();
        } else if (typeof doc.webkitExitFullscreen === 'function') {
          await doc.webkitExitFullscreen();
        }
      } else {
        if (typeof root.requestFullscreen === 'function') {
          await root.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
        } else if (typeof root.webkitRequestFullscreen === 'function') {
          await root.webkitRequestFullscreen();
        }
      }
    } catch {
      // Ignore fullscreen denials inside restricted iframes or browsers
    }
  }, []);

  return { isFullscreen, toggleFullscreen, supported: canUseFullscreen() };
}
