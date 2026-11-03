export interface PeripheralPin {
  id: string;
  label: string;
  pin: string;
  iostandard: string;
  dir: "input" | "output" | "inout";
  category?: string;
}

export interface ClockPin {
  name: string;
  label: string;
  pin: string;
  iostandard: string;
  freqMHz: number;
  periodNs: number;
}

export interface BoardPreset {
  id: string;
  name: string;
  vendor: string;
  family: string;
  part: string;
  package: string;
  spiFlashPart: string;
  openFPGALoaderBoard: string;
  configVoltage: number;
  cfgbvs: string;
  spiBusWidth: number;
  clocks: ClockPin[];
  peripherals: {
    switches: PeripheralPin[];
    leds: PeripheralPin[];
    buttons: PeripheralPin[];
    sevenSegment: PeripheralPin[];
    uart: PeripheralPin[];
  };
}

export interface PortConstraintRow {
  portName: string;
  direction: "input" | "output" | "inout";
  packagePin: string;
  iostandard: string;
  isClock?: boolean;
  clockPeriodNs?: number;
  pulltype?: "NONE" | "PULLUP" | "PULLDOWN";
  slew?: "SLOW" | "FAST";
  matchedPeripheralLabel?: string;
}
