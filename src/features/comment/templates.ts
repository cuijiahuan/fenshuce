// 评语模板库：把旧站 PROGRESS_COMMENT_SYSTEM 的写作要求沉淀成可直接套用的句式
// 三条原则：开头必须各不相同、有具体科目细节、给一条可执行建议（不说空话）

import type { ExamAnalysis, ExamStudent } from '@/features/stats/examStats'

export interface CommentTemplate {
  id: string
  group: string
  title: string
  level: 'positive' | 'neutral' | 'attention'
  body: string
}

/** 句首变体：同一模板在不同学生身上轮换开头的说法，避免整班开头撞车 */
const OPENERS = ['这学期', '本学期', '回顾这半年', '一学期下来', '这一段学习']

const ADVICE_BY_SUBJECT: Array<[RegExp, string]> = [
  [/语文|道法|政治|历史|地理/, '建议把课文读出声，日记坚持写下去，语感是读出来的'],
  [/数学/, '每天十分钟口算，把错题重做一遍比刷新题更有效'],
  [/英语/, '每天听读十五分钟，单词要放到句子里记才不会忘'],
  [/科学|物理|化学|生物/, '课本上的实验自己动手做一遍，概念就不会停在纸面上'],
]

export const TEMPLATES: CommentTemplate[] = [
  {
    id: 'progress-1',
    group: '进步明显',
    title: '稳步上升',
    level: 'positive',
    body:
      '这学期最明显的变化在{strong}上——从课堂练习到单元测验，错误在一点点减少，说明方法找对了。{weak}还有空间，{advice}。做事比开学时更有条理，希望这份耐心能一直保持。',
  },
  {
    id: 'progress-2',
    group: '进步明显',
    title: '后程发力',
    level: 'positive',
    body:
      '开学初有些跟不上，最近一个月却明显稳住了，{strong}的表现尤其让人放心。{weak}是下一步的重点，{advice}。只要按现在的节奏走，下次还会有提升。',
  },
  {
    id: 'steady-1',
    group: '稳定优秀',
    title: '稳而有序',
    level: 'positive',
    body:
      '各科成绩保持在一个让人放心的水平，{strong}尤其突出，作业的完成质量一直很稳。学习上不必再追求速度，{advice}会更进一步。继续保持这份自觉。',
  },
  {
    id: 'steady-2',
    group: '稳定优秀',
    title: '安静可靠',
    level: 'positive',
    body:
      '不声张，但每次交上来的东西都经得起看，{strong}的稳定发挥就是证明。{weak}可以再主动一些，{advice}。老师很欣赏你这种踏实的劲头。',
  },
  {
    id: 'weak-sci',
    group: '理科待补',
    title: '理科需加练',
    level: 'neutral',
    body:
      '{weak}是目前最需要补的一科，从卷面看不是不会，而是步骤不熟、算得慢。{advice}，坚持一个月会有明显变化。其他科目基础尚可，把时间向这科倾斜一些是值得的。',
  },
  {
    id: 'weak-lib',
    group: '文科待补',
    title: '文科需积累',
    level: 'neutral',
    body:
      '{weak}拉低了总分，问题主要在积累不够，答题时想得到却写不全。{advice}，这类科目急不得，但要每天有一点。{strong}的优势要保持住。',
  },
  {
    id: 'habit-1',
    group: '习惯待规范',
    title: '习惯需规范',
    level: 'attention',
    body:
      '课堂上的状态时好时坏，作业有几次交得匆忙，卷面上能看出赶工的痕迹。{advice}，先把书写和步骤写完整，分数自然会回来。老师相信你不是能力问题。',
  },
  {
    id: 'habit-2',
    group: '习惯待规范',
    title: '粗心失分',
    level: 'neutral',
    body:
      '这次丢分大多不在难题上，而是看错题、抄错数、漏写单位这类可以避免的错误。{advice}，做题时把关键条件圈出来会好很多。{strong}说明基础是有的，稳一点就能上去。',
  },
  {
    id: 'shy-1',
    group: '性格内向',
    title: '内向少言',
    level: 'neutral',
    body:
      '课堂上很少主动举手，但点名回答时思路是清楚的，说明一直在听。{strong}的成绩也印证了这一点。希望能试着多开口，哪怕只说一句，老师和同学都愿意听。',
  },
  {
    id: 'active-1',
    group: '课堂表现',
    title: '课堂活跃',
    level: 'positive',
    body:
      '课堂上反应快，愿意表达自己的想法，讨论时常常能带动同桌。这份热情很可贵，{advice}，把劲头也用到需要静下来的地方。{strong}的表现说明你有这个能力。',
  },
  {
    id: 'base-1',
    group: '基础薄弱',
    title: '基础需补',
    level: 'attention',
    body:
      '目前{weak}的基础还不够牢，前面的知识点有缺口，新课听起来会吃力。{advice}，先把最基础的部分补上，不急着追进度。老师会利用课余时间帮你梳理。',
  },
  {
    id: 'base-2',
    group: '基础薄弱',
    title: '需家校配合',
    level: 'attention',
    body:
      '这学期学得比较吃力，{weak}的分数反映出基础环节还有明显欠缺。{advice}，也希望家长在家帮忙盯一下每天的学习时间。孩子并不笨，缺的是持续的练习。',
  },
  {
    id: 'leader-1',
    group: '班级服务',
    title: '认真负责',
    level: 'positive',
    body:
      '交给你的班级事务从来没有落下过，值日、收作业都做得很细。学习上{strong}的表现同样稳定。{advice}，把这份责任心也用在自己的薄弱环节上，会很不一样。',
  },
  {
    id: 'talent-1',
    group: '体艺特长',
    title: '特长突出',
    level: 'positive',
    body:
      '在文体活动中很放得开，舞台和操场上的自信是很多同学没有的。学习上{strong}保持得不错，{weak}还需要补一补，{advice}。两者兼顾，你会更出色。',
  },
  {
    id: 'fluct-1',
    group: '成绩波动',
    title: '起伏较大',
    level: 'neutral',
    body:
      '几次测验的分数起伏比较明显，好的时候能进前列，差的时候失分又很集中。{advice}，把每次的错题留下来对比，会发现问题其实很固定。稳定比冲高更重要。',
  },
  {
    id: 'absent-1',
    group: '特殊情况',
    title: '缺考需补',
    level: 'neutral',
    body:
      '本次有科目缺考，总分不能完全反映你的水平。{strong}的成绩说明状态还在，落下的内容需要尽快补上，{advice}。有不清楚的地方随时来问。',
  },
  {
    id: 'steady-3',
    group: '稳定优秀',
    title: '保持领先',
    level: 'positive',
    body:
      '{open}的成绩一直排在前面，{strong}这一科尤其让人放心，失误很少。{weak}虽然不算短板，但要往上走就得在这里下功夫，{advice}。名次之外，更希望你把方法讲给同学听。',
  },
  {
    id: 'allround-1',
    group: '稳定优秀',
    title: '各科均衡',
    level: 'positive',
    body:
      '{open}没有明显的偏科，各科都在中上，这种均衡是很难得的底子。{strong}是相对最亮的一科，{weak}稍微靠后一点，{advice}。均衡的好处是不怕题型变化，继续保持。',
  },
  {
    id: 'progress-3',
    group: '进步明显',
    title: '单科突破',
    level: 'positive',
    body:
      '{open}的进步是看得见的，尤其是{strong}，从最初不太敢下笔到现在能完整写出来。{weak}还需要一点时间，{advice}，别急，按这个势头走下去就行。',
  },
  {
    id: 'weak-sci-2',
    group: '理科待补',
    title: '步骤需规范',
    level: 'neutral',
    body:
      '{open}{weak}的成绩和班里平均差了一截，翻卷子能看出思路是有的，但计算和步骤常常断在半路。{advice}，先求做对再求做快。{strong}说明你的理解力没有问题。',
  },
  {
    id: 'weak-lib-2',
    group: '文科待补',
    title: '答题抓不住要点',
    level: 'neutral',
    body:
      '{open}的失分主要集中在{weak}，阅读能看懂大意，答题时却抓不住要点，作文也偏短。{advice}，每天读一篇短文并写三句话概括。{strong}的优势别丢。',
  },
  {
    id: 'habit-3',
    group: '习惯待规范',
    title: '作业赶工',
    level: 'attention',
    body:
      '{open}的作业有几次是在课间赶出来的，字迹和步骤都跟着潦草了。{advice}，把作业放到回家后的第一件事做，效果会不一样。{strong}的水平说明你完全能做得更好。',
  },
  {
    id: 'shy-2',
    group: '性格内向',
    title: '希望多问一句',
    level: 'neutral',
    body:
      '{open}很少在课上说话，但作业里的思路是清楚的，{strong}的成绩也说明了这一点。{weak}如果有不懂的地方，希望你能主动问一句，老师和同学都不会笑你。',
  },
  {
    id: 'active-2',
    group: '课堂表现',
    title: '热情需要耐心',
    level: 'positive',
    body:
      '{open}在课堂上很活跃，回答问题积极，也愿意帮同学讲题。这份热情如果能配上一点耐心，{weak}会有明显起色，{advice}。{strong}的底子在，值得期待。',
  },
  {
    id: 'base-3',
    group: '基础薄弱',
    title: '补课本例题',
    level: 'attention',
    body:
      '{open}的基础还有比较大的缺口，{weak}的很多题目是卡在前面的知识点上。{advice}，一步一步来，先把课本上的例题弄懂。老师相信只要肯花时间，是能补上来的。',
  },
  {
    id: 'leader-2',
    group: '班级服务',
    title: '做事让人放心',
    level: 'positive',
    body:
      '{open}在班里承担的事情不少，从收作业到组织活动都很上心，同学也愿意听你的。学习上{strong}保持得不错，{weak}还要挤时间补，{advice}。做事和读书，你都值得被信任。',
  },
  {
    id: 'talent-2',
    group: '体艺特长',
    title: '特长亮眼',
    level: 'positive',
    body:
      '{open}在文体方面的表现很亮眼，比赛和演出都能顶上去。学习上{strong}还算稳，{weak}是明显的短板，{advice}。特长是加分项，文化课是底盘，两个都要。',
  },
  {
    id: 'fluct-2',
    group: '成绩波动',
    title: '会做的没拿住',
    level: 'neutral',
    body:
      '{open}的分数像坐过山车，好的时候很亮眼，差的时候又掉得厉害，问题多半出在会做的题没拿住。{advice}，每次考完把失分原因写下来。稳住了，名次自然会回来。',
  },
  {
    id: 'effort-1',
    group: '学习态度',
    title: '态度端正',
    level: 'positive',
    body:
      '{open}的学习态度是没得挑的，作业按时交，错题也认真改，{strong}的成绩就是这段努力的回报。{weak}暂时还没跟上，{advice}，方法比时间更重要一些。',
  },
  {
    id: 'time-1',
    group: '时间管理',
    title: '时间分配吃亏',
    level: 'neutral',
    body:
      '{open}不是不努力，而是时间分配上有点吃亏，{weak}常常留到最后才动笔。{advice}，把最难的一科放在精力最好的时段。{strong}说明你只要投入，就有效果。',
  },
]

export interface TemplateContext {
  strong: string
  weak: string
  advice: string
}

export interface RecommendedTemplate {
  template: CommentTemplate
  reason: string
}

function adviceFor(subject: string): string {
  const hit = ADVICE_BY_SUBJECT.find(([re]) => re.test(subject))
  return hit ? hit[1] : '把错题整理成小册子，每周回看一次'
}

/** 取该生相对班级平均最占优与最薄弱的科目 */
export function buildContext(student: ExamStudent, analysis: ExamAnalysis): TemplateContext {
  const diffs = analysis.subjectStats
    .map((stat) => {
      const score = student.scores[stat.subject]
      return { subject: stat.subject, diff: typeof score === 'number' ? score - stat.average : Number.NEGATIVE_INFINITY }
    })
    .filter((d) => Number.isFinite(d.diff))
    .sort((a, b) => b.diff - a.diff)

  const strong = diffs[0]?.subject ?? analysis.subjects[0] ?? '各科'
  const weak = diffs[diffs.length - 1]?.subject ?? analysis.subjects[0] ?? '薄弱科目'
  return { strong, weak, advice: adviceFor(weak) }
}

export function fillTemplate(body: string, ctx: TemplateContext, index = 0): string {
  const opener = OPENERS[((index % OPENERS.length) + OPENERS.length) % OPENERS.length]
  return body
    .replace(/\{open\}/g, opener)
    .replace(/\{strong\}/g, ctx.strong)
    .replace(/\{weak\}/g, ctx.weak)
    .replace(/\{advice\}/g, ctx.advice)
}

/**
 * 给一个学生推荐三条模板。
 * 用序号轮换首条，避免整班评语开头撞车——这是旧 prompt 里最强调的一条。
 */
export function recommendTemplates(
  student: ExamStudent,
  analysis: ExamAnalysis,
  index: number,
): RecommendedTemplate[] {
  const ctx = buildContext(student, analysis)
  const avg = student.average
  const hasAbsent = student.absentSubjects.length > 0

  const pool: Array<{ id: string; reason: string }> = []
  const push = (id: string, reason: string) => {
    if (!pool.some((p) => p.id === id)) pool.push({ id, reason })
  }

  if (hasAbsent) push('absent-1', '有科目缺考，总分不能反映真实水平')

  if (avg >= 90) {
    push('steady-1', '平均分 90 以上，属于稳定优秀')
    push('steady-2', '成绩稳定，适合"踏实型"表述')
    push('steady-3', '名次靠前，可写"保持领先"')
    push('allround-1', '各科均衡，没有明显偏科')
    push('leader-1', '可在评语中体现责任心')
    push('leader-2', '班干部或常帮同学的学生可用')
    push('talent-1', '有体艺特长时可用')
  } else if (avg >= 75) {
    push('progress-1', '整体不错，可写"稳中有进"')
    push('progress-2', '近期状态回升时用这条')
    push('progress-3', '单科进步明显时用这条')
    push('steady-2', '成绩稳定，适合"踏实型"表述')
    push('fluct-1', '分数有起伏时可用')
    push('fluct-2', '起伏大、失分集中时用')
  } else if (avg >= 60) {
    push('habit-1', '需要提醒学习习惯')
    push('habit-2', '中等水平，多为细节失分')
    push('habit-3', '作业赶工、字迹潦草时用')
    push('time-1', '时间分配不合理时用')
    push('effort-1', '态度好但方法待调整时用')
    push('progress-2', '近期状态回升时用这条')
  } else {
    push('base-1', '平均分偏低，需从基础补起')
    push('base-2', '需要家校配合时用这条')
    push('base-3', '基础缺口较大时用这条')
    push('habit-3', '作业赶工、字迹潦草时用')
    push('effort-1', '态度好但方法待调整时用')
  }

  // 偏科判断：相对班均差距超过 8 分
  const diffs = analysis.subjectStats.map((stat) => {
    const score = student.scores[stat.subject]
    return typeof score === 'number' ? score - stat.average : 0
  })
  const worst = Math.min(...diffs)
  if (worst <= -8) {
    if (/语文|道法|政治|历史|英语/.test(ctx.weak)) {
      push('weak-lib', `${ctx.weak}低于班均 ${Math.abs(Math.round(worst))} 分`)
      push('weak-lib-2', `${ctx.weak}拉分明显，可写"积累不足"`)
    } else {
      push('weak-sci', `${ctx.weak}低于班均 ${Math.abs(Math.round(worst))} 分`)
      push('weak-sci-2', `${ctx.weak}步骤不熟，可写"需加练"`)
    }
  }

  push('shy-1', '如需强调课堂参与')
  push('shy-2', '内向、少发言时用这条')
  push('active-1', '如需体现课堂表现')
  push('active-2', '课堂活跃、爱发言时用这条')
  push('talent-1', '有体艺特长时可用')
  push('talent-2', '文体比赛有表现时用')

  const rotate = pool.length ? index % pool.length : 0
  const ordered = [...pool.slice(rotate), ...pool.slice(0, rotate)].slice(0, 3)

  return ordered.map(({ id, reason }) => {
    const template = TEMPLATES.find((t) => t.id === id)!
    return { template, reason }
  })
}
