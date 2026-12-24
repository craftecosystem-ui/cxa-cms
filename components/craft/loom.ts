const PITCH = 2;
const WARP_WIDTH = 0.7;
const PICK = 1.6;
const ACROSS = 24;
const DOWN = 30;

export const LOOM = {
  pitch: PITCH,
  warpWidth: WARP_WIDTH,
  warpX: round(PITCH / 2 - WARP_WIDTH / 2),
  dentX: round(PITCH / 2 - 0.2),
  reed: 270,
  fell: 300,
  repeatWidth: ACROSS * PITCH,
  repeatHeight: DOWN * PICK
} as const;

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function figure(i: number, j: number): boolean {
  const u = (i % ACROSS) - (ACROSS - 1) / 2;
  const v = (j % DOWN) - (DOWN - 1) / 2;
  const distance = Math.abs(u) / ((ACROSS - 1) / 2) + Math.abs(v) / ((DOWN - 1) / 2);
  return (distance >= 0.64 && distance <= 0.86) || distance < 0.16 || j % DOWN === 0;
}

function runs(): { ground: string; figure: string } {
  const out = { ground: "", figure: "" };
  for (let j = 0; j < DOWN; j += 1) {
    const y = round(j * PICK);
    let i = 0;
    while (i < ACROSS) {
      const lit = figure(i, j);
      let k = i;
      while (k + 1 < ACROSS && figure(k + 1, j) === lit) k += 1;
      const width = round((k - i + 1) * PITCH);
      const run = `M${round(i * PITCH)} ${y}h${width}v1.1h${-width}Z`;
      if (lit) out.figure += run;
      else out.ground += run;
      i = k + 1;
    }
  }
  return out;
}

export const loomRuns = runs();
