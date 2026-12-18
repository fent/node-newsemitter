import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { withCodSpeed } from '@codspeed/tinybench-plugin';
import { Bench } from 'tinybench';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const NewsEmitter = require(path.resolve(__dirname, '..'));

const uniqueItems = Array.from({ length: 1000 }, (_, i) => ({
  id: i,
  title: `Item ${i}`,
}));
const repeatedItems = Array.from({ length: 1000 }, (_, i) => ({
  id: i % 50,
  title: `Item ${i % 50}`,
}));
const customId = ([item]) => `${item.id}`;

const emitAll = (items, options) => {
  const news = new NewsEmitter(options);
  let count = 0;
  news.on('item', () => {
    count++;
  });
  for (let i = 0; i < items.length; i++) {
    news.emit('item', items[i]);
  }
  return count;
};

const useCodSpeed = process.argv.includes('--codspeed');
const bench = useCodSpeed
  ? withCodSpeed(new Bench())
  : new Bench({ time: 200 });

bench.add('1000 unique events (default JSON identifier)', () =>
  emitAll(uniqueItems, { maxHistory: 200 }),
);
bench.add('1000 unique events (custom identifier)', () =>
  emitAll(uniqueItems, { maxHistory: 200, identifier: customId }),
);
bench.add('1000 repeated events (95% dup, custom id)', () =>
  emitAll(repeatedItems, { maxHistory: 100, identifier: customId }),
);
bench.add('1000 events with filter + ignore lists', () =>
  emitAll(repeatedItems, {
    maxHistory: 100,
    identifier: customId,
    filter: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'item'],
    ignore: ['newListener', 'removeListener', 'ping', 'pong', 'tick', 'tock'],
  }),
);

bench.runSync();
console.table(bench.table());
