import '../helpers/registerTsHooks.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  copyTextToClipboard,
  type ClipboardDocument,
  type ClipboardTextarea,
} from '../../src/lib/clipboard/index.ts';

type FakeTextarea = ClipboardTextarea & {
  selected: boolean;
  attributes: Record<string, string>;
};

function createFakeDocument(execCommandResult: boolean): {
  document: ClipboardDocument;
  appended: FakeTextarea[];
  removed: FakeTextarea[];
  commands: string[];
} {
  const appended: FakeTextarea[] = [];
  const removed: FakeTextarea[] = [];
  const commands: string[] = [];

  const document: ClipboardDocument = {
    createElement(): FakeTextarea {
      const textarea: FakeTextarea = {
        value: '',
        style: {},
        selected: false,
        attributes: {},
        setAttribute(name, value) {
          textarea.attributes[name] = value;
        },
        select() {
          textarea.selected = true;
        },
      };
      return textarea;
    },
    execCommand(command) {
      commands.push(command);
      return execCommandResult;
    },
    body: {
      appendChild(node) {
        appended.push(node as FakeTextarea);
      },
      removeChild(node) {
        removed.push(node as FakeTextarea);
      },
    },
  };

  return { document, appended, removed, commands };
}

test('usa a Clipboard API quando disponível', async () => {
  const copied: string[] = [];
  const fake = createFakeDocument(true);

  const result = await copyTextToClipboard('MH-AAAA-BBBB-CCCC-DDDD', {
    clipboard: {
      writeText: async (value) => {
        copied.push(value);
      },
    },
    document: fake.document,
  });

  assert.equal(result, true);
  assert.deepEqual(copied, ['MH-AAAA-BBBB-CCCC-DDDD']);
  assert.equal(fake.commands.length, 0);
});

test('cai para execCommand quando a Clipboard API é rejeitada', async () => {
  const fake = createFakeDocument(true);

  const result = await copyTextToClipboard('MH-EEEE-FFFF-GGGG-HHHH', {
    clipboard: {
      writeText: async () => {
        throw new Error('NotAllowedError');
      },
    },
    document: fake.document,
  });

  assert.equal(result, true);
  assert.deepEqual(fake.commands, ['copy']);
  assert.equal(fake.appended.length, 1);
  assert.equal(fake.appended[0]?.value, 'MH-EEEE-FFFF-GGGG-HHHH');
  assert.equal(fake.appended[0]?.selected, true);
  assert.equal(fake.removed.length, 1);
});

test('execCommand falso reporta falha e ainda remove o textarea temporário', async () => {
  const fake = createFakeDocument(false);

  const result = await copyTextToClipboard('MH-IIII-JJJJ-KKKK-LLLL', {
    document: fake.document,
  });

  assert.equal(result, false);
  assert.equal(fake.removed.length, 1);
});

test('sem Clipboard API e sem documento, a cópia falha sem lançar', async () => {
  const result = await copyTextToClipboard('MH-MMMM-NNNN-OOOO-PPPP', {});

  assert.equal(result, false);
});

test('texto vazio não aciona a área de transferência', async () => {
  const copied: string[] = [];

  const result = await copyTextToClipboard('', {
    clipboard: {
      writeText: async (value) => {
        copied.push(value);
      },
    },
  });

  assert.equal(result, false);
  assert.deepEqual(copied, []);
});
