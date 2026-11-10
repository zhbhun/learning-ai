/**
 * 范例介绍：SKILL.md frontmatter 校验器。
 * 演示内容：按 agentskills.io Agent Skills 规范，把一份 frontmatter 判为「合规 / 不合规」，
 * 并给出不影响判定的写法或可移植性建议。
 * 输入：Controls 中的六个规范字段（name、description、license、compatibility、metadata、
 * allowed-tools）、「额外字段名」实验槽位与「所在目录名」。
 * 操作：修改任意字段或目录名，横幅、读数与画布右侧的 frontmatter 预览立即更新。
 * 预期结果：绿横幅 = 合规，客户端会加载该技能；红横幅 = 不合规，客户端跳过该技能、
 * 继续加载其余技能与组件类型；读数逐条列出违规与建议。
 * 阅读主线：buildFrontmatterMapping 把输入整理成键值映射（空字符串视为未声明），
 * validateFrontmatter 是规则真源——依次判定 name（字符集 / 长度 / 连字符 / 与目录同名）、
 * description（必填 / 非空 / 1024 上限）、可选字段类型与长度、metadata 值类型，
 * 最后对非规范字段给可移植性建议。画布只负责呈现判定结果。
 */
import {
  createResizeObserver,
  readCanvasSize,
} from '../../assets/canvas-runtime.js';

/** Agent Skills 规范定义的全部 frontmatter 字段；之外的键只触发建议，不参与判定。 */
export const KNOWN_FIELDS: ReadonlySet<string> = new Set([
  'name',
  'description',
  'license',
  'compatibility',
  'metadata',
  'allowed-tools',
]);

export interface ValidatorInput {
  name: string;
  description: string;
  license: string;
  compatibility: string;
  metadata: Record<string, unknown>;
  allowedTools: string;
  extraField: string;
  directory: string;
}

export interface FrontmatterIssue {
  field: string;
  message: string;
}

export interface FrontmatterVerdict {
  compliant: boolean;
  violations: FrontmatterIssue[];
  advices: FrontmatterIssue[];
  name: string | null;
  directoryMatch: boolean | null;
  recognizedFields: number;
  descriptionLength: number | null;
}

/**
 * 把 Controls 输入整理成 frontmatter 键值映射。
 * 空字符串的可选字段视为「未声明」；name 与 description 始终写入，
 * 让校验器用规范口径报告「缺少必填字段」而不是静默通过。
 */
export function buildFrontmatterMapping(
  input: ValidatorInput,
): Record<string, unknown> {
  const mapping: Record<string, unknown> = {};
  mapping.name = input.name;
  mapping.description = input.description;
  if (input.license.trim() !== '') {
    mapping.license = input.license;
  }
  if (input.compatibility.trim() !== '') {
    mapping.compatibility = input.compatibility;
  }
  if (input.allowedTools.trim() !== '') {
    mapping['allowed-tools'] = input.allowedTools;
  }
  const extra = input.extraField.trim();
  // 额外字段只在与规范字段不重名时写入，避免覆盖真正的字段。
  if (extra !== '' && !KNOWN_FIELDS.has(extra)) {
    mapping[extra] = '演示值';
  }
  const metadata = input.metadata ?? {};
  if (Object.keys(metadata).length > 0) {
    mapping.metadata = { ...metadata };
  }
  return mapping;
}

export function validateFrontmatter(
  mapping: Record<string, unknown>,
  directory: string,
): FrontmatterVerdict {
  const violations: FrontmatterIssue[] = [];
  const advices: FrontmatterIssue[] = [];

  // name：必填，且是 frontmatter 里唯一与文件系统绑定的字段——必须与所在目录同名。
  let name: string | null = null;
  if (!('name' in mapping) || mapping.name === null) {
    violations.push({
      field: 'name',
      message: '缺少必填字段 name。',
    });
  } else if (typeof mapping.name !== 'string') {
    violations.push({
      field: 'name',
      message: 'name 必须是字符串。',
    });
  } else {
    name = mapping.name;
    if (name.length === 0) {
      violations.push({
        field: 'name',
        message: 'name 不能为空：长度必须在 1-64 字符之间。',
      });
    } else {
      if (name.length > 64) {
        violations.push({
          field: 'name',
          message: `name 长度 ${name.length}，超过 64 字符上限。`,
        });
      }
      // 字符集与首尾规则合在一个判定里：小写字母、数字、连字符，
      // 不能以连字符开头或结尾。注意句点不在字符集内。
      if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(name)) {
        violations.push({
          field: 'name',
          message:
            'name 只能包含小写字母、数字和连字符，且不能以连字符开头或结尾。',
        });
      }
      if (name.includes('--')) {
        violations.push({
          field: 'name',
          message: 'name 不允许连续连字符（--）。',
        });
      }
      const directoryName = directory.trim();
      if (directoryName === '') {
        violations.push({
          field: 'name',
          message: '所在目录名为空：SKILL.md 必须位于与 name 同名的目录中。',
        });
      } else if (name !== directoryName) {
        violations.push({
          field: 'name',
          message: `name 必须与所在目录名一致：目录是「${directoryName}」，name 是「${name}」。`,
        });
      }
    }
  }

  // description：必填，是启动时唯一替代理做「是否激活」决定的触发面。
  let descriptionLength: number | null = null;
  if (!('description' in mapping) || mapping.description === null) {
    violations.push({
      field: 'description',
      message: '缺少必填字段 description。',
    });
  } else if (typeof mapping.description !== 'string') {
    violations.push({
      field: 'description',
      message: 'description 必须是字符串。',
    });
  } else {
    descriptionLength = mapping.description.length;
    if (mapping.description.trim() === '') {
      violations.push({
        field: 'description',
        message: 'description 不能为空：至少说明这个技能做什么、何时使用。',
      });
    } else if (mapping.description.length > 1024) {
      violations.push({
        field: 'description',
        message: `description 长度 ${mapping.description.length}，超过 1024 字符上限。`,
      });
    } else if (mapping.description.length < 20) {
      // 写法建议：过短的描述通常承载不了「做什么 + 何时用」，但不影响判定。
      advices.push({
        field: 'description',
        message:
          'description 过短：规范建议写清「做什么 + 何时用」，并包含帮助代理识别任务的关键词。',
      });
    }
  }

  // license：可选字符串——许可名称或指向捆绑许可文件的引用，语法不校验。
  if (
    'license' in mapping &&
    mapping.license !== null &&
    typeof mapping.license !== 'string'
  ) {
    violations.push({
      field: 'license',
      message: 'license 必须是字符串：许可名称或指向捆绑许可文件的引用。',
    });
  }

  // compatibility：可选，提供时长度 1-500；规范明确多数技能不需要它。
  if (
    'compatibility' in mapping &&
    mapping.compatibility !== null &&
    typeof mapping.compatibility !== 'string'
  ) {
    violations.push({
      field: 'compatibility',
      message: 'compatibility 必须是字符串。',
    });
  } else if (
    typeof mapping.compatibility === 'string' &&
    mapping.compatibility.length > 500
  ) {
    violations.push({
      field: 'compatibility',
      message: `compatibility 长度 ${mapping.compatibility.length}，超过 500 字符上限。`,
    });
  }

  // metadata：可选，值必须全部是字符串——YAML 里不加引号的 1.0 会被解析成数字。
  if (
    'metadata' in mapping &&
    mapping.metadata !== null &&
    (typeof mapping.metadata !== 'object' ||
      Array.isArray(mapping.metadata))
  ) {
    violations.push({
      field: 'metadata',
      message: 'metadata 必须是键值映射。',
    });
  } else if (typeof mapping.metadata === 'object' && mapping.metadata !== null) {
    for (const [key, value] of Object.entries(mapping.metadata)) {
      if (typeof value !== 'string') {
        violations.push({
          field: `metadata["${key}"]`,
          message: `metadata["${key}"] 的值必须是字符串；YAML 会把不加引号的 1.0、true 之类解析为非字符串。`,
        });
      }
    }
  }

  // allowed-tools：可选，空格分隔的工具列表字符串；实验性，各实现支持不一。
  if (
    'allowed-tools' in mapping &&
    mapping['allowed-tools'] !== null &&
    typeof mapping['allowed-tools'] !== 'string'
  ) {
    violations.push({
      field: 'allowed-tools',
      message: 'allowed-tools 必须是空格分隔的工具列表字符串。',
    });
  }

  // 非规范字段：规范未定义其处理方式，客户端自行决定——只建议，不判违规。
  for (const key of Object.keys(mapping)) {
    if (!KNOWN_FIELDS.has(key)) {
      advices.push({
        field: key,
        message:
          '不是 Agent Skills 规范字段：规范未定义其处理方式，各客户端自行决定；面向可移植分发的技能建议只用规范字段。',
      });
    }
  }

  const recognizedFields = [...KNOWN_FIELDS].filter(
    (field) => field in mapping,
  ).length;
  return {
    compliant: violations.length === 0,
    violations,
    advices,
    name,
    directoryMatch:
      name === null ? null : name === directory.trim(),
    recognizedFields,
    descriptionLength,
  };
}

/* ---------- frontmatter 预览：把映射画成键值行，展示判定对象 ---------- */

/** 字符串值在 YAML 里有歧义时（会被读成数字 / 布尔 / null 等）显示引号。 */
function needsYamlQuotes(value: string): boolean {
  if (value === '') {
    return true;
  }
  if (/^(?:~|null|Null|NULL|true|True|TRUE|false|False|FALSE)$/.test(value)) {
    return true;
  }
  if (/^0[xXoObB][0-9a-fA-F_]+$/.test(value)) {
    return true;
  }
  if (/^[-+]?[\d_]+(?:\.[\d_]+)?(?:[eE][-+]?\d+)?$/.test(value)) {
    return true;
  }
  if (/^\s|\s$/.test(value)) {
    return true;
  }
  if (/^[-?:,[\]{}#&*!|>'"%@`]/.test(value)) {
    return true;
  }
  return /:\s|\s#/.test(value);
}

function displayScalar(value: unknown): string {
  if (typeof value === 'string') {
    return needsYamlQuotes(value) ? JSON.stringify(value) : value;
  }
  if (value === null || value === undefined) {
    return 'null';
  }
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  return String(value);
}

type PreviewLine = { text: string; tone: 'fence' | 'pair' | 'child' };

function buildPreviewLines(mapping: Record<string, unknown>): PreviewLine[] {
  const lines: PreviewLine[] = [{ text: '---', tone: 'fence' }];
  const orderedKeys = [
    ...[...KNOWN_FIELDS].filter((field) => field in mapping),
    ...Object.keys(mapping).filter((key) => !KNOWN_FIELDS.has(key)),
  ];
  for (const key of orderedKeys) {
    const value = mapping[key];
    if (key === 'metadata' && typeof value === 'object' && value !== null) {
      lines.push({ text: 'metadata:', tone: 'pair' });
      for (const [childKey, childValue] of Object.entries(value)) {
        lines.push({
          text: `  ${childKey}: ${displayScalar(childValue)}`,
          tone: 'child',
        });
      }
    } else {
      lines.push({ text: `${key}: ${displayScalar(value)}`, tone: 'pair' });
    }
  }
  lines.push({ text: '---', tone: 'fence' });
  return lines;
}

/* ---------- 画布呈现：横幅判定 + 事实条 + 右侧 frontmatter 预览 ---------- */

export interface FrontmatterValidatorInstance {
  update(input: ValidatorInput): void;
  dispose(): void;
}

export function createFrontmatterValidator(
  canvas: HTMLCanvasElement,
  emit: (verdict: FrontmatterVerdict) => void,
): FrontmatterValidatorInstance {
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('当前浏览器不支持 Canvas 2D。');
  }
  const drawingContext: CanvasRenderingContext2D = context;

  let currentInput: ValidatorInput = {
    name: 'release-notes',
    description: '根据 git log 与版本标签生成发布说明草稿。',
    license: '',
    compatibility: '',
    metadata: {},
    allowedTools: '',
    extraField: '',
    directory: 'release-notes',
  };

  function fitText(text: string, maxWidth: number): string {
    if (drawingContext.measureText(text).width <= maxWidth) {
      return text;
    }
    let clipped = text;
    while (clipped.length > 1 && drawingContext.measureText(`${clipped}…`).width > maxWidth) {
      clipped = clipped.slice(0, -1);
    }
    return `${clipped}…`;
  }

  function draw() {
    const mapping = buildFrontmatterMapping(currentInput);
    const verdict = validateFrontmatter(mapping, currentInput.directory);
    const size = readCanvasSize(canvas);
    const width = Math.max(320, size.width);
    const height = Math.max(280, size.height);
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    drawingContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    drawingContext.fillStyle = '#f8fafc';
    drawingContext.fillRect(0, 0, width, height);

    // 判定横幅：绿 = 合规，红 = 不合规会被跳过（隔离规则由客户端实现）。
    const bannerX = 24;
    const bannerY = 20;
    const bannerWidth = width - 48;
    drawingContext.fillStyle = verdict.compliant ? '#15803d' : '#b91c1c';
    roundRectPath(drawingContext, bannerX, bannerY, bannerWidth, 64, 10);
    drawingContext.fill();
    drawingContext.fillStyle = '#ffffff';
    drawingContext.font = '600 20px ui-sans-serif, system-ui, sans-serif';
    drawingContext.fillText(
      fitText(
        verdict.compliant ? 'frontmatter 合规' : '不合规：客户端会跳过该技能',
        bannerWidth - 44,
      ),
      bannerX + 22,
      bannerY + 28,
    );
    drawingContext.font = '13px ui-sans-serif, system-ui, sans-serif';
    drawingContext.fillText(
      fitText(
        verdict.compliant
          ? `name「${verdict.name ?? '—'}」与目录「${currentInput.directory.trim()}」一致 · 识别 ${verdict.recognizedFields} 个规范字段${verdict.advices.length > 0 ? ` · ${verdict.advices.length} 条建议` : ''}`
          : `同一插件中的其余技能与组件类型照常加载 · 违规 ${verdict.violations.length} 处`,
        bannerWidth - 44,
      ),
      bannerX + 22,
      bannerY + 52,
    );

    // 事实条：目录名、name、一致性、description 长度——判定依据的原始读数。
    drawingContext.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
    const chips: Array<[string, string, string]> = [
      ['所在目录', fitText(currentInput.directory.trim() || '（空）', (width - 72) / 4 - 24), '#0f172a'],
      ['name', fitText(verdict.name ?? '—', (width - 72) / 4 - 24), '#0f172a'],
      [
        '与目录一致',
        verdict.directoryMatch === null ? '—' : verdict.directoryMatch ? '一致' : '不一致',
        verdict.directoryMatch === false ? '#b91c1c' : verdict.directoryMatch ? '#15803d' : '#94a3b8',
      ],
      ['description', `${verdict.descriptionLength ?? '—'} / 1024`, '#0f172a'],
    ];
    const chipWidth = (width - 48 - 3 * 8) / 4;
    chips.forEach(([label, value, valueColor], index) => {
      const chipX = bannerX + index * (chipWidth + 8);
      drawingContext.fillStyle = '#ffffff';
      drawingContext.strokeStyle = '#e2e8f0';
      drawingContext.lineWidth = 1;
      roundRectPath(drawingContext, chipX, 96, chipWidth, 40, 8);
      drawingContext.fill();
      drawingContext.stroke();
      drawingContext.fillStyle = '#64748b';
      drawingContext.font = '10px ui-sans-serif, system-ui, sans-serif';
      drawingContext.fillText(label, chipX + 12, 111);
      drawingContext.fillStyle = valueColor;
      drawingContext.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
      drawingContext.fillText(value, chipX + 12, 128);
    });

    // 右侧预览：判定对象就是这组键值行；左下角留给读数面板。
    const panelWidth = Math.min(300, Math.max(220, width * 0.38));
    const panelX = width - panelWidth - 24;
    const panelY = 148;
    const panelHeight = height - panelY - 20;
    drawingContext.fillStyle = '#0f172a';
    roundRectPath(drawingContext, panelX, panelY, panelWidth, panelHeight, 10);
    drawingContext.fill();
    drawingContext.fillStyle = '#94a3b8';
    drawingContext.font = '11px ui-sans-serif, system-ui, sans-serif';
    drawingContext.fillText('SKILL.md frontmatter 预览', panelX + 14, panelY + 22);

    const lineHeight = 17;
    const contentWidth = panelWidth - 28;
    const maxLines = Math.floor((panelHeight - 40) / lineHeight);
    const lines = buildPreviewLines(mapping);
    const visible = lines.slice(0, maxLines);
    visible.forEach((line, index) => {
      const y = panelY + 42 + index * lineHeight;
      drawingContext.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
      drawingContext.fillStyle =
        line.tone === 'fence' ? '#64748b' : line.tone === 'child' ? '#cbd5e1' : '#e2e8f0';
      drawingContext.fillText(fitText(line.text, contentWidth), panelX + 14, y);
    });
    if (lines.length > maxLines) {
      drawingContext.fillStyle = '#64748b';
      drawingContext.fillText('…（预览截断）', panelX + 14, panelY + 42 + maxLines * lineHeight);
    }

    emit(verdict);
  }

  const resizeObserver = createResizeObserver(canvas, draw);

  return {
    update(input) {
      currentInput = input;
      draw();
    },
    dispose() {
      resizeObserver.disconnect();
    },
  };
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}
