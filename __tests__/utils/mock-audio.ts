import { vi } from "vitest";

export interface MockAudioElement {
  currentTime: number;
  duration: number;
  paused: boolean;
  volume: number;
  src: string;
  play: ReturnType<typeof vi.fn>;
  pause: ReturnType<typeof vi.fn>;
  load: ReturnType<typeof vi.fn>;
  addEventListener: ReturnType<typeof vi.fn>;
  removeEventListener: ReturnType<typeof vi.fn>;
}

export function createMockAudio(): MockAudioElement {
  return {
    currentTime: 0,
    duration: 300,
    paused: true,
    volume: 1,
    src: "",
    play: vi.fn().mockResolvedValue(undefined),
    pause: vi.fn(),
    load: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
}

export function setupAudioMock() {
  const audioMock = createMockAudio();

  global.HTMLAudioElement = vi.fn(() => audioMock) as unknown as typeof HTMLAudioElement;

  return audioMock;
}
