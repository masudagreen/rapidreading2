/**
 * NativeBackupAdapter のユニットテスト（Sprint 8 / 機能 16 + 19）。
 *
 * - exportText：documentDirectory に書いて sharing.shareAsync を呼ぶ
 * - pickAndReadText：documentPicker でファイル選択 → readAsStringAsync
 * - 各種エッジケース（書き込み失敗 / キャンセル / 旧 SDK シェイプ）
 */

import { NativeBackupAdapter, type NativeBackupDeps } from '@/platform/backup';

function makeDeps(overrides: Partial<NativeBackupDeps> = {}): NativeBackupDeps {
  const deps: NativeBackupDeps = {
    fileSystem: {
      documentDirectory: 'file:///doc/',
      cacheDirectory: 'file:///cache/',
      writeAsStringAsync: jest.fn().mockResolvedValue(undefined),
      readAsStringAsync: jest.fn().mockResolvedValue('{}'),
    },
    sharing: {
      isAvailableAsync: jest.fn().mockResolvedValue(true),
      shareAsync: jest.fn().mockResolvedValue(undefined),
    },
    documentPicker: {
      getDocumentAsync: jest.fn().mockResolvedValue({ canceled: true }),
    },
    ...overrides,
  };
  return deps;
}

describe('NativeBackupAdapter', () => {
  describe('isAvailable', () => {
    it('依存が揃っていれば true', () => {
      const adapter = new NativeBackupAdapter(makeDeps());
      expect(adapter.isAvailable()).toBe(true);
    });

    it('documentDirectory も cacheDirectory も無いと false', () => {
      const adapter = new NativeBackupAdapter(
        makeDeps({
          fileSystem: {
            documentDirectory: null,
            cacheDirectory: null,
            writeAsStringAsync: jest.fn(),
            readAsStringAsync: jest.fn(),
          },
        }),
      );
      expect(adapter.isAvailable()).toBe(false);
    });
  });

  describe('exportText', () => {
    it('documentDirectory に書いて share シートを開く', async () => {
      const deps = makeDeps();
      const adapter = new NativeBackupAdapter(deps);
      const ok = await adapter.exportText('rapidreading-backup-20260503.json', '{"v":1}');
      expect(ok).toBe(true);
      expect(deps.fileSystem.writeAsStringAsync).toHaveBeenCalledTimes(1);
      const writeArgs = (deps.fileSystem.writeAsStringAsync as jest.Mock).mock.calls[0];
      expect(writeArgs[0]).toBe('file:///doc/rapidreading-backup-20260503.json');
      expect(writeArgs[1]).toBe('{"v":1}');
      expect(deps.sharing.isAvailableAsync).toHaveBeenCalledTimes(1);
      expect(deps.sharing.shareAsync).toHaveBeenCalledTimes(1);
      const shareArgs = (deps.sharing.shareAsync as jest.Mock).mock.calls[0];
      expect(shareArgs[0]).toBe('file:///doc/rapidreading-backup-20260503.json');
      expect(shareArgs[1]).toMatchObject({ mimeType: 'application/json' });
    });

    it('シャープ・スラッシュを含むファイル名はサニタイズされる', async () => {
      const deps = makeDeps();
      const adapter = new NativeBackupAdapter(deps);
      await adapter.exportText('back/up *?.json', '{}');
      const writeArgs = (deps.fileSystem.writeAsStringAsync as jest.Mock).mock.calls[0];
      expect(writeArgs[0]).toBe('file:///doc/back_up___.json');
    });

    it('isAvailableAsync が false でもファイル書き込みは成功扱い', async () => {
      const deps = makeDeps({
        sharing: {
          isAvailableAsync: jest.fn().mockResolvedValue(false),
          shareAsync: jest.fn(),
        },
      });
      const adapter = new NativeBackupAdapter(deps);
      const ok = await adapter.exportText('a.json', '{}');
      expect(ok).toBe(true);
      expect(deps.sharing.shareAsync).not.toHaveBeenCalled();
    });

    it('writeAsStringAsync が失敗すると false', async () => {
      const deps = makeDeps({
        fileSystem: {
          documentDirectory: 'file:///doc/',
          cacheDirectory: null,
          writeAsStringAsync: jest.fn().mockRejectedValue(new Error('disk full')),
          readAsStringAsync: jest.fn(),
        },
      });
      const adapter = new NativeBackupAdapter(deps);
      const ok = await adapter.exportText('a.json', '{}');
      expect(ok).toBe(false);
    });

    it('shareAsync が例外でも true（ファイルは書けた）', async () => {
      const deps = makeDeps({
        sharing: {
          isAvailableAsync: jest.fn().mockResolvedValue(true),
          shareAsync: jest.fn().mockRejectedValue(new Error('user cancelled')),
        },
      });
      const adapter = new NativeBackupAdapter(deps);
      const ok = await adapter.exportText('a.json', '{}');
      expect(ok).toBe(true);
    });

    it('isAvailable が false なら false を返す（書き込みもしない）', async () => {
      const deps = makeDeps({
        fileSystem: {
          documentDirectory: null,
          cacheDirectory: null,
          writeAsStringAsync: jest.fn(),
          readAsStringAsync: jest.fn(),
        },
      });
      const adapter = new NativeBackupAdapter(deps);
      const ok = await adapter.exportText('a.json', '{}');
      expect(ok).toBe(false);
      expect(deps.fileSystem.writeAsStringAsync).not.toHaveBeenCalled();
    });
  });

  describe('pickAndReadText', () => {
    it('SDK >= 49 シェイプ：assets[0].uri から読み込む', async () => {
      const deps = makeDeps({
        documentPicker: {
          getDocumentAsync: jest.fn().mockResolvedValue({
            canceled: false,
            assets: [{ uri: 'file:///cache/picked.json', name: 'picked.json' }],
          }),
        },
      });
      (deps.fileSystem.readAsStringAsync as jest.Mock).mockResolvedValue('{"v":1}');
      const adapter = new NativeBackupAdapter(deps);
      const got = await adapter.pickAndReadText();
      expect(got).toBe('{"v":1}');
      expect(deps.fileSystem.readAsStringAsync).toHaveBeenCalledWith(
        'file:///cache/picked.json',
      );
    });

    it('SDK >= 49：canceled === true なら null', async () => {
      const deps = makeDeps({
        documentPicker: {
          getDocumentAsync: jest.fn().mockResolvedValue({ canceled: true }),
        },
      });
      const adapter = new NativeBackupAdapter(deps);
      expect(await adapter.pickAndReadText()).toBeNull();
      expect(deps.fileSystem.readAsStringAsync).not.toHaveBeenCalled();
    });

    it('SDK <49 互換シェイプ：type === "success"', async () => {
      const deps = makeDeps({
        documentPicker: {
          getDocumentAsync: jest
            .fn()
            .mockResolvedValue({ type: 'success', uri: 'file:///cache/legacy.json' }),
        },
      });
      (deps.fileSystem.readAsStringAsync as jest.Mock).mockResolvedValue('{"legacy":true}');
      const adapter = new NativeBackupAdapter(deps);
      const got = await adapter.pickAndReadText();
      expect(got).toBe('{"legacy":true}');
    });

    it('SDK <49 互換：type === "cancel" なら null', async () => {
      const deps = makeDeps({
        documentPicker: {
          getDocumentAsync: jest.fn().mockResolvedValue({ type: 'cancel' }),
        },
      });
      const adapter = new NativeBackupAdapter(deps);
      expect(await adapter.pickAndReadText()).toBeNull();
    });

    it('readAsStringAsync が失敗したら null', async () => {
      const deps = makeDeps({
        documentPicker: {
          getDocumentAsync: jest.fn().mockResolvedValue({
            canceled: false,
            assets: [{ uri: 'file:///cache/x.json' }],
          }),
        },
      });
      (deps.fileSystem.readAsStringAsync as jest.Mock).mockRejectedValue(new Error('io'));
      const adapter = new NativeBackupAdapter(deps);
      expect(await adapter.pickAndReadText()).toBeNull();
    });

    it('getDocumentAsync 自体が例外でも null', async () => {
      const deps = makeDeps({
        documentPicker: {
          getDocumentAsync: jest.fn().mockRejectedValue(new Error('permission')),
        },
      });
      const adapter = new NativeBackupAdapter(deps);
      expect(await adapter.pickAndReadText()).toBeNull();
    });

    it('isAvailable が false なら null', async () => {
      const deps = makeDeps({
        fileSystem: {
          documentDirectory: null,
          cacheDirectory: null,
          writeAsStringAsync: jest.fn(),
          readAsStringAsync: jest.fn(),
        },
      });
      const adapter = new NativeBackupAdapter(deps);
      expect(await adapter.pickAndReadText()).toBeNull();
    });
  });
});
