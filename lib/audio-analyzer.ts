export interface CuePoint {
  time: number;
  type: "loud" | "quiet" | "drop" | "break";
  intensity: number; // 0-1
  label: string;
}

export interface WaveformData {
  peaks: number[];
  duration: number;
  cuePoints: CuePoint[];
}

// Analyze audio to get waveform data and cue points
export async function analyzeAudio(audioElement: HTMLAudioElement): Promise<WaveformData | null> {
  return new Promise((resolve) => {
    try {
      // Create audio context
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // We need to fetch the audio data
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
  const channelData = audioBuffer.getChannelData(0); // Get first channel
  const sampleRate = audioBuffer.sampleRate;
  const duration = audioBuffer.duration;
  
  // Calculate RMS values for chunks of audio
  const chunkSize = Math.floor(sampleRate / 10); // 100ms chunks
  const numChunks = Math.ceil(channelData.length / chunkSize);
  const rmsValues: number[] = [];
  
  for (let i = 0; i < numChunks; i++) {
    const start = i * chunkSize;
    const end = Math.min(start + chunkSize, channelData.length);
    let sumSquares = 0;
    
    for (let j = start; j < end; j++) {
      sumSquares += channelData[j] * channelData[j];
    }
    
    const rms = Math.sqrt(sumSquares / (end - start));
    rmsValues.push(rms);
  }
  
  // Normalize RMS values
  const maxRms = Math.max(...rmsValues);
  const normalizedRms = rmsValues.map(v => v / maxRms);
  
  // Generate peaks for waveform display (downsample to ~100 points)
  const peakCount = 100;
  const peaksPerSection = Math.ceil(normalizedRms.length / peakCount);
  const peaks: number[] = [];
  
  for (let i = 0; i < peakCount; i++) {
    const start = i * peaksPerSection;
    const end = Math.min(start + peaksPerSection, normalizedRms.length);
    let maxPeak = 0;
    
    for (let j = start; j < end; j++) {
      if (normalizedRms[j] > maxPeak) {
        maxPeak = normalizedRms[j];
      }
    }
    
    peaks.push(maxPeak);
  }
  
  // Find cue points
  const cuePoints = findCuePoints(normalizedRms, duration);
  
  return {
    peaks,
    duration,
    cuePoints,
  };
}

function findCuePoints(rmsValues: number[], duration: number): CuePoint[] {
  const cuePoints: CuePoint[] = [];
  const timePerChunk = duration / rmsValues.length;
  
  // Calculate average and threshold
  const avgRms = rmsValues.reduce((a, b) => a + b, 0) / rmsValues.length;
  const loudThreshold = avgRms + (1 - avgRms) * 0.5; // Top 50% above average
  const quietThreshold = avgRms * 0.3; // Bottom 30% of average
  
  // Find drops (sudden increases in energy)
  for (let i = 10; i < rmsValues.length - 1; i++) {
    const current = rmsValues[i];
    const prev = rmsValues[i - 1];
    const prevAvg = rmsValues.slice(Math.max(0, i - 10), i).reduce((a, b) => a + b, 0) / 10;
    
    // Detect drop (sudden increase after quiet section)
    if (current > loudThreshold && prevAvg < quietThreshold) {
      const time = i * timePerChunk;
      cuePoints.push({
        time,
        type: "drop",
        intensity: current,
        label: `Drop at ${formatTime(time)}`,
      });
    }
    
    // Detect break (sudden decrease after loud section)
    if (current < quietThreshold && prevAvg > loudThreshold) {
      const time = i * timePerChunk;
      cuePoints.push({
        time,
        type: "break",
        intensity: 1 - current,
        label: `Break at ${formatTime(time)}`,
      });
    }
  }
  
  // Find loudest sections
  const loudSections = findSections(rmsValues, loudThreshold, true, timePerChunk);
  const topLoudSections = loudSections
    .sort((a, b) => b.intensity - a.intensity)
    .slice(0, 3);
  
  topLoudSections.forEach((section, idx) => {
    cuePoints.push({
      time: section.time,
      type: "loud",
      intensity: section.intensity,
      label: `Loud ${idx + 1}`,
    });
  });
  
  // Find quietest sections
  const quietSections = findSections(rmsValues, quietThreshold, false, timePerChunk);
  const topQuietSections = quietSections
    .sort((a, b) => a.intensity - b.intensity)
    .slice(0, 2);
  
  topQuietSections.forEach((section, idx) => {
    cuePoints.push({
      time: section.time,
      type: "quiet",
      intensity: 1 - section.intensity,
      label: `Quiet ${idx + 1}`,
    });
  });
  
  // Sort by time
  cuePoints.sort((a, b) => a.time - b.time);
  
  // Remove duplicates (cue points too close together)
  const minGap = 5; // 5 seconds minimum between cue points
  const filteredCues: CuePoint[] = [];
  
  cuePoints.forEach(cue => {
    const lastCue = filteredCues[filteredCues.length - 1];
    if (!lastCue || cue.time - lastCue.time >= minGap) {
      filteredCues.push(cue);
    }
  });
  
  return filteredCues;
}

interface Section {
  time: number;
  intensity: number;
}

function findSections(
  rmsValues: number[],
  threshold: number,
  above: boolean,
  timePerChunk: number
): Section[] {
  const sections: Section[] = [];
  let inSection = false;
  let sectionStart = 0;
  let sectionPeak = 0;
  
  for (let i = 0; i < rmsValues.length; i++) {
    const current = rmsValues[i];
    const meetsThreshold = above ? current > threshold : current < threshold;
    
    if (meetsThreshold && !inSection) {
      inSection = true;
      sectionStart = i;
      sectionPeak = current;
    } else if (meetsThreshold && inSection) {
      if (above ? current > sectionPeak : current < sectionPeak) {
        sectionPeak = current;
      }
    } else if (!meetsThreshold && inSection) {
      // End of section
      const midPoint = sectionStart + Math.floor((i - sectionStart) / 2);
      sections.push({
        time: midPoint * timePerChunk,
        intensity: sectionPeak,
      });
      inSection = false;
    }
  }
  
  return sections;
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

