/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw, Smartphone, ShieldAlert, CheckCircle2 } from 'lucide-react';

interface OrientationData {
  beta: number | null;
  gamma: number | null;
}

export default function App() {
  const [orientation, setOrientation] = useState<OrientationData>({ beta: 0, gamma: 0 });
  const [calibration, setCalibration] = useState<OrientationData>({ beta: 0, gamma: 0 });
  const [permissionStatus, setPermissionStatus] = useState<'prompt' | 'granted' | 'denied'>('prompt');
  const [isSupported, setIsSupported] = useState<boolean>(true);

  const handleOrientation = useCallback((event: DeviceOrientationEvent) => {
    setOrientation({
      beta: event.beta,
      gamma: event.gamma,
    });
  }, []);

  const requestPermission = async () => {
    // Check if DeviceOrientationEvent.requestPermission exists (iOS 13+)
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      try {
        const permission = await (DeviceOrientationEvent as any).requestPermission();
        setPermissionStatus(permission);
        if (permission === 'granted') {
          window.addEventListener('deviceorientation', handleOrientation);
        }
      } catch (error) {
        console.error('Error requesting orientation permission:', error);
        setPermissionStatus('denied');
      }
    } else {
      // For non-iOS or older versions, just try to add the listener
      window.addEventListener('deviceorientation', handleOrientation);
      setPermissionStatus('granted');
    }
  };

  useEffect(() => {
    if (!window.DeviceOrientationEvent) {
      setIsSupported(false);
      return;
    }

    // Check if we can just start listening (Android/Desktop)
    if (typeof (DeviceOrientationEvent as any).requestPermission !== 'function') {
      window.addEventListener('deviceorientation', handleOrientation);
      setPermissionStatus('granted');
    }

    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, [handleOrientation]);

  const calibrate = () => {
    setCalibration({
      beta: orientation.beta || 0,
      gamma: orientation.gamma || 0,
    });
  };

  const resetCalibration = () => {
    setCalibration({ beta: 0, gamma: 0 });
  };

  // Calculate relative angles
  const relativeBeta = (orientation.beta || 0) - (calibration.beta || 0);
  const relativeGamma = (orientation.gamma || 0) - (calibration.gamma || 0);

  // Clamp values for the bubble display (max 45 degrees for visual range)
  const bubbleX = Math.max(-1, Math.min(1, relativeGamma / 45)) * 100;
  const bubbleY = Math.max(-1, Math.min(1, relativeBeta / 45)) * 100;

  // Check if it's "level" (within 0.5 degrees)
  const isLevel = Math.abs(relativeBeta) < 0.5 && Math.abs(relativeGamma) < 0.5;

  if (!isSupported) {
    return (
      <div className="min-h-screen bg-[#f5f5f5] flex flex-col items-center justify-center p-6 text-center font-sans">
        <ShieldAlert className="w-16 h-16 text-red-500 mb-4" />
        <h1 className="text-2xl font-semibold text-zinc-900 mb-2">Not Supported</h1>
        <p className="text-zinc-500 max-w-xs">
          Your device or browser does not support orientation sensors. Please try on a mobile device.
        </p>
      </div>
    );
  }

  if (permissionStatus === 'prompt') {
    return (
      <div className="min-h-screen bg-[#f5f5f5] flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="w-24 h-24 bg-white rounded-3xl shadow-sm flex items-center justify-center mb-8">
          <Smartphone className="w-12 h-12 text-zinc-400" />
        </div>
        <h1 className="text-3xl font-light tracking-tight text-zinc-900 mb-4">Bubble Level</h1>
        <p className="text-zinc-500 mb-8 max-w-xs leading-relaxed">
          We need access to your device's motion sensors to measure levels and angles.
        </p>
        <button
          onClick={requestPermission}
          className="px-8 py-4 bg-zinc-900 text-white rounded-full font-medium shadow-lg hover:bg-zinc-800 transition-all active:scale-95"
        >
          Enable Sensors
        </button>
      </div>
    );
  }

  if (permissionStatus === 'denied') {
    return (
      <div className="min-h-screen bg-[#f5f5f5] flex flex-col items-center justify-center p-6 text-center font-sans">
        <ShieldAlert className="w-16 h-16 text-amber-500 mb-4" />
        <h1 className="text-2xl font-semibold text-zinc-900 mb-2">Permission Denied</h1>
        <p className="text-zinc-500 max-w-xs">
          Sensor access was denied. Please enable motion sensors in your browser settings and refresh.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-zinc-900 font-sans flex flex-col items-center justify-between py-12 px-6 overflow-hidden">
      {/* Header */}
      <div className="w-full max-w-md flex justify-between items-center">
        <div>
          <h1 className="text-xl font-medium tracking-tight">Level</h1>
          <p className="text-xs text-zinc-400 uppercase tracking-widest mt-1">Digital Precision</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={calibrate}
            className="p-3 bg-white rounded-full shadow-sm hover:shadow-md transition-shadow active:scale-90"
            title="Calibrate"
          >
            <CheckCircle2 className="w-5 h-5 text-zinc-600" />
          </button>
          <button
            onClick={resetCalibration}
            className="p-3 bg-white rounded-full shadow-sm hover:shadow-md transition-shadow active:scale-90"
            title="Reset"
          >
            <RotateCcw className="w-5 h-5 text-zinc-600" />
          </button>
        </div>
      </div>

      {/* Main Level Display */}
      <div className="relative flex flex-col items-center justify-center w-full max-w-md aspect-square">
        {/* Outer Ring */}
        <div className="absolute inset-0 border-[1px] border-zinc-200 rounded-full" />
        
        {/* Crosshair Lines */}
        <div className="absolute w-full h-[1px] bg-zinc-200 top-1/2 -translate-y-1/2" />
        <div className="absolute h-full w-[1px] bg-zinc-200 left-1/2 -translate-x-1/2" />

        {/* Target Circle */}
        <div className={`absolute w-24 h-24 border-2 rounded-full transition-colors duration-500 ${isLevel ? 'border-emerald-500 bg-emerald-50/30' : 'border-zinc-300'}`} />

        {/* The Bubble */}
        <motion.div
          animate={{
            x: bubbleX,
            y: bubbleY,
          }}
          transition={{ type: 'spring', damping: 20, stiffness: 150, mass: 0.5 }}
          className={`w-12 h-12 rounded-full shadow-xl flex items-center justify-center transition-colors duration-300 ${isLevel ? 'bg-emerald-500' : 'bg-zinc-900'}`}
        >
          <div className="w-2 h-2 bg-white/30 rounded-full" />
        </motion.div>

        {/* Angle Readouts */}
        <div className="absolute bottom-[-80px] flex gap-12 text-center">
          <div>
            <span className="block text-3xl font-light tabular-nums">
              {Math.abs(relativeGamma).toFixed(1)}°
            </span>
            <span className="text-[10px] text-zinc-400 uppercase tracking-tighter">Horizontal</span>
          </div>
          <div>
            <span className="block text-3xl font-light tabular-nums">
              {Math.abs(relativeBeta).toFixed(1)}°
            </span>
            <span className="text-[10px] text-zinc-400 uppercase tracking-tighter">Vertical</span>
          </div>
        </div>
      </div>

      {/* Status Bar */}
      <div className="w-full max-w-md mt-24">
        <div className="flex justify-between items-end mb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${isLevel ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-300'}`} />
              <span className="text-xs font-medium uppercase tracking-wider">
                {isLevel ? 'Level' : 'Adjusting'}
              </span>
            </div>
            <p className="text-[10px] text-zinc-400">
              {calibration.beta !== 0 || calibration.gamma !== 0 ? 'Custom Calibration Active' : 'Factory Calibration'}
            </p>
          </div>
          <div className="text-right">
            <span className="text-4xl font-extralight tracking-tighter">
              {Math.sqrt(relativeBeta ** 2 + relativeGamma ** 2).toFixed(1)}°
            </span>
            <p className="text-[10px] text-zinc-400 uppercase tracking-widest">Total Deviation</p>
          </div>
        </div>
        
        {/* Progress Bar Visualizer */}
        <div className="h-1 w-full bg-zinc-200 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.max(0, 100 - Math.sqrt(relativeBeta ** 2 + relativeGamma ** 2) * 2)}%` }}
            className={`h-full transition-colors duration-500 ${isLevel ? 'bg-emerald-500' : 'bg-zinc-900'}`}
          />
        </div>
      </div>

      {/* Footer Instructions */}
      <p className="text-[10px] text-zinc-400 max-w-[200px] text-center leading-relaxed">
        Place your device flat on a surface for best results. Use the check icon to set a relative zero.
      </p>
    </div>
  );
}
