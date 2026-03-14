import { SubtitleLine } from '../types';

export function parseSrt(srtContent: string): SubtitleLine[] {
    const blocks = srtContent.trim().replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n\n');
    const subtitles: SubtitleLine[] = [];

    for (const block of blocks) {
        const lines = block.split('\n');
        if (lines.length >= 3) {
            const indexStr = lines[0].trim();
            const timeStr = lines[1].trim();
            const textLines = lines.slice(2).join('\n').trim().replace(/<[^>]*>/g, '');

            const timeRegex = /(\d{2}):(\d{2}):(\d{2}),(\d{3}) --> (\d{2}):(\d{2}):(\d{2}),(\d{3})/;
            const match = timeStr.match(timeRegex);

            if (match) {
                const index = parseInt(indexStr, 10);
                const startTime = parseTimeToMs(match[1], match[2], match[3], match[4]);
                const endTime = parseTimeToMs(match[5], match[6], match[7], match[8]);

                subtitles.push({
                    id: String(index),
                    index,
                    startTime,
                    endTime,
                    originalText: textLines,
                    translatedText: textLines, // Initially, translation is same as original
                });
            }
        }
    }

    return subtitles;
}

export function generateSrt(subtitles: SubtitleLine[]): string {
    let srtContent = '';

    for (const sub of subtitles) {
        srtContent += `${sub.index}\n`;
        srtContent += `${formatTimeForSrt(sub.startTime)} --> ${formatTimeForSrt(sub.endTime)}\n`;
        // We only save the translated text back to the SRT
        srtContent += `${sub.translatedText}\n\n`;
    }

    return srtContent.trim() + '\n';
}

function parseTimeToMs(h: string, m: string, s: string, ms: string): number {
    return parseInt(h, 10) * 3600000 + parseInt(m, 10) * 60000 + parseInt(s, 10) * 1000 + parseInt(ms, 10);
}

function formatTimeForSrt(ms: number): string {
    const pad = (n: number, z = 2) => ('00' + n).slice(-z);
    const hours = Math.floor(ms / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    const milliseconds = ms % 1000;
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)},${pad(milliseconds, 3)}`;
}
