/**
 * Jest セットアップ。
 *
 * @react-native-async-storage/async-storage のモックを登録する。
 * 公式推奨：https://react-native-async-storage.github.io/async-storage/docs/advanced/jest
 */

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// expo-router 全体をモック（Jest 環境では Splash Screen 等のネイティブ ESM を解釈できないため）。
// テストでは router.push / router.back / router.replace / router.canGoBack をスパイで差し替え可。
jest.mock('expo-router', () => {
  const React = require('react'); // eslint-disable-line @typescript-eslint/no-require-imports
  const navMock = {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: jest.fn(() => false),
    setParams: jest.fn(),
  };
  // Stack / Tabs / Slot は children をそのまま返す簡易実装
  const passThrough = (name: string) => {
    const Comp = ({ children }: { children?: React.ReactNode }): React.ReactElement =>
      React.createElement(React.Fragment, { 'data-mock-router': name }, children);
    Comp.displayName = `MockedRouter(${name})`;
    return Comp;
  };
  const StackMock = passThrough('Stack');
  // Stack.Screen のような名前空間プロパティもダミーで持たせる
  Object.assign(StackMock, { Screen: () => null });
  const TabsMock = passThrough('Tabs');
  Object.assign(TabsMock, { Screen: () => null });
  return {
    router: navMock,
    useRouter: () => navMock,
    useFocusEffect: (cb: () => void) => cb(),
    useLocalSearchParams: () => ({}),
    useSegments: () => [],
    Link: ({ children }: { children?: React.ReactNode }) =>
      React.createElement(React.Fragment, null, children),
    Redirect: () => null,
    Stack: StackMock,
    Tabs: TabsMock,
    Slot: passThrough('Slot'),
  };
});
