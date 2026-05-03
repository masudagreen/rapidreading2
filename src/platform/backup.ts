/**
 * BackupAdapter — JSON エクスポート/インポートのプラットフォーム抽象（機能 16）
 *
 * - Web：Blob + <a download> でダウンロード、<input type="file"> で読み込み（Sprint 7）
 * - Native：expo-file-system で書き出し → expo-sharing で共有シート、
 *           expo-document-picker で読み込み（Sprint 8 で実装）
 *
 * UI 層からは getDefaultBackupAdapter() 経由で呼ぶ。
 */

import { Platform } from 'react-native';

export interface BackupAdapter {
  /** 文字列を JSON ファイルとしてエクスポート（成功で true、失敗で false）。 */
  exportText(filename: string, content: string): Promise<boolean>;
  /** ファイル選択ダイアログを開いて中身（テキスト）を返す。キャンセル時は null。 */
  pickAndReadText(): Promise<string | null>;
  /** このプラットフォームで利用できるか（false ならボタン disable）。 */
  isAvailable(): boolean;
}

class WebBackupAdapter implements BackupAdapter {
  isAvailable(): boolean {
    return (
      typeof globalThis !== 'undefined' &&
      typeof globalThis.document !== 'undefined' &&
      typeof globalThis.Blob !== 'undefined'
    );
  }

  async exportText(filename: string, content: string): Promise<boolean> {
    if (!this.isAvailable()) return false;
    try {
      const blob = new Blob([content], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = globalThis.document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      globalThis.document.body.appendChild(a);
      a.click();
      // GC タイミングで URL 解放
      setTimeout(() => {
        try {
          URL.revokeObjectURL(url);
          a.remove();
        } catch {
          // ignore
        }
      }, 0);
      return true;
    } catch {
      return false;
    }
  }

  pickAndReadText(): Promise<string | null> {
    if (!this.isAvailable()) return Promise.resolve(null);
    return new Promise((resolve) => {
      const input = globalThis.document.createElement('input');
      input.type = 'file';
      input.accept = 'application/json,.json';
      input.style.display = 'none';

      let resolved = false;
      const cleanup = (): void => {
        try {
          input.remove();
        } catch {
          // ignore
        }
      };

      input.addEventListener('change', () => {
        const file = input.files?.[0];
        if (!file) {
          if (!resolved) {
            resolved = true;
            cleanup();
            resolve(null);
          }
          return;
        }
        const reader = new FileReader();
        reader.onload = (): void => {
          if (!resolved) {
            resolved = true;
            cleanup();
            const result = reader.result;
            resolve(typeof result === 'string' ? result : null);
          }
        };
        reader.onerror = (): void => {
          if (!resolved) {
            resolved = true;
            cleanup();
            resolve(null);
          }
        };
        reader.readAsText(file);
      });

      // フォーカスが戻ったらキャンセルとみなす（ファイル未選択ケース）
      const onCancel = (): void => {
        setTimeout(() => {
          if (!resolved && !input.files?.length) {
            resolved = true;
            cleanup();
            resolve(null);
          }
        }, 200);
        globalThis.window?.removeEventListener('focus', onCancel);
      };
      globalThis.window?.addEventListener('focus', onCancel);

      globalThis.document.body.appendChild(input);
      input.click();
    });
  }
}

/**
 * Native 用 BackupAdapter — expo-file-system で書き出し、
 * expo-sharing で共有シートを開く。インポートは expo-document-picker 経由。
 *
 * いずれの require も Native 専用。Web では呼び出されない（getDefaultBackupAdapter 側で分岐）。
 *
 * 依存モジュールはコンストラクタで DI 可能（テストではモックを差し込める）。
 */
export interface NativeBackupDeps {
  fileSystem: {
    /** Sandbox 内の書き込み可能ディレクトリ。 */
    documentDirectory?: string | null;
    cacheDirectory?: string | null;
    writeAsStringAsync(uri: string, content: string): Promise<void>;
    readAsStringAsync(uri: string): Promise<string>;
  };
  sharing: {
    isAvailableAsync(): Promise<boolean>;
    shareAsync(uri: string, options?: { mimeType?: string; dialogTitle?: string }): Promise<void>;
  };
  documentPicker: {
    getDocumentAsync(options?: {
      type?: string | string[];
      copyToCacheDirectory?: boolean;
    }): Promise<
      | { canceled: true; assets?: null }
      | { canceled: false; assets: { uri: string; name?: string }[] }
      // SDK <49 互換（type: 'success' / 'cancel'）の旧シェイプも一応許容
      | { type: 'cancel' }
      | { type: 'success'; uri: string; name?: string }
    >;
  };
}

class NativeBackupAdapter implements BackupAdapter {
  constructor(private readonly deps: NativeBackupDeps) {}

  isAvailable(): boolean {
    return Boolean(
      this.deps.fileSystem &&
        this.deps.sharing &&
        this.deps.documentPicker &&
        (this.deps.fileSystem.documentDirectory ||
          this.deps.fileSystem.cacheDirectory),
    );
  }

  async exportText(filename: string, content: string): Promise<boolean> {
    if (!this.isAvailable()) return false;
    const dir =
      this.deps.fileSystem.documentDirectory ||
      this.deps.fileSystem.cacheDirectory ||
      '';
    if (!dir) return false;
    const safeName = filename.replace(/[^A-Za-z0-9_.\-]/g, '_');
    const uri = `${dir.endsWith('/') ? dir : `${dir}/`}${safeName}`;
    try {
      await this.deps.fileSystem.writeAsStringAsync(uri, content);
    } catch {
      return false;
    }
    try {
      const canShare = await this.deps.sharing.isAvailableAsync();
      if (canShare) {
        await this.deps.sharing.shareAsync(uri, {
          mimeType: 'application/json',
          dialogTitle: 'バックアップを保存',
        });
      }
      return true;
    } catch {
      // ファイルは書けたので true（ユーザーが共有シートを閉じただけのケースもある）
      return true;
    }
  }

  async pickAndReadText(): Promise<string | null> {
    if (!this.isAvailable()) return null;
    let result: Awaited<ReturnType<NativeBackupDeps['documentPicker']['getDocumentAsync']>>;
    try {
      result = await this.deps.documentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });
    } catch {
      return null;
    }
    // SDK >= 49 シェイプ
    if ('canceled' in result) {
      if (result.canceled) return null;
      const asset = result.assets?.[0];
      if (!asset?.uri) return null;
      try {
        return await this.deps.fileSystem.readAsStringAsync(asset.uri);
      } catch {
        return null;
      }
    }
    // SDK <49 シェイプ
    if (result.type === 'cancel') return null;
    if (result.type === 'success' && result.uri) {
      try {
        return await this.deps.fileSystem.readAsStringAsync(result.uri);
      } catch {
        return null;
      }
    }
    return null;
  }
}

class NativeNotImplementedBackupAdapter implements BackupAdapter {
  isAvailable(): boolean {
    return false;
  }
  async exportText(): Promise<boolean> {
    return false;
  }
  async pickAndReadText(): Promise<string | null> {
    return null;
  }
}

/** Native 専用 require（Native 環境でのみ評価される）。失敗時は null を返す。 */
function loadNativeDeps(): NativeBackupDeps | null {
  try {
    /* eslint-disable @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires */
    const fs = require('expo-file-system') as NativeBackupDeps['fileSystem'];
    const sharing = require('expo-sharing') as NativeBackupDeps['sharing'];
    const dp = require('expo-document-picker') as NativeBackupDeps['documentPicker'];
    /* eslint-enable @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires */
    if (!fs || !sharing || !dp) return null;
    return { fileSystem: fs, sharing, documentPicker: dp };
  } catch {
    return null;
  }
}

let cached: BackupAdapter | null = null;

export function getDefaultBackupAdapter(): BackupAdapter {
  if (cached) return cached;
  if (Platform.OS === 'web') {
    cached = new WebBackupAdapter();
  } else {
    const deps = loadNativeDeps();
    if (deps) {
      cached = new NativeBackupAdapter(deps);
    } else {
      cached = new NativeNotImplementedBackupAdapter();
    }
  }
  return cached;
}

/** テスト用：キャッシュをリセット。 */
export function __resetBackupAdapterCacheForTests(): void {
  cached = null;
}

export {
  WebBackupAdapter,
  NativeBackupAdapter,
  NativeNotImplementedBackupAdapter,
};
