export interface FrequencyBand {
  bass: number; // 0-250 Hz
  midLow: number; // 250-500 Hz
  mid: number; // 500-2000 Hz
  midHigh: number; // 2000-4000 Hz
  high: number; // 4000+ Hz
}

export interface WaveformData {
  peaks: number[]; // Normalized peak values for waveform display
  duration: number;
  sampleRate: number;
  frequencyData?: FrequencyBand[]; // Frequency analysis for coloring
}

// Analyze audio to get waveform data
export async function analyzeAudio(audioElement: HTMLAudioElement): Promise<WaveformData | null> {
  return new Promise((resolve) => {
    try {
      const audioContext = new (
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      )();
      const src = audioElement.src;

      fetch(src)
        .then((response) => response.arrayBuffer())
        .then((arrayBuffer) => audioContext.decodeAudioData(arrayBuffer))
        .then((audioBuffer) => {
          const waveformData = processAudioBuffer(audioBuffer);
          audioContext.close();
          resolve(waveformData);
        })
        .catch((error) => {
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
  const normalizedPeaks = peaks.map((p) => p / (maxPeak || 1));

  // Analyze frequency content for waveform coloring
  const frequencyData = analyzeFrequencyContent(audioBuffer, peakCount);

  return {
    peaks: normalizedPeaks,
    duration,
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
      if (
        (channelData[j] >= 0 && channelData[j - 1] < 0) ||
        (channelData[j] < 0 && channelData[j - 1] >= 0)
      ) {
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

    const zcrNorm = Math.min(1, (zcr * sampleRate) / 1000); // Normalize ZCR

    const bass = lowFreqEnergy * (1 - zcrNorm) * rmsEnergy;
    const midLow = rmsEnergy * (1 - Math.abs(zcrNorm - 0.3)) * 0.5;
    const mid = rmsEnergy * (1 - Math.abs(zcrNorm - 0.5)) * 0.8;
    const midHigh = rmsEnergy * (1 - Math.abs(zcrNorm - 0.7)) * 0.5;
    const high = highFreqEnergy * zcrNorm * rmsEnergy;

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
