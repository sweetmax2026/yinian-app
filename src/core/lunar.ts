import { LunarMonth, Solar } from 'lunar-javascript';

export function getDayInfo(date: Date) {
  const solar = Solar.fromDate(date);
  const lunar = solar.getLunar();
  const lunarMonth = LunarMonth.fromYm(lunar.getYear(), lunar.getMonth());
  const day = lunar.getDay();
  const lastDay = lunarMonth.getDayCount();
  return {
    dateKey: solar.toYmd(),
    solarLabel: `${date.getMonth() + 1}月${date.getDate()}日 · 周${'日一二三四五六'[date.getDay()]}`,
    lunarLabel: `农历${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
    isPureDay: [8, 14, 15, 23, lastDay - 1, lastDay].includes(day),
  };
}
