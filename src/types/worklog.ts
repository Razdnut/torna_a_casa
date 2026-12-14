export interface WorkDayCalculated {
  total: number;
  debt: number;
  credit: number;
  totalWithPermit: number;
  permitDuration: number;
  totalRaw: number;
  totalWithPermitIfReached: number;
  reachedWorkTime: boolean;
  overtime?: number;
}

export interface WorkDayRecord {
  morningIn: string;
  lunchOut: string;
  lunchIn: string;
  finalOut: string;
  pauseNoExit: boolean;
  skipLunch?: boolean;
  usedPermit: boolean;
  permitOut: string;
  permitIn: string;
  overtimeEnabled?: boolean;
  overtimePlannedMinutes?: number;
  calculated: WorkDayCalculated | null;
  updatedAt: string;
}

export interface WorkDayEntry extends WorkDayRecord {
  dayKey: string;
}