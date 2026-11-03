export interface FpgaProgressEvent {
  stage: string;
  percent: number;
  message: string;
  data?: Record<string, any>;
}

export interface JtagDevice {
  name: string;
  part: string;
  target: string;
}
