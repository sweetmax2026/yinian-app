import { LunarMonth, Solar } from 'lunar-javascript';

export const purePresets = [
  ['six', '农历六斋日'],
  ['ten', '农历十斋日'],
  ['full-new', '朔望斋'],
  ['festival', '佛诞 · 观音斋'],
  ['saturday', '每周六'],
  ['sunday', '每周日'],
] as const;

export type PurePreset = typeof purePresets[number][0];
export const defaultPurePresets: PurePreset[] = ['six'];

const festivals = new Map([
  ['2-19', '观音诞'], ['4-8', '佛诞'], ['6-19', '观音成道'],
  ['7-15', '佛欢喜日'], ['9-19', '观音出家'], ['12-8', '佛成道日'],
]);

export function getDayInfo(date: Date, presets: readonly PurePreset[] = defaultPurePresets, personalDates: readonly string[] = []) {
  const solar = Solar.fromDate(date);
  const lunar = solar.getLunar();
  const lunarMonth = LunarMonth.fromYm(lunar.getYear(), lunar.getMonth());
  const day = lunar.getDay();
  const lastDay = lunarMonth.getDayCount();
  const weekday = date.getDay();
  const dateKey = solar.toYmd();
  const festival = festivals.get(`${lunar.getMonth()}-${day}`);
  const pureLabels: string[] = [];
  if (presets.includes('six') && [8, 14, 15, 23, lastDay - 1, lastDay].includes(day)) pureLabels.push('六斋清净日');
  if (presets.includes('ten') && [1, 8, 14, 15, 18, 23, 24, lastDay - 2, lastDay - 1, lastDay].includes(day)) pureLabels.push('十斋日');
  if (presets.includes('full-new') && (day === 1 || day === 15)) pureLabels.push('朔望斋');
  if (presets.includes('festival') && festival) pureLabels.push(festival);
  if ((presets.includes('saturday') && weekday === 6) || (presets.includes('sunday') && weekday === 0)) pureLabels.push('周末清净日');
  if (personalDates.includes(dateKey)) pureLabels.push('个人清净日');

  const solarDate = `${date.getMonth() + 1}月${date.getDate()}日`;
  const weekdayLabel = `周${'日一二三四五六'[weekday]}`;
  const lunarMonthLabel = `${lunar.getMonthInChinese()}月`;
  return {
    dateKey, solarDate, weekdayLabel, solarLabel: `${solarDate} · ${weekdayLabel}`,
    lunarDay: day === 1 ? lunarMonthLabel : lunar.getDayInChinese(),
    lunarLabel: `农历${lunarMonthLabel}${lunar.getDayInChinese()}`,
    isPureDay: pureLabels.length > 0, pureLabels,
  };
}

export function dateFromKey(key: string) {
  return new Date(`${key}T12:00:00`);
}

export function getMonthRange(year: number, month: number) {
  const first = new Date(year, month, 1, 12);
  const last = new Date(year, month + 1, 0, 12);
  const start = getDayInfo(first, []);
  const end = getDayInfo(last, []);
  return {
    title: `${year}年${month + 1}月`,
    days: last.getDate(), leading: (first.getDay() + 6) % 7,
    startKey: start.dateKey,
    solarRange: `${dottedDate(start.dateKey)} – ${dottedDate(end.dateKey)}`,
    lunarRange: `${start.lunarLabel}至${end.lunarLabel.slice(2)}`,
  };
}

export function dottedDate(key: string) {
  return key.replaceAll('-', '.');
}
