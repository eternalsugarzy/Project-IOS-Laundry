export type PeriodType = 'mingguan' | 'bulanan' | 'tahunan';

export interface PeriodBucket {
  label: string;
  startISO: string;
  endISO: string;
}

function pad(n: number): string {
  return n.toString().padStart(2, '0');
}

function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function startOfPeriod(type: PeriodType, ref: Date): Date {
  if (type === 'mingguan') {
    const day = ref.getDay(); // 0 = Sunday
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const start = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() + diffToMonday);
    return start;
  }
  if (type === 'bulanan') {
    return new Date(ref.getFullYear(), ref.getMonth(), 1);
  }
  return new Date(ref.getFullYear(), 0, 1);
}

function endOfPeriod(type: PeriodType, ref: Date): Date {
  if (type === 'mingguan') {
    const start = startOfPeriod(type, ref);
    return new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  }
  if (type === 'bulanan') {
    return new Date(ref.getFullYear(), ref.getMonth() + 1, 0);
  }
  return new Date(ref.getFullYear(), 11, 31);
}

export function getPeriodRange(type: PeriodType, ref: Date): { startISO: string; endISO: string } {
  return { startISO: toISO(startOfPeriod(type, ref)), endISO: toISO(endOfPeriod(type, ref)) };
}

export function getBuckets(type: PeriodType, ref: Date): PeriodBucket[] {
  const start = startOfPeriod(type, ref);
  const end = endOfPeriod(type, ref);

  if (type === 'mingguan') {
    const days = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    return days.map((label, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const iso = toISO(d);
      return { label, startISO: iso, endISO: iso };
    });
  }

  if (type === 'bulanan') {
    const buckets: PeriodBucket[] = [];
    let cursorStart = new Date(start);
    let week = 1;
    while (cursorStart <= end) {
      let cursorEnd = new Date(cursorStart.getFullYear(), cursorStart.getMonth(), cursorStart.getDate() + 6);
      if (cursorEnd > end) cursorEnd = new Date(end);
      buckets.push({ label: `Mg ${week}`, startISO: toISO(cursorStart), endISO: toISO(cursorEnd) });
      cursorStart = new Date(cursorStart.getFullYear(), cursorStart.getMonth(), cursorStart.getDate() + 7);
      week++;
    }
    return buckets;
  }

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return months.map((label, i) => {
    const monthStart = new Date(ref.getFullYear(), i, 1);
    const monthEnd = new Date(ref.getFullYear(), i + 1, 0);
    return { label, startISO: toISO(monthStart), endISO: toISO(monthEnd) };
  });
}
