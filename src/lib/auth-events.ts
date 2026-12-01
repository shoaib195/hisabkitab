import { EventEmitter } from "events";

const g = globalThis as unknown as { __hisabAuthSync?: EventEmitter };
const bus = g.__hisabAuthSync ?? (g.__hisabAuthSync = new EventEmitter());
bus.setMaxListeners(200);

export function publishUserRevoked(userId: string) {
  bus.emit(`user:${userId}`);
}

export function waitForUserRevoked(userId: string, ms: number) {
  return new Promise<void>((resolve) => {
    const onRevoked = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(() => {
      bus.off(`user:${userId}`, onRevoked);
      resolve();
    }, ms);
    bus.once(`user:${userId}`, onRevoked);
  });
}
