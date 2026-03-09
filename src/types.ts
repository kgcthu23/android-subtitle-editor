export interface SubtitleLine {
  id: string; // usually a number, but we'll use string for robust keys
  index: number;
  startTime: number; // in milliseconds
  endTime: number; // in milliseconds
  originalText?: string;
  translatedText: string;
}
