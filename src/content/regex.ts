import RegexWorker from './regex.worker?worker&inline';
import type { TextFilter } from '../settings';

export function runPatterns(filters: TextFilter[], texts: string[], signal: AbortSignal) {
  return new Promise<boolean[]>((resolve, reject) => {
    const worker = new RegexWorker();
    const timeout = setTimeout(fail, 500);
    function stop() {
      clearTimeout(timeout);
      signal.removeEventListener('abort', fail);
      worker.terminate();
    }
    function fail() {
      stop();
      reject(new Error('Regex evaluation stopped'));
    }
    signal.addEventListener('abort', fail);
    worker.onerror = fail;
    worker.onmessage = (event: MessageEvent<boolean[]>) => {
      stop();
      resolve(event.data);
    };
    worker.postMessage({ filters, texts });
  });
}
