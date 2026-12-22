import type { Update } from './match';

type Row = Pick<Update, 'minute' | 'score' | 'chances' | 'possession' | 'shots' | 'onTarget'>;

export const fixtures: Record<string, Row[]> = {
  '101': [
    { minute: 3, score: null, chances: [48, 27, 25], possession: [54, 46], shots: [1, 0], onTarget: [0, 0] },
    { minute: 5, score: [0, 0], chances: [46, 28, 26], possession: [51, 49], shots: [1, 1], onTarget: [0, 1] },
    { minute: 22, score: [1, 0], chances: [68, 20, 12], possession: [57, 43], shots: [5, 2], onTarget: [3, 1] },
    { minute: 28, score: null, chances: [68, 20, 12], possession: [56, 44], shots: [5, 3], onTarget: [3, 1] },
    { minute: 63, score: [1, 1], chances: [30, 42, 28], possession: [51, 49], shots: [8, 9], onTarget: [3, 4] },
    { minute: 86, score: [2, 1], chances: [92, 7, 1], possession: [52, 48], shots: [12, 10], onTarget: [6, 4] },
    { minute: 90, score: [2, 1], chances: [100, 0, 0], possession: [51, 49], shots: [12, 11], onTarget: [6, 5] }
  ],
  '102': [
    { minute: 7, score: [0, 0], chances: [24, 28, 48], possession: [41, 59], shots: [1, 2], onTarget: [1, 1] },
    { minute: 18, score: [0, 1], chances: [12, 19, 69], possession: [44, 56], shots: [2, 5], onTarget: [1, 2] },
    { minute: 41, score: null, chances: [12, 19, 69], possession: [47, 53], shots: [4, 7], onTarget: [2, 3] },
    { minute: 77, score: [1, 1], chances: [16, 61, 23], possession: [50, 50], shots: [9, 10], onTarget: [4, 5] },
    { minute: 90, score: [1, 1], chances: [0, 100, 0], possession: [51, 49], shots: [11, 13], onTarget: [5, 6] }
  ]
};
