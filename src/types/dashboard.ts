export interface TimingMetrics {
  wns: number;
  tns: number;
  whs: number;
  ths: number;
  status: "PASS" | "FAIL" | "UNKNOWN";
}

export interface ResourceMetric {
  used: number;
  total: number;
  percent: number;
}

export interface UtilizationMetrics {
  slice_luts: ResourceMetric;
  slice_registers: ResourceMetric;
  block_ram: ResourceMetric;
  dsp_blocks: ResourceMetric;
}

export interface TimingPathStep {
  resource: string;
  type: string;
  incr: number;
  total: number;
  is_net: boolean;
}

export interface TimingPath {
  id: string;
  type: string;
  slack: number;
  source: string;
  destination: string;
  path_group: string;
  requirement: number;
  data_path_delay: number;
  logic_delay: number;
  logic_percent: number;
  route_delay: number;
  route_percent: number;
  logic_levels: number;
  clock_skew: number;
  steps: TimingPathStep[];
}

export interface ImplementationReportData {
  timing: TimingMetrics;
  utilization: UtilizationMetrics;
  critical_paths?: TimingPath[];
}
