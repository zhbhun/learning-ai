import type { Meta, StoryObj } from '@storybook/html-vite';

import { canvasStory } from '../../assets/story-canvas.js';
import { storySource } from '../../assets/story-source.js';
import exampleSource from './example-skill-frontmatter.ts?raw';
import {
  createFrontmatterValidator,
  type FrontmatterValidatorInstance,
  type FrontmatterVerdict,
} from './example-skill-frontmatter';

interface ValidatorArgs {
  name: string;
  description: string;
  license: string;
  compatibility: string;
  metadata: Record<string, unknown>;
  allowedTools: string;
  extraField: string;
  directory: string;
}

/** 默认值与本课随附的 release-notes 示例技能一致：一个合规的起点。 */
const DEFAULTS: ValidatorArgs = {
  name: 'release-notes',
  description:
    '根据 git log 与版本标签生成发布说明草稿。当用户提到发布说明、changelog 或版本总结时使用。',
  license: 'MIT',
  compatibility: '',
  metadata: { author: 'acme', version: '1.0' },
  allowedTools: '',
  extraField: '',
  directory: 'release-notes',
};

const renderValidator = canvasStory({
  create: createFrontmatterValidator,
  apply(instance: FrontmatterValidatorInstance, args: ValidatorArgs) {
    instance.update(args);
  },
  readout(verdict: FrontmatterVerdict) {
    const entries: Array<[string, string]> = [];
    entries.push([
      '判定',
      verdict.compliant
        ? '合规：客户端会加载该技能'
        : '不合规：客户端会跳过该技能，继续加载其余',
    ]);
    verdict.violations.forEach((issue, index) => {
      entries.push([`不合规 ${index + 1} · ${issue.field}`, issue.message]);
    });
    verdict.advices.forEach((issue, index) => {
      entries.push([`建议 ${index + 1} · ${issue.field}`, issue.message]);
    });
    return entries;
  },
});

const meta = {
  id: 'writing-skills',
  title: '可移植核心构件/编写 Skills',
  tags: ['!dev'],
  args: { ...DEFAULTS },
  argTypes: {
    name: {
      name: 'name',
      description:
        'frontmatter 的 name：小写字母、数字、连字符，且必须与所在目录名一致。',
      control: { type: 'text' },
    },
    description: {
      name: 'description',
      description:
        'frontmatter 的 description：写清做什么与何时用，上限 1024 字符。',
      control: { type: 'text' },
    },
    license: {
      name: 'license',
      description: '可选。许可名称或指向捆绑许可文件的引用；留空表示未声明。',
      control: { type: 'text' },
    },
    compatibility: {
      name: 'compatibility',
      description:
        '可选的环境要求。留空表示未声明；填写时上限 500 字符，多数技能不需要。',
      control: { type: 'text' },
    },
    metadata: {
      name: 'metadata',
      description: '可选的键值映射，值必须是字符串。',
      control: { type: 'object' },
    },
    allowedTools: {
      name: 'allowed-tools',
      description:
        '可选。空格分隔的预批准工具（实验性）；留空表示未声明。',
      control: { type: 'text' },
    },
    extraField: {
      name: '额外字段名',
      description:
        '实验槽位：填一个非规范字段名（如 when_to_use）观察可移植性建议，留空则不添加。',
      control: { type: 'text' },
    },
    directory: {
      name: '所在目录名',
      description: 'SKILL.md 所在目录的名字；name 必须与它一致。',
      control: { type: 'text' },
    },
  },
  render: renderValidator,
  parameters: storySource(exampleSource),
} satisfies Meta<ValidatorArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Interactive: Story = {};
