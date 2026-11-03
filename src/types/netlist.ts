export interface YosysPort {
  direction: string;
  bits: number[];
}

export interface YosysCell {
  type: string;
  connections: Record<string, number[]>;
  parameters?: Record<string, string | number>;
}

export interface YosysModule {
  ports: Record<string, YosysPort>;
  cells: Record<string, YosysCell>;
  netnames: Record<string, { bits: number[]; hide_name: number }>;
}

export interface YosysJsonRoot {
  modules: Record<string, YosysModule>;
}

export interface SchematicNode {
  id: string;
  type: string;
  label: string;
  inputs: string[];
  outputs: string[];
  x?: number;
  y?: number;
}

export interface SchematicEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}
