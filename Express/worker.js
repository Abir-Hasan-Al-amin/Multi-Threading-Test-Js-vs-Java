const { parentPort } = require('worker_threads');
let ans = 0;
for (let i = 0; i < 1_000_000_000; i++) ans += 1;
parentPort.postMessage(ans);
