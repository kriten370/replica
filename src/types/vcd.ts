export interface VcdSignal {
  id: string;
  name: string;
  width: number;
  changes: Array<{ time: number; value: string }>;
}

export interface VcdData {
  timescale: string;
  signals: VcdSignal[];
  maxTime: number;
}
