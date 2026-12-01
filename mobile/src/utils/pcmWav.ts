/**
 * React Native / Expo 환경에서 순수 JS로 동작하는 PCM <-> WAV 변환 유틸리티
 * - 입력: iOS LinearPCM 16kHz WAV -> Raw PCM 16kHz Base64 (Gemini Live 입력용)
 * - 출력: Gemini Live 24kHz Raw PCM Base64 청크들 -> 재생 가능한 WAV Uint8Array
 */

const BASE64_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function base64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.replace(/[^A-Za-z0-9+/=]/g, '');
  const len = clean.length;
  let padding = 0;
  if (clean.endsWith('==')) padding = 2;
  else if (clean.endsWith('=')) padding = 1;

  const byteLength = (len * 3) / 4 - padding;
  const bytes = new Uint8Array(byteLength);

  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const a = BASE64_CHARS.indexOf(clean[i]);
    const b = BASE64_CHARS.indexOf(clean[i + 1]);
    const c = clean[i + 2] === '=' ? 0 : BASE64_CHARS.indexOf(clean[i + 2]);
    const d = clean[i + 3] === '=' ? 0 : BASE64_CHARS.indexOf(clean[i + 3]);

    const triplet = (a << 18) | (b << 12) | (c << 6) | d;
    if (p < byteLength) bytes[p++] = (triplet >> 16) & 0xff;
    if (p < byteLength) bytes[p++] = (triplet >> 8) & 0xff;
    if (p < byteLength) bytes[p++] = triplet & 0xff;
  }
  return bytes;
}

export function uint8ArrayToBase64(bytes: Uint8Array): string {
  let result = '';
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const a = bytes[i];
    const b = i + 1 < len ? bytes[i + 1] : 0;
    const c = i + 2 < len ? bytes[i + 2] : 0;

    const triplet = (a << 16) | (b << 8) | c;
    result += BASE64_CHARS[(triplet >> 18) & 0x3f];
    result += BASE64_CHARS[(triplet >> 12) & 0x3f];
    result += i + 1 < len ? BASE64_CHARS[(triplet >> 6) & 0x3f] : '=';
    result += i + 2 < len ? BASE64_CHARS[triplet & 0x3f] : '=';
  }
  return result;
}

/**
 * WAV 바이트 배열에서 'data' 청크 이후의 순수 Raw PCM을 Base64로 추출
 * (iOS AVAudioRecorder는 4KB 정렬용 FLLR 청크를 넣으므로 최대 64KB까지 탐색)
 */
export function extractRawPcmBase64FromWavBytes(bytes: Uint8Array): string {
  const searchLimit = Math.min(bytes.length - 8, 65536);
  let dataOffset = 44;
  let dataLength = Math.max(0, bytes.length - 44);

  for (let i = 12; i < searchLimit; i++) {
    if (
      bytes[i] === 0x64 && // 'd'
      bytes[i + 1] === 0x61 && // 'a'
      bytes[i + 2] === 0x74 && // 't'
      bytes[i + 3] === 0x61 // 'a'
    ) {
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const chunkSize = view.getUint32(i + 4, true);
      dataOffset = i + 8;
      dataLength =
        chunkSize > 0 && dataOffset + chunkSize <= bytes.length
          ? chunkSize
          : bytes.length - dataOffset;
      break;
    }
  }
  const pcm = bytes.subarray(dataOffset, dataOffset + dataLength);
  return uint8ArrayToBase64(pcm);
}

/**
 * Gemini Live API가 보낸 여러 개의 Raw PCM (24kHz, 16-bit, mono) Base64 청크를
 * 하나의 WAV 파일(Uint8Array)로 조립
 */
export function pcmChunksToWavBytes(
  base64Chunks: string[],
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16
): Uint8Array {
  const decodedChunks = base64Chunks.map(base64ToUint8Array);
  const totalPcmLength = decodedChunks.reduce((sum, arr) => sum + arr.length, 0);

  const wavBuffer = new Uint8Array(44 + totalPcmLength);
  const view = new DataView(wavBuffer.buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      wavBuffer[offset + i] = str.charCodeAt(i);
    }
  };

  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + totalPcmLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, totalPcmLength, true);

  let offset = 44;
  for (const chunk of decodedChunks) {
    wavBuffer.set(chunk, offset);
    offset += chunk.length;
  }

  return wavBuffer;
}
