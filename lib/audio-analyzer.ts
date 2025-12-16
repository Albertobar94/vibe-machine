export type CueType = "intro" | "break" | "buildup" | "drop" | "outro" | "quiet" | "loud";

export interface CuePoint {
  time: number;
  type: CueType;
  intensity: number; // 0-1
  label: string;
  color: string;
}

export interface WaveformData {
  peaks: number[]; // Normalized peak values for waveform display
  duration: number;
  cuePoints: CuePoint[];
  sampleRate: number;
  frequencyData?: FrequencyBand[]; // Frequency analysis for coloring
}

export interface FrequencyBand {
  bass: number;    // 0-250 Hz
  midLow: number;  // 250-500 Hz
  mid: number;     // 500-2000 Hz
  midHigh: number; // 2000-4000 Hz
  high: number;    // 4000+ Hz
}

const CUE_COLORS: Record<CueType, string> = {
  intro: "#22c55e",    // Green
  break: "#3b82f6",    // Blue
  buildup: "#f97316",  // Orange
  drop: "#ef4444",     // Red
  outro: "#8b5cf6",    // Purple
  quiet: "#06b6d4",    // Cyan
  loud: "#eab308",     // Yellow
};

// Analyze audio to get waveform data and cue points
export async function analyzeAudio(audioElement: HTMLAudioElement): Promise<WaveformData | null> {
  return new Promise((resolve) => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const src = audioElement.src;
      
      fetch(src)
        .then(response => response.arrayBuffer())
        .then(arrayBuffer => audioContext.decodeAudioData(arrayBuffer))
        .then(audioBuffer => {
          const waveformData = processAudioBuffer(audioBuffer);
          audioContext.close();
          resolve(waveformData);
        })
        .catch(error => {
          console.error("Audio analysis error:", error);
          resolve(null);
        });
    } catch (error) {
      console.error("Audio analyzer error:", error);
      resolve(null);
    }
  });
}

function processAudioBuffer(audioBuffer: AudioBuffer): WaveformData {
  const channelData = audioBuffer.getChannelData(0);
  const sampleRate = audioBuffer.sampleRate;
  const duration = audioBuffer.duration;
  
  // Calculate RMS and peak values for analysis chunks (50ms)
  const analysisChunkSize = Math.floor(sampleRate * 0.05);
  const numAnalysisChunks = Math.ceil(channelData.length / analysisChunkSize);
  const rmsValues: number[] = [];
  const transientValues: number[] = [];
  
  let prevRms = 0;
  
  for (let i = 0; i < numAnalysisChunks; i++) {
    const start = i * analysisChunkSize;
    const end = Math.min(start + analysisChunkSize, channelData.length);
    
    let sumSquares = 0;
    let maxAbs = 0;
    
    for (let j = start; j < end; j++) {
      const sample = channelData[j];
      sumSquares += sample * sample;
      maxAbs = Math.max(maxAbs, Math.abs(sample));
    }
    
    const rms = Math.sqrt(sumSquares / (end - start));
    rmsValues.push(rms);
    
    // Detect transients (sudden changes in energy)
    const transient = Math.abs(rms - prevRms) / (prevRms + 0.001);
    transientValues.push(transient);
    prevRms = rms;
  }
  
  // Normalize RMS values
  const maxRms = Math.max(...rmsValues);
  const normalizedRms = rmsValues.map(v => v / (maxRms || 1));
  
  // Generate peaks for waveform display (higher resolution for visual)
  const peakCount = 200;
  const samplesPerPeak = Math.floor(channelData.length / peakCount);
  const peaks: number[] = [];
  
  for (let i = 0; i < peakCount; i++) {
    const start = i * samplesPerPeak;
    const end = Math.min(start + samplesPerPeak, channelData.length);
    let maxPeak = 0;
    
    for (let j = start; j < end; j++) {
      maxPeak = Math.max(maxPeak, Math.abs(channelData[j]));
    }
    
    peaks.push(maxPeak);
  }
  
  // Normalize peaks
  const maxPeak = Math.max(...peaks);
  const normalizedPeaks = peaks.map(p => p / (maxPeak || 1));
  
  // Analyze frequency content for waveform coloring
  const frequencyData = analyzeFrequencyContent(audioBuffer, peakCount);
  
  // Find intelligent cue points based on dance music arrangement
  const cuePoints = findDanceMusicCues(normalizedRms, transientValues, duration);
  
  return {
    peaks: normalizedPeaks,
    duration,
    cuePoints,
    sampleRate,
    frequencyData,
  };
}

function analyzeFrequencyContent(audioBuffer: AudioBuffer, segmentCount: number): FrequencyBand[] {
  const channelData = audioBuffer.getChannelData(0);
  const sampleRate = audioBuffer.sampleRate;
  const samplesPerSegment = Math.floor(channelData.length / segmentCount);
  const frequencyBands: FrequencyBand[] = [];
  
  // Use simpler approach: analyze energy in different frequency ranges
  // by looking at sample variance in different scales
  // This is much faster than FFT and gives good approximation
  
  for (let i = 0; i < segmentCount; i++) {
    const start = i * samplesPerSegment;
    const end = Math.min(start + samplesPerSegment, channelData.length);
    const segmentLength = end - start;
    
    if (segmentLength < 100) {
      // Too short, use neutral values
      frequencyBands.push({
        bass: 0.2,
        midLow: 0.2,
        mid: 0.2,
        midHigh: 0.2,
        high: 0.2,
      });
      continue;
    }
    
    // Calculate RMS energy (represents overall loudness)
    let rmsEnergy = 0;
    for (let j = start; j < end; j++) {
      rmsEnergy += channelData[j] * channelData[j];
    }
    rmsEnergy = Math.sqrt(rmsEnergy / segmentLength);
    
    // Estimate frequency content by analyzing zero-crossing rate and energy distribution
    let zeroCrossings = 0;
    let highFreqEnergy = 0;
    let lowFreqEnergy = 0;
    
    for (let j = start + 1; j < end; j++) {
      // Count zero crossings (high frequency indicator)
      if ((channelData[j] >= 0 && channelData[j - 1] < 0) ||
          (channelData[j] < 0 && channelData[j - 1] >= 0)) {
        zeroCrossings++;
      }
      
      // High frequency energy (rapid changes)
      const diff = Math.abs(channelData[j] - channelData[j - 1]);
      highFreqEnergy += diff * diff;
      
      // Low frequency energy (slow changes, use every 8th sample)
      if (j % 8 === 0 && j >= start + 8) {
        const slowDiff = Math.abs(channelData[j] - channelData[j - 8]);
        lowFreqEnergy += slowDiff * slowDiff;
      }
    }
    
    highFreqEnergy = Math.sqrt(highFreqEnergy / segmentLength);
    lowFreqEnergy = Math.sqrt(lowFreqEnergy / (segmentLength / 8));
    
    // Zero crossing rate normalized
    const zcr = zeroCrossings / segmentLength;
    
    // Estimate frequency bands based on these metrics
    // Low ZCR + high low-freq energy = bass
    // Medium ZCR = mids
    // High ZCR + high high-freq energy = highs
    
    const zcrNorm = Math.min(1, zcr * sampleRate / 1000); // Normalize ZCR
    
    let bass = lowFreqEnergy * (1 - zcrNorm) * rmsEnergy;
    let midLow = rmsEnergy * (1 - Math.abs(zcrNorm - 0.3)) * 0.5;
    let mid = rmsEnergy * (1 - Math.abs(zcrNorm - 0.5)) * 0.8;
    let midHigh = rmsEnergy * (1 - Math.abs(zcrNorm - 0.7)) * 0.5;
    let high = highFreqEnergy * zcrNorm * rmsEnergy;
    
    // Normalize
    const total = bass + midLow + mid + midHigh + high + 0.0001;
    
    frequencyBands.push({
      bass: bass / total,
      midLow: midLow / total,
      mid: mid / total,
      midHigh: midHigh / total,
      high: high / total,
    });
  }
  
  return frequencyBands;
}

function findDanceMusicCues(
  rmsValues: number[],
  transientValues: number[],
  duration: number
): CuePoint[] {
  const cuePoints: CuePoint[] = [];
  const timePerChunk = duration / rmsValues.length;
  
  // Calculate statistics
  const avgRms = rmsValues.reduce((a, b) => a + b, 0) / rmsValues.length;
  const stdRms = Math.sqrt(
    rmsValues.reduce((acc, val) => acc + Math.pow(val - avgRms, 2), 0) / rmsValues.length
  );
  
  const avgTransient = transientValues.reduce((a, b) => a + b, 0) / transientValues.length;
  const stdTransient = Math.sqrt(
    transientValues.reduce((acc, val) => acc + Math.pow(val - avgTransient, 2), 0) / transientValues.length
  );
  
  // Thresholds
  const loudThreshold = avgRms + stdRms * 0.5;
  const quietThreshold = avgRms - stdRms * 0.5;
  const transientThreshold = avgTransient + stdTransient * 2;
  
  // Minimum distance from start and end (8 bars at 128 BPM = ~15 seconds)
  const minStartDistance = Math.min(15, duration * 0.05);
  const minEndDistance = Math.min(20, duration * 0.08);
  
  // Find sections (smoothed over ~2 seconds)
  const smoothingWindow = Math.floor(2 / timePerChunk);
  const smoothedRms = smoothArray(rmsValues, smoothingWindow);
  
  // Detect arrangement sections
  const sections = detectSections(smoothedRms, timePerChunk, duration);
  
  // Intro is always at 00:00
      cuePoints.push({
    time: 0,
        type: "intro",
        intensity: 0.3,
        label: "Intro",
        color: CUE_COLORS.intro,
      });
  
  // Find drops (transition from low to high energy with transients)
  // Prioritize drops in typical DJ track positions
  const dropsFound: number[] = [];
  
  for (let i = 1; i < sections.length; i++) {
    const prevSection = sections[i - 1];
    const currentSection = sections[i];
    
    if (prevSection.type === "low" && currentSection.type === "high") {
      const dropTime = currentSection.start;
      
      // Skip if too close to start or end
      if (dropTime < 20 || dropTime > duration - minEndDistance) continue;
      
      // Check for transient peak near this transition
      const transientIndex = Math.floor(dropTime / timePerChunk);
      const nearbyTransients = transientValues.slice(
        Math.max(0, transientIndex - 5),
        Math.min(transientValues.length, transientIndex + 5)
      );
      const hasStrongTransient = nearbyTransients.some(t => t > transientThreshold);
      
      if (hasStrongTransient) {
        dropsFound.push(dropTime);
      }
    }
  }
  
  // Ensure first drop is around 30s-60s if possible
  const firstDropTarget = dropsFound.find(t => t >= 30 && t <= 75);
  if (firstDropTarget) {
    cuePoints.push({
      time: firstDropTarget,
          type: "drop",
      intensity: 0.9,
      label: "Drop 1",
      color: CUE_COLORS.drop,
    });
  } else if (dropsFound.length > 0 && dropsFound[0] >= 20) {
    cuePoints.push({
      time: dropsFound[0],
      type: "drop",
      intensity: 0.9,
      label: "Drop 1",
      color: CUE_COLORS.drop,
    });
  }
  
  // Add remaining drops
  let dropCount = 2;
  for (const dropTime of dropsFound) {
    if (dropTime === firstDropTarget || (dropsFound[0] && dropTime === dropsFound[0])) continue;
    
    // Ensure minimum distance from previous cues
    const tooClose = cuePoints.some(c => Math.abs(c.time - dropTime) < 15);
    if (tooClose) continue;
    
    cuePoints.push({
      time: dropTime,
      type: "drop",
      intensity: 0.9,
      label: `Drop ${dropCount}`,
          color: CUE_COLORS.drop,
        });
    dropCount++;
    
    if (dropCount > 3) break; // Max 3 drops
  }
  
  // Find breakdowns (transition from high to low energy)
  for (let i = 1; i < sections.length; i++) {
    const prevSection = sections[i - 1];
    const currentSection = sections[i];
    
    if (prevSection.type === "high" && currentSection.type === "low") {
      const breakTime = currentSection.start;
      
      // Skip if too close to start or end
      if (breakTime < minStartDistance || breakTime > duration - minEndDistance) continue;
      
      cuePoints.push({
        time: breakTime,
        type: "break",
        intensity: 1 - currentSection.avgEnergy,
        label: "Break",
        color: CUE_COLORS.break,
      });
    }
  }
  
  // Find buildups (gradual energy increase before drops)
  for (let i = 0; i < cuePoints.length; i++) {
    const cue = cuePoints[i];
    if (cue.type === "drop") {
      // Look back for buildup start (8-16 bars, ~4-8 seconds at 128 BPM)
      const buildupDuration = Math.min(8, cue.time - minStartDistance);
      if (buildupDuration >= 4) {
        const buildupStart = cue.time - buildupDuration;
        
        // Check if there isn't already a cue nearby
        const hasCueNearby = cuePoints.some(
          c => Math.abs(c.time - buildupStart) < 3 && c.type !== "drop"
        );
        
        if (!hasCueNearby) {
          cuePoints.push({
            time: buildupStart,
            type: "buildup",
            intensity: 0.6,
            label: "Build",
            color: CUE_COLORS.buildup,
          });
        }
      }
    }
  }
  
  // Outro detection (last low-energy section)
  if (sections.length > 0) {
    const lastSection = sections[sections.length - 1];
    if (lastSection.type === "low" && lastSection.start > duration * 0.75) {
      const outroTime = Math.max(lastSection.start, duration - minEndDistance - 5);
      if (outroTime > duration - minEndDistance) {
        // Don't add outro cue too close to end
      } else {
        cuePoints.push({
          time: outroTime,
          type: "outro",
          intensity: 0.3,
          label: "Outro",
          color: CUE_COLORS.outro,
        });
      }
    }
  }
  
  // If we have very few cues, add some based on pure loudness peaks
  if (cuePoints.length < 3) {
    // Find the loudest moments
    const loudMoments = findLoudestMoments(smoothedRms, timePerChunk, loudThreshold, 3);
    
    for (const moment of loudMoments) {
      if (moment.time < minStartDistance || moment.time > duration - minEndDistance) continue;
      
      // Check if there isn't already a cue nearby
      const hasCueNearby = cuePoints.some(c => Math.abs(c.time - moment.time) < 8);
      
      if (!hasCueNearby) {
        cuePoints.push({
          time: moment.time,
          type: "loud",
          intensity: moment.intensity,
          label: "Peak",
          color: CUE_COLORS.loud,
        });
      }
    }
  }
  
  // Sort by time
  cuePoints.sort((a, b) => a.time - b.time);
  
  // Remove cues that are too close together (minimum 5 seconds apart)
  const minGap = 5;
  const filteredCues: CuePoint[] = [];
  
  for (const cue of cuePoints) {
    const lastCue = filteredCues[filteredCues.length - 1];
    if (!lastCue || cue.time - lastCue.time >= minGap) {
      filteredCues.push(cue);
    } else if (cue.type === "drop" && lastCue.type !== "drop") {
      // Drops take priority
      filteredCues[filteredCues.length - 1] = cue;
    }
  }
  
  // Limit to 8 cues maximum (Rekordbox style)
  return filteredCues.slice(0, 8);
}

interface Section {
  start: number;
  end: number;
  type: "high" | "low" | "mid";
  avgEnergy: number;
}

function detectSections(
  smoothedRms: number[],
  timePerChunk: number,
  duration: number
): Section[] {
  const sections: Section[] = [];
  const avgRms = smoothedRms.reduce((a, b) => a + b, 0) / smoothedRms.length;
  
  // Minimum section length (~4 bars at 128 BPM = ~8 seconds)
  const minSectionLength = Math.max(4, duration * 0.02);
  const minChunks = Math.floor(minSectionLength / timePerChunk);
  
  let sectionStart = 0;
  let currentType: "high" | "low" | "mid" = smoothedRms[0] > avgRms * 1.1 ? "high" : 
                                             smoothedRms[0] < avgRms * 0.9 ? "low" : "mid";
  let sectionSum = smoothedRms[0];
  let sectionCount = 1;
  
  for (let i = 1; i < smoothedRms.length; i++) {
    const value = smoothedRms[i];
    const newType: "high" | "low" | "mid" = value > avgRms * 1.1 ? "high" : 
                                            value < avgRms * 0.9 ? "low" : "mid";
    
    if (newType !== currentType && sectionCount >= minChunks) {
      sections.push({
        start: sectionStart * timePerChunk,
        end: i * timePerChunk,
        type: currentType,
        avgEnergy: sectionSum / sectionCount,
      });
      
      sectionStart = i;
      currentType = newType;
      sectionSum = value;
      sectionCount = 1;
    } else {
      sectionSum += value;
      sectionCount++;
    }
  }
  
  // Add final section
  if (sectionCount >= minChunks) {
    sections.push({
      start: sectionStart * timePerChunk,
      end: duration,
      type: currentType,
      avgEnergy: sectionSum / sectionCount,
    });
  }
  
  return sections;
}

function smoothArray(arr: number[], windowSize: number): number[] {
  const result: number[] = [];
  const halfWindow = Math.floor(windowSize / 2);
  
  for (let i = 0; i < arr.length; i++) {
    const start = Math.max(0, i - halfWindow);
    const end = Math.min(arr.length, i + halfWindow + 1);
    let sum = 0;
    
    for (let j = start; j < end; j++) {
      sum += arr[j];
    }
    
    result.push(sum / (end - start));
  }
  
  return result;
}

interface LoudMoment {
  time: number;
  intensity: number;
}

function findLoudestMoments(
  smoothedRms: number[],
  timePerChunk: number,
  threshold: number,
  count: number
): LoudMoment[] {
  const moments: LoudMoment[] = [];
  
  // Find local maxima above threshold
  for (let i = 2; i < smoothedRms.length - 2; i++) {
    const value = smoothedRms[i];
    
    if (value > threshold &&
        value > smoothedRms[i - 1] &&
        value > smoothedRms[i + 1] &&
        value > smoothedRms[i - 2] &&
        value > smoothedRms[i + 2]) {
      moments.push({
        time: i * timePerChunk,
        intensity: value,
      });
    }
  }
  
  // Sort by intensity and take top N
  moments.sort((a, b) => b.intensity - a.intensity);
  return moments.slice(0, count);
}

export function formatTime(seconds: number): string {
  if (!isFinite(seconds) || isNaN(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}
