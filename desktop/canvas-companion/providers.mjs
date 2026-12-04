import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CompanionError, PLAN_SCHEMA, SYSTEM_PROMPT, makePrompt } from './protocol.mjs';

// No caller-supplied command, model, working directory, environment, or CLI flags.
// Keep the official tools' own auth storage. Never read/copy their credential files.
export function providerEnvironment(source = process.env) {
  const env = {};
  for (const key of ['PATH', 'HOME', 'USER', 'LOGNAME', 'TMPDIR', 'LANG', 'LC_ALL', 'SYSTEMROOT']) if (typeof source[key] === 'string') env[key] = source[key];
  env.NO_COLOR = '1'; env.CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC = '1';
  return env;
}

export function runChild(command, args, { input = '', cwd, signal, timeoutMs = 120000, maxBytes = 1048576, env = providerEnvironment() } = {}) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(new CompanionError('cancelled', '작업이 중단됐습니다.', 409)); return; }
    const output = [];
    let size = 0; let settled = false; let timer; let forcedKill;
    const child = spawn(command, args, { cwd, env, shell: false, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'], detached: process.platform !== 'win32' });
    const kill = () => {
      try { if (process.platform !== 'win32' && child.pid) process.kill(-child.pid, 'SIGTERM'); else child.kill('SIGTERM'); } catch { /* already stopped */ }
      forcedKill = setTimeout(() => { try { if (process.platform !== 'win32' && child.pid) process.kill(-child.pid, 'SIGKILL'); else child.kill('SIGKILL'); } catch { /* already stopped */ } }, 1000);
      forcedKill.unref();
    };
    const finish = (error, value) => {
      if (settled) return;
      settled = true; clearTimeout(timer); signal?.removeEventListener('abort', abort);
      // Keep the delayed group kill on cancellation, in case a child ignores SIGTERM.
      if (!error) clearTimeout(forcedKill);
      if (error) reject(error);
      else resolve(value);
    };
    const abort = () => { kill(); finish(new CompanionError('cancelled', '작업이 중단됐습니다.', 409)); };
    child.on('error', () => finish(new CompanionError('cli-unavailable', '공식 CLI 설치 상태를 확인해주세요.', 503)));
    child.stdout.on('data', chunk => {
      if (settled) return;
      size += chunk.length;
      if (size > maxBytes) { kill(); finish(new CompanionError('output-limit', '응답이 너무 큽니다. 작업 범위를 줄여주세요.', 502)); }
      else output.push(chunk);
    });
    // stderr can contain account details, paths, and provider error bodies. Never retain or return it.
    child.stderr.on('data', chunk => { size += chunk.length; if (size > maxBytes && !settled) { kill(); finish(new CompanionError('output-limit', '응답이 너무 큽니다.', 502)); } });
    child.stdin.on('error', () => {});
    child.on('close', code => finish(null, { code, stdout: Buffer.concat(output).toString('utf8') }));
    signal?.addEventListener('abort', abort, { once: true });
    timer = setTimeout(() => { kill(); finish(new CompanionError('timeout', '응답 시간이 초과됐습니다. 자동으로 재실행하지 않습니다.', 504)); }, timeoutMs);
    timer.unref();
    child.stdin.end(input);
  });
}

export function claudeArguments() {
  return ['--print', '--output-format', 'json', '--json-schema', JSON.stringify(PLAN_SCHEMA),
    '--system-prompt', SYSTEM_PROMPT, '--tools', '', '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}',
    '--safe-mode', '--restricted', '--settings', '{"disableAllHooks":true}',
    '--permission-mode', 'dontAsk', '--disable-slash-commands', '--no-session-persistence'];
}

export function createProviders({ execute = runChild } = {}) {
  const readiness = new Map();
  async function status(provider) {
    if (provider === 'codex') {
      try {
        const result = await execute('codex', ['login', 'status'], { timeoutMs: 10000, maxBytes: 32768 });
        return { provider, installed: true, authenticated: result.code === 0, ready: false, reason: 'codex-tools-not-isolated', message: 'Codex 로그인 상태를 확인했습니다. 도구 격리가 검증될 때까지 이 연결기의 자동 계획 실행은 꺼져 있습니다.' };
      } catch { return { provider, installed: false, authenticated: false, ready: false, reason: 'cli-unavailable', message: '공식 Codex CLI를 먼저 설치해주세요.' }; }
    }
    try {
      if (!readiness.has(provider)) {
        const help = await execute('claude', ['--help'], { timeoutMs: 10000, maxBytes: 65536 });
        readiness.set(provider, help.code === 0 && ['--tools', '--safe-mode', '--restricted', '--strict-mcp-config', '--no-session-persistence', '--json-schema', '--settings'].every(flag => help.stdout.includes(flag)));
      }
      const result = await execute('claude', ['auth', 'status', '--json'], { timeoutMs: 10000, maxBytes: 32768 });
      let auth;
      try { auth = JSON.parse(result.stdout); } catch { auth = {}; }
      const authenticated = result.code === 0 && auth.loggedIn === true;
      const subscription = authenticated && auth.authMethod === 'claude.ai';
      const runtime = readiness.get(provider) === true;
      return { provider, installed: true, authenticated, ready: subscription && runtime,
        ...(!authenticated ? { reason: 'login-required', message: '터미널에서 공식 Claude Code에 직접 로그인해주세요.' }
          : !subscription ? { reason: 'subscription-login-required', message: '이 연결기는 Claude 구독 로그인만 사용합니다. 공식 CLI의 로그인 방식을 확인해주세요.' }
          : !runtime ? { reason: 'cli-update-required', message: '격리 실행 옵션을 지원하는 최신 Claude Code가 필요합니다.' } : {}) };
    } catch { return { provider, installed: false, authenticated: false, ready: false, reason: 'cli-unavailable', message: '공식 Claude Code를 먼저 설치해주세요.' }; }
  }
  async function plan(provider, input, signal) {
    // Codex is deliberately fail-closed: read-only sandbox alone does not prevent private-file reads.
    if (provider !== 'claude-code') throw new CompanionError('codex-tools-not-isolated', 'Codex 자동 계획 실행은 아직 지원하지 않습니다.', 503);
    const current = await status(provider);
    if (!current.ready) throw new CompanionError(current.reason, current.message, 503);
    const cwd = await mkdtemp(join(tmpdir(), 'bottopia-canvas-plan-'));
    try {
      const result = await execute('claude', claudeArguments(), { input: makePrompt(input), cwd, signal });
      if (result.code !== 0) throw new CompanionError('provider-failed', 'Claude Code가 작업을 완료하지 못했습니다. 로컬 공식 앱에서 로그인·사용 한도를 확인해주세요. 자동 재실행은 하지 않습니다.', 502);
      let data;
      try { data = JSON.parse(result.stdout); } catch { throw new CompanionError('provider-format', '계획 응답 형식을 확인하지 못했습니다.', 502); }
      if (data.is_error === true) throw new CompanionError('provider-failed', 'Claude Code가 작업을 완료하지 못했습니다. 자동 재실행은 하지 않습니다.', 502);
      if (data.structured_output && typeof data.structured_output === 'object') return data.structured_output;
      // Older supported clients put their final JSON text in result.
      try { return JSON.parse(data.result); } catch { throw new CompanionError('provider-format', '계획 JSON을 확인하지 못했습니다.', 502); }
    } finally { await rm(cwd, { recursive: true, force: true }); }
  }
  return { status, plan };
}
