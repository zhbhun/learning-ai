/**
 * 范例介绍：plugin.json 清单校验器。
 * 演示内容：按 agent-plugins.org v1.0.0 的官方规则，把一份清单判为「校验通过 / 非致命警告 / 致命拒绝」。
 * 输入：Controls 中的「清单内容」文本框，内容是一份 plugin.json 的 JSON 文本。
 * 操作：修改 name、增删顶层字段、改动字段类型或 $schema 的值，判定立即更新。
 * 预期结果：画布横幅三色（绿=通过、黄=非致命警告、红=致命拒绝），下方读数逐条列出违规字段与原因。
 * 阅读主线：validateManifest 是规则真源——JSON 与顶层对象、字段白名单、$schema、name、
 * 可选字段类型、extensions 依次判定；只有「未知顶层字段」和「extensions 不是对象」两处非致命。
 */
import {
  createResizeObserver,
  readCanvasSize,
} from '../../assets/canvas-runtime.js';

/** $schema 在 1.0.0 必须精确等于这个值；客户端加载时不得联网获取 schema，全部本地校验。 */
export const MANIFEST_SCHEMA_URL =
  'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json';

/** 顶层字段白名单：规范声明清单 schema 是封闭的，只允许这 10 个字段。 */
const TOP_LEVEL_FIELDS: ReadonlySet<string> = new Set([
  '$schema',
  'name',
  'version',
  'description',
  'author',
  'homepage',
  'repository',
  'license',
  'keywords',
  'extensions',
]);

export type IssueLevel = 'fatal' | 'warning';

export interface ManifestIssue {
  level: IssueLevel;
  field: string;
  message: string;
}

export interface ManifestVerdict {
  issues: ManifestIssue[];
  fatal: boolean;
  name: string | null;
  recognizedFields: number;
  ignoredFields: number;
}

export function validateManifest(text: string): ManifestVerdict {
  const issues: ManifestIssue[] = [];

  // 规范要求清单必须是 JSON 且顶层是一个对象；解析不过，后面无从谈起，直接致命。
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    issues.push({
      level: 'fatal',
      field: 'plugin.json',
      message: '不是合法 JSON：客户端无法解析清单。',
    });
    return summarize(issues, null, 0, 0);
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    issues.push({
      level: 'fatal',
      field: 'plugin.json',
      message: '顶层必须是一个 JSON 对象。',
    });
    return summarize(issues, null, 0, 0);
  }

  const manifest = parsed as Record<string, unknown>;
  const keys = Object.keys(manifest);

  // 非致命豁免一：未知顶层字段——客户端报告并忽略，继续加载；不得赋予语义。
  // 这就是为什么客户端专属数据必须放进 extensions，而不是发明新的顶层字段。
  for (const key of keys) {
    if (!TOP_LEVEL_FIELDS.has(key)) {
      issues.push({
        level: 'warning',
        field: key,
        message:
          '未知顶层字段：客户端会报告并忽略它。客户端专属数据应放进 extensions。',
      });
    }
  }

  // $schema：必填，且必须精确等于规范值；其他值视为客户端不支持的版本，拒绝。
  if (!('$schema' in manifest)) {
    issues.push({
      level: 'fatal',
      field: '$schema',
      message: '缺少必填字段 $schema。',
    });
  } else if (manifest.$schema !== MANIFEST_SCHEMA_URL) {
    issues.push({
      level: 'fatal',
      field: '$schema',
      message: `必须精确等于 ${MANIFEST_SCHEMA_URL}；其他值视为客户端不支持的版本。`,
    });
  }

  // name：必填，是清单里唯一有自由文本格式硬约束的字段。
  if (!('name' in manifest)) {
    issues.push({
      level: 'fatal',
      field: 'name',
      message: '缺少必填字段 name。',
    });
  } else if (typeof manifest.name !== 'string') {
    issues.push({
      level: 'fatal',
      field: 'name',
      message: 'name 必须是字符串。',
    });
  } else {
    issues.push(...validateName(manifest.name));
  }

  // 可选字符串元数据：只校验 JSON 类型；URL / SemVer / SPDX 语法不规范不拒绝。
  for (const field of [
    'version',
    'description',
    'homepage',
    'repository',
    'license',
  ] as const) {
    if (field in manifest && typeof manifest[field] !== 'string') {
      issues.push({
        level: 'fatal',
        field,
        message: `${field} 必须是字符串（类型必须正确，语法不校验）。`,
      });
    }
  }

  // keywords：字符串数组。
  if ('keywords' in manifest) {
    const keywords = manifest.keywords;
    if (!Array.isArray(keywords)) {
      issues.push({
        level: 'fatal',
        field: 'keywords',
        message: 'keywords 必须是字符串数组。',
      });
    } else {
      keywords.forEach((member, index) => {
        if (typeof member !== 'string') {
          issues.push({
            level: 'fatal',
            field: `keywords[${index}]`,
            message: `keywords 的第 ${index + 1} 个成员必须是字符串。`,
          });
        }
      });
    }
  }

  // author：对象本身也是封闭的，只允许 name / email / url 三个字符串子字段。
  // 规范原文：任何其他子字段或取值类型都使清单无效——这是元数据里最隐蔽的致命点。
  if ('author' in manifest) {
    const author = manifest.author;
    if (typeof author !== 'object' || author === null || Array.isArray(author)) {
      issues.push({
        level: 'fatal',
        field: 'author',
        message: 'author 必须是对象。',
      });
    } else {
      for (const [key, value] of Object.entries(author)) {
        if (key !== 'name' && key !== 'email' && key !== 'url') {
          issues.push({
            level: 'fatal',
            field: `author.${key}`,
            message:
              'author 只允许 name、email、url 三个子字段，其他子字段使清单无效。',
          });
        } else if (typeof value !== 'string') {
          issues.push({
            level: 'fatal',
            field: `author.${key}`,
            message: `author.${key} 必须是字符串。`,
          });
        }
      }
    }
  }

  // 非致命豁免二：extensions 整体不是对象——报告并忽略整个字段，继续加载组件。
  // 但 extensions 是对象时，每个命名空间的值必须是对象；这不是豁免项，走致命分支。
  if ('extensions' in manifest) {
    const extensions = manifest.extensions;
    if (
      typeof extensions !== 'object' ||
      extensions === null ||
      Array.isArray(extensions)
    ) {
      issues.push({
        level: 'warning',
        field: 'extensions',
        message:
          'extensions 不是对象：客户端会报告并忽略整个字段，继续加载组件。',
      });
    } else {
      for (const [key, value] of Object.entries(extensions)) {
        if (typeof value !== 'object' || value === null || Array.isArray(value)) {
          issues.push({
            level: 'fatal',
            field: `extensions.${key}`,
            message: `extensions["${key}"] 的值必须是对象。`,
          });
        }
      }
    }
  }

  const recognizedFields = keys.filter((key) => TOP_LEVEL_FIELDS.has(key)).length;
  const ignoredFields = issues.filter((issue) => issue.level === 'warning').length;
  return summarize(
    issues,
    typeof manifest.name === 'string' ? manifest.name : null,
    recognizedFields,
    ignoredFields,
  );
}

/**
 * name 规则：1–64 字符；仅小写字母、数字、连字符、句点；
 * 首尾必须是字母数字；不允许连续的 -- 或 ..。
 * 对应 schema pattern：^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$
 */
function validateName(name: string): ManifestIssue[] {
  const issues: ManifestIssue[] = [];
  if (name.length === 0) {
    issues.push({
      level: 'fatal',
      field: 'name',
      message: 'name 不能为空字符串。',
    });
    return issues;
  }
  if (name.length > 64) {
    issues.push({
      level: 'fatal',
      field: 'name',
      message: `name 长度 ${name.length}，超过 64 字符上限。`,
    });
  }
  if (!/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(name)) {
    issues.push({
      level: 'fatal',
      field: 'name',
      message:
        'name 只能包含小写字母、数字、连字符和句点，且第一个和最后一个字符必须是字母数字。',
    });
  }
  if (/--/.test(name) || /\.\./.test(name)) {
    issues.push({
      level: 'fatal',
      field: 'name',
      message: 'name 不允许连续的 -- 或 ..。',
    });
  }
  return issues;
}

function summarize(
  issues: ManifestIssue[],
  name: string | null,
  recognizedFields: number,
  ignoredFields: number,
): ManifestVerdict {
  return {
    issues,
    fatal: issues.some((issue) => issue.level === 'fatal'),
    name,
    recognizedFields,
    ignoredFields,
  };
}

export interface ManifestValidatorInstance {
  validate(text: string): void;
  dispose(): void;
}

export function createManifestValidator(
  canvas: HTMLCanvasElement,
  emit: (verdict: ManifestVerdict) => void,
): ManifestValidatorInstance {
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('当前浏览器不支持 Canvas 2D。');
  }
  const drawingContext: CanvasRenderingContext2D = context;

  let currentText = '';

  function draw() {
    const verdict = validateManifest(currentText);
    const size = readCanvasSize(canvas);
    const width = Math.max(320, size.width);
    const height = Math.max(240, size.height);
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    drawingContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    drawingContext.clearRect(0, 0, width, height);

    // 三档判定用颜色区分：绿=校验通过，黄=通过但带非致命警告，红=致命拒绝。
    const hasWarning = verdict.issues.some((issue) => issue.level === 'warning');
    const bannerColor = verdict.fatal
      ? '#b91c1c'
      : hasWarning
        ? '#b45309'
        : '#15803d';
    const bannerText = verdict.fatal
      ? '致命：拒绝整个插件'
      : hasWarning
        ? `校验通过 · ${verdict.ignoredFields} 处非致命警告`
        : '校验通过';
    const bannerSub = verdict.fatal
      ? '客户端不发现、不执行该插件的任何组件'
      : hasWarning
        ? `插件名 ${verdict.name ?? '—'}；其余字段与组件照常加载`
        : `插件名 ${verdict.name ?? '—'} · 识别 ${verdict.recognizedFields} 个顶层字段`;

    drawingContext.fillStyle = '#f8fafc';
    drawingContext.fillRect(0, 0, width, height);

    const bannerX = 32;
    const bannerY = 40;
    const bannerWidth = Math.max(256, width - 64);
    drawingContext.fillStyle = bannerColor;
    roundRectPath(drawingContext, bannerX, bannerY, bannerWidth, 88, 12);
    drawingContext.fill();

    drawingContext.fillStyle = '#ffffff';
    drawingContext.font = '600 21px ui-sans-serif, system-ui, sans-serif';
    drawingContext.fillText(bannerText, bannerX + 24, bannerY + 37);
    drawingContext.font = '13px ui-sans-serif, system-ui, sans-serif';
    drawingContext.fillText(bannerSub, bannerX + 24, bannerY + 64);

    emit(verdict);
  }

  const resizeObserver = createResizeObserver(canvas, draw);

  return {
    validate(text) {
      currentText = text;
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
