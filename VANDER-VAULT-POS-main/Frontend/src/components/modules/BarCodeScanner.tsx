import { useEffect, useRef, useState } from 'react';
import { useZxing } from 'react-zxing';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/app/components/ui/dialog';
// import { Input } from '@/app/components/ui/input';
// import { Button } from '@/app/components/ui/button';
import { Loader2, AlertCircle, RotateCcw } from 'lucide-react';

import React from 'react';
import { BrowserMultiFormatReader, IScannerControls } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';

import { Input } from '@/app/components/ui/input';
import { Button } from '@/app/components/ui/button';
import {  CheckCircle2 } from 'lucide-react';

// Suppress the annoying RSS warning from @zxing/library
if (typeof console !== 'undefined') {
  const _w = console.warn.bind(console);
  console.warn = (...a: any[]) => {
    if (typeof a[0] === 'string' && a[0].includes('RSS Expanded reader IS NOT ready')) return;
    _w(...a);
  };
}

interface Props {
  open: boolean;
  onClose: () => void;
  onDetected: (code: string) => void;
}

type ScanState = 'starting' | 'scanning' | 'detected' | 'error';

// OPTIMIZATION 1: Explicit configuration options for tighter barcode formats
const HINTS = new Map<DecodeHintType, any>([
  [DecodeHintType.TRY_HARDER, true],
  [DecodeHintType.ASSUME_CODE_39_CHECK_DIGIT, false],
  [DecodeHintType.POSSIBLE_FORMATS, [
    BarcodeFormat.EAN_8,   // Placed first to prioritize short retail codes
    BarcodeFormat.EAN_13,
    BarcodeFormat.UPC_A,
    BarcodeFormat.UPC_E,
    BarcodeFormat.CODE_128,
    BarcodeFormat.CODE_39,
    BarcodeFormat.QR_CODE,
  ]],
]);

export const BarcodeScannerDialog: React.FC<Props> = ({ open, onClose, onDetected }) => {
  const [scanState, setScanState] = useState<ScanState>('starting');
  const [errorMsg, setErrorMsg] = useState('');
  const [lastCode, setLastCode] = useState('');
  const [manualInput, setManualInput] = useState('');

  const videoRef = useRef<HTMLVideoElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const onDetectedRef = useRef(onDetected);
  const cooldownRef = useRef(false);
  const mountedRef = useRef(false);

  useEffect(() => { onDetectedRef.current = onDetected; }, [onDetected]);

  // Reusable stream-start function to eliminate duplicate logic blocks
  const startScanning = async () => {
    if (!mountedRef.current || !videoRef.current) return;
    
    // OPTIMIZATION 2: Lower delay between scan attempts gives more frames to catch short barcodes
    const reader = new BrowserMultiFormatReader(HINTS, {
      delayBetweenScanAttempts: 100, 
    });

    try {
      const controls = await reader.decodeFromConstraints(
        {
          video: {
            facingMode: { ideal: 'environment' },
            // OPTIMIZATION 3: High resolution is vital for thin 1D barcode lines
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            // @ts-ignore - native focus mode injection if supported by browser/hardware
            advanced: [{ focusMode: 'continuous' }]
          },
        },
        videoRef.current,
        (result, err) => {
          if (!mountedRef.current || cooldownRef.current) return;

          if (result) {
            const code = result.getText();
            cooldownRef.current = true;
            setScanState('detected');
            setLastCode(code);
            onDetectedRef.current(code);
            
            setTimeout(() => {
              if (mountedRef.current) {
                cooldownRef.current = false;
                setScanState('scanning');
                setLastCode('');
              }
            }, 2000);
            return;
          }

          if (err && !err.message?.includes('No MultiFormat Readers')) {
            const msg = err.message ?? '';
            const fatal =
              msg.includes('NotAllowedError') ||
              msg.includes('NotFoundError') ||
              msg.includes('NotReadableError') ||
              msg.includes('OverconstrainedError');
            if (fatal) {
              setScanState('error');
              setErrorMsg('Camera access denied or unavailable.');
            }
          }
        },
      );

      if (mountedRef.current) {
        controlsRef.current = controls;
        setScanState('scanning');
        setTimeout(() => inputRef.current?.focus(), 200);
      } else {
        controls.stop();
      }
    } catch (e: any) {
      if (!mountedRef.current) return;
      const msg: string = e?.message ?? String(e);
      console.error('Scanner start failed:', msg);
      setScanState('error');
      setErrorMsg(
        msg.includes('NotAllowed')
          ? 'Camera permission denied. Allow camera access and try again.'
          : msg.includes('NotFound')
            ? 'No camera found on this device.'
            : 'Camera unavailable — use manual entry below.',
      );
    }
  };

  useEffect(() => {
    if (!open) {
      controlsRef.current?.stop();
      controlsRef.current = null;
      mountedRef.current = false;
      cooldownRef.current = false;
      setScanState('starting');
      setErrorMsg('');
      setLastCode('');
      return;
    }

    mountedRef.current = true;
    const raf = requestAnimationFrame(startScanning);

    return () => {
      cancelAnimationFrame(raf);
      mountedRef.current = false;
      controlsRef.current?.stop();
      controlsRef.current = null;
    };
  }, [open]);

  const handleRetry = () => {
    controlsRef.current?.stop();
    controlsRef.current = null;
    cooldownRef.current = false;
    setLastCode('');
    setErrorMsg('');
    setScanState('starting');
    startScanning();
  };

  const handleManualSubmit = () => {
    const val = manualInput.trim();
    if (!val) return;
    onDetectedRef.current(val);
    setManualInput('');
  };

  const handleClose = () => {
    controlsRef.current?.stop();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Scan Barcode / SKU</DialogTitle>
          <DialogDescription>
            Point barcode at camera. Supports EAN, UPC, Code 128, QR, DataMatrix and more.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {/* —— Camera view —— */}
          <div
            className="relative w-full overflow-hidden rounded-lg border border-slate-200 bg-black"
            style={{ aspectRatio: '4/3' }}
          >
            <video
              ref={videoRef}
              className="h-full w-full object-cover"
              playsInline
              muted
            />

            {/* Overlays */}
            {scanState === 'starting' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 gap-2">
                <Loader2 className="h-8 w-8 animate-spin text-white/70" />
                <p className="text-xs text-white/60">Starting camera…</p>
              </div>
            )}

            {scanState === 'error' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 gap-2 px-4 text-center">
                <AlertCircle className="h-8 w-8 text-red-400" />
                <p className="text-xs text-slate-300">{errorMsg}</p>
              </div>
            )}

            {(scanState === 'scanning' || scanState === 'detected') && (
              <>
                {/* OPTIMIZATION 4: Widened the targeting reticle aspect ratio to fully contain 1D lines */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div
                    className={`h-32 w-80 rounded border-2 transition-colors duration-300 ${
                      scanState === 'detected'
                        ? 'border-emerald-400 shadow-lg shadow-emerald-400/60'
                        : 'border-green-400 opacity-90'
                    }`}
                  />
                </div>

                {/* Top status bar */}
                <div className="pointer-events-none absolute top-2 left-2 right-2 flex items-center justify-between rounded bg-black/50 px-2 py-1 text-xs">
                  {scanState === 'detected' ? (
                    <span className="flex items-center gap-1 text-emerald-300 font-medium">
                      <CheckCircle2 className="h-3 w-3" /> Detected!
                    </span>
                  ) : (
                    <span className="text-green-300">Scanning…</span>
                  )}
                  <div className={`h-2 w-2 rounded-full ${scanState === 'detected' ? 'bg-emerald-400' : 'bg-green-400 animate-pulse'}`} />
                </div>

                {/* Bottom hint bar */}
                {scanState === 'scanning' && (
                  <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex flex-col items-center gap-0.5 rounded bg-black/60 px-2 py-1.5 text-center text-xs text-slate-300">
                    <span>Keep barcode inside the green box</span>
                    <span className="text-[10px] text-slate-400">Good lighting · 20–40 cm · hold steady</span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* —— Detected code feedback —— */}
          {lastCode && (
            <div className="flex items-center gap-2 rounded-md bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
              <span>Scanned: <span className="font-mono font-bold">{lastCode}</span></span>
            </div>
          )}

          {/* —— Manual entry —— */}
          <div>
            <label htmlFor="barcode-manual" className="text-xs font-medium text-slate-600 mb-1.5 block">
              Manual Entry
            </label>
            <div className="flex gap-2">
              <Input
                id="barcode-manual"
                ref={inputRef}
                type="text"
                placeholder="Type or scan with USB scanner…"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleManualSubmit()}
                autoComplete="off"
                className="h-9 text-sm font-mono"
              />
              <Button
                type="button"
                size="sm"
                onClick={handleManualSubmit}
                disabled={!manualInput.trim()}
                className="shrink-0"
              >
                Add
              </Button>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">Works with USB/Bluetooth scanners too — just type and press Enter</p>
          </div>

          {/* —— Actions —— */}
          <div className="flex gap-2 border-t border-slate-100 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRetry}
              className="flex-1 text-xs"
              disabled={scanState === 'scanning'}
            >
              <RotateCcw className="mr-1 h-3 w-3" />
              {scanState === 'error' ? 'Retry Camera' : 'Try Again'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClose}
              className="flex-1 text-xs"
            >
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};