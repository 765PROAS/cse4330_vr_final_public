// Catch latency experiment - block flow (implementation plan §3.4, §9.2). M4, 2026-12-03.
//
// A block = one (task, delay) pair: practiceN practice trials + trialsA sequences (task A) or trialsB
// throws (task B). The experimenter starts it from the control page ("Start block n": task, delay,
// blockNo and running = 1 in one step). Then, on the headset:
//   start  the delay line is emptied (no hand samples from before the block are shown), the task is
//          seeded with participant x 1000 + blockNo (the same trials on every rerun) and starts
//          again from calibration
//   run    the other parameters are locked (params.js lockedNow); the logger keeps every frame
//   end    once practiceN + trials trials are recorded the headset stops the block by itself, pauses
//          the task and asks "did the hand feel late? 1-5"; the experimenter types the answer in
//          the control page (P.rating), and the logger adds it to the record
// main.js calls start / stop on the running switch and frame() every frame; node tests call the same.
(function (root) {
  const PROMPT = ['블록 끝. 손이 늦게 느껴졌나요?', '1 전혀 아님 · 2 · 3 · 4 · 5 매우 · 실험자에게 말해 주세요'];
  const THANKS = r => [`평점 ${r} 기록됨. 고마워요.`, '잠시 쉬고 다음 블록을 기다려 주세요'];
  const STOPPED = ['블록이 중단되었습니다', '실험자의 안내를 기다려 주세요'];

  const blocks = {
    target(P) { return (P.practiceN || 0) + (P.task === 1 ? P.trialsB : P.trialsA); },

    // running 0 -> 1. task: the active task module
    start(ctx, task) {
      const P = ctx.P, T = root.CatchTrials;
      ctx.pause = null;
      P.rating = 0;
      ctx.block = { seed: P.blockNo > 0 ? T.blockSeed(P.participant, P.blockNo) : null, auto: false };
      if (task && task.reseed && ctx.block.seed !== null) task.reseed(ctx.block.seed);
      if (root.CatchHand && CatchHand.reset) CatchHand.reset();
      if (task && task.setActive) task.setActive(true);
    },

    // running 1 -> 0, by the headset (all trials done) or by the experimenter (stopped early)
    stop(ctx) {
      const auto = !!(ctx.block && ctx.block.auto);
      ctx.pause = { lines: auto ? PROMPT : STOPPED, rating: auto };
    },

    // every frame after the logger: true when the block has all its trials (the caller sets running = 0)
    frame(ctx) {
      const P = ctx.P;
      if (!P.running || !ctx.block || ctx.block.auto || !root.CatchLog) return false;
      if (CatchLog.trialNo < this.target(P)) return false;
      ctx.block.auto = true;
      return true;
    },

    // P.rating changed (control page)
    rating(ctx) {
      const r = ctx.P.rating;
      if (ctx.pause && ctx.pause.rating && r >= 1) ctx.pause = { lines: THANKS(r), rating: true };
    },

    // the task changed while paused: nothing to rate any more, back to free play
    clearPause(ctx) { ctx.pause = null; },

    status(ctx) {
      const P = ctx.P, n = root.CatchLog ? CatchLog.trialNo : 0;
      if (P.running) return `block ${P.blockNo || 'free'}: trial ${n} / ${this.target(P)} (practice ${P.practiceN})`;
      return ctx.pause ? `paused: ${ctx.pause.lines[0]}` : 'no block';
    },
  };

  root.CatchBlocks = blocks;
})(typeof window !== 'undefined' ? window : globalThis);
