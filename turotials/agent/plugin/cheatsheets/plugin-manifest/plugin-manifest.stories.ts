import type { Meta, StoryObj } from '@storybook/html-vite';

import { canvasStory } from '../../assets/story-canvas.js';
import { storySource } from '../../assets/story-source.js';
import exampleSource from './example-manifest.ts?raw';
import {
  createManifestValidator,
  type ManifestValidatorInstance,
  type ManifestVerdict,
} from './example-manifest';

interface ValidatorArgs {
  manifest: string;
}

/** 默认是一份合法清单：读者从这里出发，按正文证据表逐项改出警告与致命判定。 */
const DEFAULT_MANIFEST =
  '{"$schema":"https://agent-plugins.org/schemas/1.0.0/plugin.schema.json","name":"deployment.tools","license":"MIT"}';

const renderValidator = canvasStory({
  create: createManifestValidator,
  apply(instance: ManifestValidatorInstance, args: ValidatorArgs) {
    instance.validate(args.manifest);
  },
  readout(verdict: ManifestVerdict) {
    const entries: Array<[string, string]> = [];
    if (verdict.fatal) {
      entries.push(['判定', '致命：拒绝整个插件，不发现、不执行任何组件']);
    } else if (verdict.issues.length > 0) {
      entries.push([
        '判定',
        `校验通过，报告并忽略 ${verdict.ignoredFields} 处非致命违规`,
      ]);
    } else {
      entries.push(['判定', '校验通过']);
    }
    for (const [index, issue] of verdict.issues.entries()) {
      const grade = issue.level === 'fatal' ? '致命' : '警告';
      entries.push([`${grade} ${index + 1} · ${issue.field}`, issue.message]);
    }
    return entries;
  },
});

const meta = {
  id: 'plugin-manifest',
  title: '标准与全景/plugin.json',
  tags: ['!dev'],
  args: {
    manifest: DEFAULT_MANIFEST,
  },
  argTypes: {
    manifest: {
      name: '清单内容',
      description: 'plugin.json 的 JSON 文本，粘贴或编辑后立即重新判定。',
      control: { type: 'text' },
    },
  },
  render: renderValidator,
  parameters: storySource(exampleSource),
} satisfies Meta<ValidatorArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Interactive: Story = {};
