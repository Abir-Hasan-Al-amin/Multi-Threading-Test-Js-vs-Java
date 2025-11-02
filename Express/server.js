const express = require('express');
const { Worker } = require('worker_threads');
const app = express();

function heavyComputation() {
  let ans = 0;
  for (let i = 0; i < 1_000_000_000; i++) ans += 1;
  return ans;
}

function runWorker() {
  return new Promise((resolve, reject) => {
    const worker = new Worker('./worker.js');
    worker.on('message', resolve);
    worker.on('error', reject);
  });
}

app.get('/block', (req, res) => {
  console.log("called block");
  
  const result = heavyComputation();
  res.send(`Blocking done: ${result}`);
});

app.get('/nonblock', async (req, res) => {
    console.log("called non block");
  const result = await runWorker();
  res.send(`Non-blocking done: ${result}`);
});

app.listen(3000, () => console.log('Node.js server running on port 3000'));
