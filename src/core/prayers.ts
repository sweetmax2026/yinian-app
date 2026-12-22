export const prayerLabels = {
  joy: '法喜供养',
  refuge: '烦恼皈依',
  confession: '四步忏悔',
  note: '静观随记',
} as const;

export type Prayer = Exclude<keyof typeof prayerLabels, 'note'>;

export const prayers: Prayer[] = ['joy', 'refuge', 'confession'];

export const prayerDescriptions: Record<Prayer, string> = {
  joy: '将清明和喜悦转作供养',
  refuge: '在沮丧或烦躁中安住、皈依',
  confession: '净心、发露、立誓、回向',
};

export const moods = [
  { label: '兴奋清明', prayer: 'joy' },
  { label: '沮丧·想吐槽', prayer: 'refuge' },
  { label: '觉察犯错', prayer: 'confession' },
  { label: '手痒分心', prayer: 'refuge' },
  { label: '任务卡壳', prayer: 'refuge' },
] as const;

export type Mood = (typeof moods)[number]['label'];

export interface ConfessionDetails {
  chantCount: number;
  act: string;
  target: string;
}

export function getPrayerVerses(prayer: 'joy' | 'refuge', name: string) {
  if (prayer === 'joy') return [
    ['看见并承认', '此刻，我心中升起了这份清明（或喜悦、成就感）。'],
    ['破我执念因缘', '我深知，这并非‘我’一人的功劳，而是无量因缘的和合。'],
    ['转贪爱为供养', `弟子${name}，愿将这份最美好的感受，恭敬供养十方三世一切诸佛菩萨，供养上师三宝。`],
    ['转向菩提心', '愿这份安乐与光明，能遍满法界，愿一切沉溺于黑暗与痛苦中的众生，都能分享到我此刻的这份清明与喜悦，愿我们都能以此因缘，共成佛道。'],
  ];
  return [
    ['看见并命名', '我看见了，这股强烈的嗔心（或沮丧、烦躁）又升起来了。这就是无明，这就是我的习气，它让我痛苦。'],
    ['承认无力一心皈依', `弟子${name}，自知无力，无处可逃。唯一心，皈依顶礼十方三宝与根本上师。`],
    ['发愿止恶祈请加持', '我不想再跟随它，不想再将这份痛苦抛给他人而造恶业。祈请佛法僧三宝，赐予我觉察的智慧与安住的力量，让我看清它的虚妄，让我从这情绪中解脱。'],
    ['代众生受苦', '愿我此刻所承受的这份苦，能代一切众生承受同样的烦恼，愿一切众生，都能平息嗔怒，永得安乐清凉。'],
  ];
}

export function confessionText(name: string, act: string, target: string) {
  return `弟子${name}，犯了${act.trim() || '［犯何事］'}，深知错谬，伤害了${target.trim() || '［伤何人］'}，对众生忏悔。`;
}
