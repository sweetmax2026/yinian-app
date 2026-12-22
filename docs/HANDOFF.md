这份交接文档已经整合了你最初的产品方案、前几轮原型验证后的全部定稿变更，以及可直接落地的工程架构。建议你在反重力（Antigravity）新建项目后，直接将其保存为根目录下的 docs/HANDOFF.md，作为整个项目的上下文基准。

「一念 · 日常修心」全栈开发交接文档（V2.0 定稿）

一、项目定位与四条不可妥协的设计红线

⚬ 产品定位：低噪音、有次第、无负罪感的个人日常修心与佛经系统学习容器（Mobile-First 响应式 Web / PWA，一套代码适配手机主屏幕与电脑浏览器，纯个人离线优先工具，零社交）。
⚬ 四条设计红线（任何功能与文案均不得违背）：
  1. 零惩罚与反断签：绝不展示“已连续坚持 X 天”，不设漏打标红或“已逾期”，所有记录仅做正向累积。
  2. 去小红点与去社交：全局无未读角标、无排行榜、无社区动态、无推送轰炸。
  3. 允许 70 分完成：哪怕只读 1 小节经文或只静坐 2 分钟（正修超 1 分钟退出），均完整记入修习。
  4. 单线程黑箱原则：进入「单节阅读器」或「5 分钟小止观」后，自动隐藏导航栏与一切次要入口，物理降噪。

二、前期原型已验证并定稿的关键变更（重要）

以下 3 项是在交互原型实测后敲定的最新方案，开发时严格以此为准：

1. 信息架构减法（方案一）：
  ⚬ 「当下」首页：只保留顶部微状态 + 居中的「5 分钟小止观」呼吸圆环（时长/法门参数默认收起）+ 底部的「30 秒裂缝急救条」，确保打开 App 零任务压迫感。
  ⚬ 早晚课定课流：整体移至「经卷」页顶部作为唯一时段引导卡片（早课 / 随时续读 / 晚课），与下方的在修经卷及书架形成自然动线。
2. 高对比度浓墨视觉（修正字太细、发虚问题）：
  ⚬ 宣纸底色偏暖暗，文字严禁使用发虚的浅灰与过细字重。全站主文字加深至浓墨 #1F1E1C，次要文字不浅于 #595651，经文阅读基准字号 18px 衬线体。
3. 放弃纯算法合成，改用实录木鱼音频：
  ⚬ 纯 JS 数学合成易产生塑料感与电子音，已选定实录单声素材 木鱼4G(Muyu4G)_爱给网_aigei_com.mp3（单声干净、无杂音、无开头静音延迟），通过离线 ffmpeg 压制或 Web Audio 低通/降调做温润柔化处理。

三、推荐技术栈与目录结构

推荐技术栈

⚬ 前端框架：Vite + React 18/19 + TypeScript
⚬ 样式方案：Tailwind CSS + CSS Variables（集中管理宣纸/青石/深炭灰三套主题 Token）
⚬ PWA 与离线：vite-plugin-pwa（Workbox 缓存静态资源与经卷 JSON，支持添加到主屏幕全屏运行）
⚬ 本地存储：Dexie.js（封装 IndexedDB，支持海量经卷进度、高亮批注、复盘记录，并提供 JSON 全量导入导出）
⚬ 农历计算：lunar-javascript（精准计算农历日期及每月六斋日：初八、十四、十五、二十三、二十九/三十，自动处理大小月顺延）

建议目录结构

yinian-app/
├── docs/
│   └── HANDOFF.md                 # 本交接文档
├── public/
│   ├── audio/
│   │   └── muyu.mp3               # 处理后的实录木鱼单声（约 15-30KB）
│   ├── icons/                     # PWA 192x192 / 512x512 / apple-touch-icon
│   └── data/
│       └── scriptures/            # 按经典拆分的懒加载 JSON（不打进首屏 bundle）
│           ├── catalog.json       # 6部经典元数据与目录树
│           ├── weimojie.json      # 《维摩诘所说经》
│           ├── xiaozhiguan.json   # 《童蒙止观》
│           └── ...
├── src/
│   ├── styles/
│   │   ├── tokens.css             # 颜色、字号、字体、宣纸肌理变量
│   │   └── global.css
│   ├── core/
│   │   ├── audioEngine.ts         # 实录木鱼播放引擎（含静音微光事件分发）
│   │   ├── wakeLock.ts            # Screen Wake Lock 封装（含切后台自动重连）
│   │   ├── db.ts                  # Dexie IndexedDB 定义与 JSON 导入导出
│   │   └── lunar.ts               # 农历与六斋日排期工具
│   ├── store/                     # 全局状态（主题、声音模式、当前在修经卷、计时器）
│   ├── components/
│   │   ├── Layout/                # 响应式壳子（<768px 底栏 / >=768px 左侧窄边栏）
│   │   ├── AmbientGlow.tsx        # 静音微光：屏幕边缘柔和暖光脉动层
│   │   ├── CrackDrawer.tsx        # 30秒裂缝急救半屏抽屉
│   │   ├── ConfessionCard.tsx     # 晚课步进式四步轻忏悔卡片
│   │   └── MeditationModal.tsx    # 5分钟小止观全屏状态机
│   ├── pages/
│   │   ├── NowPage.tsx            # 「当下」首页
│   │   ├── ScripturePage.tsx      # 「经卷」页（顶部早晚课 + 书架）
│   │   ├── ReaderPage.tsx         # 单节沉浸阅读器（无底栏）
│   │   ├── PureDayPage.tsx        # 「清净」日运行页
│   │   └── TracePage.tsx          # 「心迹」正向沉淀与设置页
│   └── types/
│       └── index.ts               # 核心 TypeScript 数据结构


四、视觉 Design Tokens 与响应式规范

1. 色彩与肌理（src/styles/tokens.css）

:root {
  /* 日间宣纸默认主题（>=35% 留白） */
  --bg-page: #F7F5F0;
  --bg-surface: #FCFBF8;
  --bg-subtle: #EFECE5;
  --border-hairline: rgba(31, 30, 28, 0.09);

  /* 高对比度浓墨文字体系 */
  --text-strong: #141311;          /* 标题、关键按钮 */
  --text-primary: #1F1E1C;         /* 正文、经文原文 */
  --text-secondary: #595651;       /* 说明文案、次要标签（严禁再淡） */
  --text-muted: #78746D;           /* 仅用于极次要时间戳 */

  /* 低饱和点缀 */
  --accent-ochre: #9A6B4C;         /* 暖赭：高亮、进度线、选中态 */
  --accent-ochre-bg: rgba(154, 107, 76, 0.12);
  --accent-celadon: #5F7A6E;       /* 淡青：清净日胶囊、完成态 */

  /* 字体层级 */
  --font-serif: "Songti SC", "Noto Serif SC", "STSong", Georgia, serif;
  --font-sans: -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif;
}

/* 清净日主题 */
[data-theme="pureday"] {
  --bg-page: #F2F4F1;
  --bg-surface: #F9FBF8;
  --bg-subtle: #E6EBE4;
}

/* 止观/夜间态 */
[data-theme="meditation"] {
  --bg-page: #141413;
  --text-primary: #DFDCD4;
  --text-secondary: #9E9A90;
}

/* 善出定柔和回暖态（transition: background-color 8s ease） */
[data-theme="meditation-awaken"] {
  --bg-page: #24211E;
}


⚬ 宣纸肌理：全局 body::before 叠加一层 pointer-events: none; opacity: 0.025; 的极淡 SVG feTurbulence 纤维噪点层，消除纯色平感。
⚬ 字号与字重：经文原文基准 18px（支持 Aa 切换 16 / 18 / 20px），行高 1.95，字距 0.04em，字重 400；卡片标题与主按钮字重 500–600。

2. 响应式断点

⚬ 手机端（< 768px）：底部固定 4-Tab 导航（适配 env(safe-area-inset-bottom)），单列流式排布。
⚬ 平板/电脑端（>= 768px）：左侧极简窄边栏（宽 72px 或 180px）+ 右侧居中限宽画布（560px–680px）；「清净」页切为左 38% / 右 62% 双栏。
⚬ 宽屏阅读（>= 1024px）：单节阅读器展开译注时，自动切为左右双栏对照（左原文、右译注与心笔记）。

五、实录木鱼音频引擎与防休眠规范

1. 素材预处理（放入 public/audio/muyu.mp3）

已准备原声文件 木鱼4G(Muyu4G)_爱给网_aigei_com.mp3。因原声略偏清亮，建议在终端用 ffmpeg 预处理为更温润低沉的版本（若偏好原声清亮感可略过滤镜直接改名放入）：

ffmpeg -i "木鱼4G(Muyu4G)_爱给网_aigei_com.mp3" \
  -af "asetrate=44100*0.86,aresample=44100,lowpass=f=1400,volume=0.85" \
  -b:a 128k public/audio/muyu.mp3


2. 播放引擎逻辑（src/core/audioEngine.ts）

⚬ 使用 Web Audio API 预解码 muyu.mp3 为 AudioBuffer（加载失败时降级为 HTMLAudioElement），实现零延迟触发。
⚬ 首次交互解锁：任何按钮点击（尤其是“开始止观”和顶部声音切换按钮）同步调用 audioContext.resume()。
⚬ 播放方法签名：
  ⚬ playStrike({ volume?: number, rate?: number })：支持单声轻敲；善出定唤醒时调用两次（间隔 1500ms，第一次 volume: 0.45，第二次 volume: 0.75，实现由弱渐入）。
  ⚬ 若全局处于「静音微光」模式，不发声，自动触发 AmbientGlow 组件在屏幕四边做一次柔和的暖光脉动（约 1.2s 缓入缓出）。
⚬ 全部触发锚点：
  ⚬ 止观：切边界（1 声）→ 调身（1 声）→ 调息 3 次吐浊气每次呼气起点（共 3 声）→ 进入正修（1 声）→ 正修全程静默 → 善出定唤醒（间隔 1.5s 渐入慢敲 2 声）→ 善出定收尾（1 声）。
  ⚬ 日常：读完 1 节（1 声）、1 分钟无聊戒断观察完成（1 声）、清净日收官（1 声）、切换回木鱼模式试音（1 声）。

六、四大页面交互规格与核心数据结构

1. 页面与状态机要点

⚬ 「当下」首页：
  ⚬ 顶栏：左（公历 + 农历，清净日显示淡青胶囊「今日清净日」）；右（木鱼声 / 静音微光切换）。
  ⚬ 主视觉：居中柔和呼吸律动磨砂圆环（点击直接进入止观；桌面端支持 Space 键启动）。下方一行极轻小字显示当前配置（如 5 分钟 · 系缘鼻端 ▾），点击展开切换时长（3 / 5 / 10 / 15 分，仅伸缩正修阶段）与法门（系缘鼻端 / 数息 1–10 / 观念头来去）。
  ⚬ 底部急救条：「手痒或卡壳？卡出 30 秒裂缝」→ 升起半屏抽屉，立即启动 30 秒环形倒计时 + 5 个单选触发标签（任务卡壳 / 无聊手痒 / 怕漏消息 / 情绪烦躁 / 习惯反射）。倒计时结束或点“我清醒了”后，呈现完全等宽、等色阶、无主次暗示的两个按钮：「冲动散了，回去做事」和「我清醒地决定去看一眼」，任选其一均记录 1 次正向清醒裂缝。
⚬ 「经卷」页与单节阅读器：
  ⚬ 顶部时段定课卡：早课（05:00–13:00，含 1 分钟 3 次吐浊气可跳过 → 续读 → 可选观照小边界）；午间随时续读（13:00–19:00）；晚课（19:00–02:00，含 3 分钟脱戏服止观 → 回顾/续读 → 二选一无评判微复盘：记一句清醒瞬间 / 步进式四步轻忏悔卡片[看见事实 → 接纳当下 → 轻放自责 → 温柔起念]）。
  ⚬ 书架规则：预置 6 部经典（《童蒙止观》《入菩萨行论》《维摩诘所说经》《妙法莲华经》《心经》《金刚经》），同时处于「在修」状态上限为 2 部。
  ⚬ 阅读器：全屏隐藏底栏；顶部 2px 细进度线 + 目录 + Aa 字号设置；生僻字/专名带淡虚线，点击弹出防边缘溢出释义气泡；轻点任意段落浮出微工具条（暖赭高亮 / 摘录写一句心笔记）；译注默认折叠（可设默认展开），含「关联微实操提示」一键带入止观作为开场起念句；底部主按钮「本节已读」→ 敲 1 声木鱼，原地变形为「心很静，再读一节 →」与「今日止步，回到当下」。
⚬ 「5 分钟小止观」全屏状态机（顶部 5 颗微光点，支持设置中开启 5x 调试加速）：
  1. 切边界（30s）：渐暗，开场起念句 + 收手机/推键盘提示。
  2. 调身（30s）：每 8s 依次淡入三句姿势提示（坐前三分之二踩实 / 脊背轻立沉肩 / 闭眼或垂帘）。
  3. 调息（30s）：光环按 4s 吸 / 6s 呼引导 3 次开口吐浊气。
  4. 正修（默认 3min，随总时长伸缩）：极暗屏 + 极缓呼吸点 + 法门淡字，全程静默；单击仅显示 3 秒提示“长按底部 2 秒提前结束”；长按底部 2 秒渲染细进度条平滑退出（超 1 分钟即计入有效修习）。
  5. 善出定（30s）：渐入慢敲 2 声 + 底色 8s 渐暖至 #24211E，依次提示动手指脚趾、晃肩、搓手捂眼、慢睁眼；收尾敲 1 声后呈现「回到当下」。
⚬ 「清净」页：
  ⚬ 六斋日提示 + 自定义排期；开启前勾选轻契约（无成败勾选框，顶部常驻「今天按 70 分执行即圆满，不与自己较劲」）。
  ⚬ 核心组件：「停下来观察 1 分钟」无聊戒断观察卡（4 个体感标签 → 觉察引导词 + 60 秒呼吸计时 + 结束敲 1 声）。
  ⚬ 五段式时间轴（仅柔和点亮当前时段，上午时段内嵌直达读经与止观入口）+ 晚间选填一句话收官卡。
⚬ 「心迹」页：
  ⚬ 正向累积面板（读经节数 / 止观分钟 / 清醒裂缝 / 清净日数）、完结经卷书脊墙、批注与复盘时间流、近 30 天裂缝前 2 高频触发点洞察、木鱼音量/时段/调试设置、JSON 一键备份导入导出。

2. 核心 TypeScript 数据结构（src/types/index.ts）

// 经卷单节数据（按文件懒加载）
export interface ScriptureSection {
  id: string;                      // 如 "wmj-01-04"
  chapterTitle: string;            // 品/章名，如 "佛国品第一"
  sectionIndex: number;            // 全经第几节（1-based）
  title: string;                   // 小节标题
  estimatedMinutes: number;        // 预计阅读分钟（3-5）
  paragraphs: string[];            // 原文分段数组（支持按段高亮与批注）
  glossary: Record<string, {       // 生僻字/专名释义表
    pinyin: string;
    meaning: string;
  }>;
  translation: string;             // 现代白话译文
  keyTakeaways: string[];          // 1-2句核心要义
  microPractice?: {                // 关联微实操（可一键带入止观）
    prompt: string;
    recommendedMethod?: MeditationMethod;
  };
}

export type MeditationMethod = 'nose' | 'breath_count' | 'thoughts';

// 本地正向沉淀记录（存于 IndexedDB）
export interface PracticeLog {
  id?: number;
  type: 'reading' | 'meditation' | 'crack' | 'boredom_observe' | 'reflection' | 'pureday_close';
  timestamp: number;
  dateKey: string;                 // YYYY-MM-DD（仅用于按日归组，不计算连胜/断签）
  payload: Record<string, unknown>;
}

export interface ReadingNote {
  id?: number;
  scriptureId: string;
  sectionId: string;
  paragraphIndex: number;
  quote: string;
  note?: string;                   // 为空则代表纯高亮
  createdAt: number;
}


七、真机与 PWA 避坑清单（重点针对 iOS Safari）

在反重力进入真机联调时，请逐项验证以下 5 个高频坑点：

1. iOS 实体静音键：HTML5 <audio> 与 Web Audio 在 iOS 拨下侧边静音键后可能无声，属于系统机制；需确保「静音微光」足够清晰，且在设置里可一键切换。
2. Wake Lock 切后台失效：浏览器切后台后会自动释放 Screen Wake Lock，必须在 document.addEventListener('visibilitychange', ...) 中监听回到前台时，若仍在止观态则自动重新申请。
3. 长按 2 秒退出防系统菜单：手机端长按底部退出区域容易触发 iOS 选中文本或弹出菜单，该容器必须加 user-select: none; -webkit-touch-callout: none; touch-action: none;。
4. 底部安全区与键盘顶起：底部 4-Tab 栏和抽屉弹窗必须加 padding-bottom: env(safe-area-inset-bottom)；弹窗内写笔记时注意使用 100dvh 替代 100vh 防止软键盘遮挡。
5. 经卷数据按需加载：6 部经典未来总字数会达数十万字，务必放 public/data/scriptures/*.json 按需 fetch 并由 Service Worker 缓存，切勿 import 进主 JS 包。

八、反重力分阶段开发计划 & 首条启动指令

建议推进节奏

⚬ Phase 1（搭骨架与感官基础）：初始化 Vite + React + TS + Tailwind + PWA；落地 tokens.css、响应式 4-Tab 壳子、audioEngine.ts（接入 muyu.mp3）、wakeLock.ts 和 AmbientGlow.tsx。
⚬ Phase 2（核心闭环）：完成「当下」首页 + 30 秒裂缝急救 +「5 分钟小止观」五阶段全屏状态机，手机浏览器直连验证止观与声音手感。
⚬ Phase 3（经卷与清净日）：完成 Dexie 存储、经卷书架与早晚课卡片、单节沉浸阅读器（含生僻字气泡、点段高亮批注、一键带入止观）、清净日运行页与农历六斋日计算。
⚬ Phase 4（心迹、PWA 与全量语料）：完成「心迹」正向统计与 JSON 备份、配置 PWA 图标与离线缓存，最后按 JSON Schema 批量导入 6 部经典全文。

可直接复制给反重力的首条开发指令

你现在接手「一念 · 日常修心」Mobile-First 响应式 Web / PWA 应用的正式工程开发。请先完整阅读项目根目录下的 docs/HANDOFF.md，严格遵守其中的四条设计红线、方案一信息架构（当下首页只留小止观与 30 秒裂缝，早晚课移至经卷页顶部）以及高对比度浓墨视觉规范。

请先执行 Phase 1 任务，不要一次性把所有页面写得粗糙，先把地基打扎实：

1. 初始化 Vite + React + TypeScript + Tailwind CSS + vite-plugin-pwa + dexie + lunar-javascript 项目结构；
2. 按 HANDOFF.md 创建 src/styles/tokens.css（宣纸/青石/深炭灰/善出定四套主题变量 + 极淡宣纸噪点层 + 浓墨高对比度字色）与响应式 4-Tab 布局壳子（<768px 适配安全区的底栏，>=768px 左侧窄边栏 + 右侧 620px 居中画布）；
3. 实现 src/core/audioEngine.ts（基于 Web Audio API 加载 public/audio/muyu.mp3 实录音频，支持音量/语速微调、善出定渐入双敲，以及静音微光模式下的 AmbientGlow 边缘暖光脉动）和 src/core/wakeLock.ts（含 visibilitychange 自动重连）；
4. 先把「当下」首页做完整可交互，顶部预留木鱼试音/静音切换按钮，方便我在本地和手机真机上第一时间验证视觉清晰度与木鱼听感。

完成后列出启动方式和需要注意的音频文件放置路径。

等你把 木鱼4G(Muyu4G)_爱给网_aigei_com.mp3 放到反重力项目的 public/audio/muyu.mp3，直接把上面这段指令发给反重力就能顺畅开干了。后续在反重力开发过程中，如果需要批量切分《维摩诘经》《童蒙止观》等经典的标准化 JSON 数据，随时回来找我帮你生成。