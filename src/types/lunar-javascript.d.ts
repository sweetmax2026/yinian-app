declare module 'lunar-javascript' {
  interface LunarDate {
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    getMonthInChinese(): string;
    getDayInChinese(): string;
  }

  interface SolarDate {
    toYmd(): string;
    getLunar(): LunarDate;
  }

  export const Solar: { fromDate(date: Date): SolarDate };
  export const LunarMonth: {
    fromYm(year: number, month: number): { getDayCount(): number };
  };
}
