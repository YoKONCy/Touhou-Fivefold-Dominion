/**
 * 联机实时传输层抽象与浏览器原生 WebSocket 实现
 *
 * 通过 RealtimeTransport 接口解耦网络底层：
 * - 生产/联调环境使用 WebSocketTransport 连接 Go 服务端；
 * - 自动化测试与本地双端回环可使用内存 LoopbackTransport 零网络依赖验证全链路。
 */

import { isServerMessage, type ClientMessage, type ServerMessage } from './protocol';

/** 底层连接状态 */
export type TransportState = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

/** 统一实时双向消息传输契约 */
export interface RealtimeTransport {
  connect(url: string): Promise<void>;
  send(message: ClientMessage): void;
  close(code?: number, reason?: string): void;
  getState(): TransportState;
  onMessage(handler: (message: ServerMessage) => void): () => void;
  onStateChange(handler: (state: TransportState, detail?: string) => void): () => void;
}

/** 推导默认联机地址：支持环境变量覆盖，IP 网页直连，其他线上页面使用官方大厅。 */
export function resolveDefaultOnlineServerUrl(): string {
  const envUrl = (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_ONLINE_WS_URL;
  if (envUrl && envUrl.trim().length > 0) {
    return envUrl.trim();
  }
  if (typeof window === 'undefined' || !window.location) {
    return 'ws://127.0.0.1:8787/ws';
  }
  const { hostname } = window.location;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'ws://127.0.0.1:8787/ws';
  }
  if (hostname === '103.236.87.147' && window.location.protocol === 'http:' && window.location.port === '8787') {
    return 'ws://103.236.87.147:8787/ws';
  }
  return 'wss://h4.touhouisk.cn/ws';
}

/** 规范化用户输入的联机地址（支持简写 host:port，自动补全 ws:// 与 /ws） */
export function normalizeServerUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return resolveDefaultOnlineServerUrl();
  let url = trimmed;
  if (!/^wss?:\/\//i.test(url)) {
    if (/^https?:\/\//i.test(url)) {
      url = url.replace(/^http/i, 'ws');
    } else {
      const preferSecure = typeof window !== 'undefined' && window.location?.protocol === 'https:';
      url = `${preferSecure ? 'wss' : 'ws'}://${url}`;
    }
  }
  try {
    const parsed = new URL(url);
    if (!parsed.pathname || parsed.pathname === '/') {
      parsed.pathname = '/ws';
    }
    return parsed.toString();
  } catch {
    return url;
  }
}

/** 浏览器原生 WebSocket 传输实现（带连接超时保护与安全 JSON 解析） */
export class WebSocketTransport implements RealtimeTransport {
  private ws: WebSocket | null = null;
  private state: TransportState = 'disconnected';
  private readonly messageHandlers = new Set<(msg: ServerMessage) => void>();
  private readonly stateHandlers = new Set<(state: TransportState, detail?: string) => void>();
  private connectTimeoutMs: number;

  constructor(connectTimeoutMs = 8000) {
    this.connectTimeoutMs = connectTimeoutMs;
  }

  getState(): TransportState {
    return this.state;
  }

  onMessage(handler: (message: ServerMessage) => void): () => void {
    this.messageHandlers.add(handler);
    return () => {
      this.messageHandlers.delete(handler);
    };
  }

  onStateChange(handler: (state: TransportState, detail?: string) => void): () => void {
    this.stateHandlers.add(handler);
    return () => {
      this.stateHandlers.delete(handler);
    };
  }

  private setState(next: TransportState, detail?: string): void {
    this.state = next;
    for (const h of this.stateHandlers) {
      h(next, detail);
    }
  }

  connect(url: string): Promise<void> {
    this.close(1000, '重新发起连接');
    this.setState('connecting', `正在连接 ${url}`);

    return new Promise<void>((resolve, reject) => {
      let settled = false;
      let socket: WebSocket;
      try {
        socket = new WebSocket(url);
      } catch (err) {
        const msg = err instanceof Error ? err.message : '联机地址格式无效';
        this.setState('disconnected', msg);
        reject(new Error(`无法建立 WebSocket 连接：${msg}`));
        return;
      }

      this.ws = socket;

      const timer = globalThis.setTimeout(() => {
        if (settled) return;
        settled = true;
        try {
          socket.close();
        } catch {
          // 忽略关闭异常
        }
        if (this.ws === socket) {
          this.ws = null;
          this.setState('disconnected', '连接服务端超时');
        }
        reject(new Error('连接联机服务端超时，请确认后端地址与端口已开启'));
      }, this.connectTimeoutMs);

      socket.addEventListener('open', () => {
        if (settled) return;
        settled = true;
        globalThis.clearTimeout(timer);
        if (this.ws !== socket) {
          socket.close();
          return;
        }
        this.setState('connected');
        resolve();
      });

      socket.addEventListener('message', (ev) => {
        if (this.ws !== socket || typeof ev.data !== 'string') return;
        let parsed: unknown;
        try {
          parsed = JSON.parse(ev.data);
        } catch {
          console.warn('收到无法解析的联机 JSON 数据帧，已忽略。');
          return;
        }
        if (!isServerMessage(parsed)) {
          console.warn('收到未知类型的联机协议消息，已忽略:', parsed);
          return;
        }
        for (const h of this.messageHandlers) {
          h(parsed);
        }
      });

      socket.addEventListener('error', () => {
        if (!settled) {
          settled = true;
          globalThis.clearTimeout(timer);
          if (this.ws === socket) {
            this.ws = null;
            this.setState('disconnected', '无法连接联机服务端');
          }
          reject(new Error('无法连接到联机服务端，请检查服务器地址或网络状态'));
        }
      });

      socket.addEventListener('close', (ev) => {
        globalThis.clearTimeout(timer);
        if (this.ws === socket) {
          this.ws = null;
          const reason = ev.reason || (ev.wasClean ? '连接已关闭' : `连接意外断开 (code ${ev.code})`);
          this.setState('disconnected', reason);
        }
        if (!settled) {
          settled = true;
          reject(new Error('服务端提前关闭了连接'));
        }
      });
    });
  }

  send(message: ClientMessage): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('当前尚未连接到联机服务端');
    }
    this.ws.send(JSON.stringify(message));
  }

  close(code = 1000, reason = '客户端主动断开'): void {
    const existing = this.ws;
    this.ws = null;
    if (existing) {
      try {
        existing.close(code, reason);
      } catch {
        // 忽略已经关闭时的异常
      }
    }
    if (this.state !== 'disconnected') {
      this.setState('disconnected', reason);
    }
  }
}
