import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * 클라우드 단일 컨테이너 실행 진입점
 * - HTTP 토큰·PWA 웹앱 서버 (tokenServer.ts)와 LiveKit 엄마 AI 워커 (momAgent.ts start)를 동시 실행
 * - 워커가 예기치 않게 종료되면 3초 후 자동 재시작
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const agentRoot = path.resolve(__dirname, '..');
const tsxBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';

function startTokenServer() {
  const proc = spawn(tsxBin, ['tsx', 'src/tokenServer.ts'], {
    cwd: agentRoot,
    stdio: 'inherit',
    env: process.env,
  });
  proc.on('exit', (code) => {
    console.error(`[startAll] tokenServer exited (${code}), restarting in 3s...`);
    setTimeout(startTokenServer, 3000);
  });
  return proc;
}

function startMomAgent() {
  const proc = spawn(tsxBin, ['tsx', 'src/momAgent.ts', 'start'], {
    cwd: agentRoot,
    stdio: 'inherit',
    env: process.env,
  });
  proc.on('exit', (code) => {
    console.error(`[startAll] momAgent exited (${code}), restarting in 3s...`);
    setTimeout(startMomAgent, 3000);
  });
  return proc;
}

console.log('[엄마의 요리 Cloud] Token Server + Mom AI Agent 동시 시작...');
startTokenServer();
startMomAgent();
