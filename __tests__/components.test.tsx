import { render, screen, fireEvent } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  AppHeader,
  Button,
  Card,
  IconButton,
  ListItem,
  SegmentedControl,
} from '@/components';
import { ThemeProvider } from '@/theme';

const SAFE_METRICS = {
  frame: { x: 0, y: 0, width: 375, height: 800 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function wrap(node: React.ReactElement): React.ReactElement {
  return (
    <SafeAreaProvider initialMetrics={SAFE_METRICS}>
      <ThemeProvider initialPreference="dark" systemColorScheme="dark">
        {node}
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

describe('Button', () => {
  it('renders the label and fires onPress', () => {
    const onPress = jest.fn();
    render(wrap(<Button label="開始" onPress={onPress} testID="btn-start" />));
    const btn = screen.getByTestId('btn-start');
    expect(screen.getByText('開始')).toBeTruthy();
    fireEvent.press(btn);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire onPress when disabled', () => {
    const onPress = jest.fn();
    render(
      wrap(<Button label="保存" onPress={onPress} disabled testID="btn-save" />),
    );
    fireEvent.press(screen.getByTestId('btn-save'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('shows a spinner when loading and blocks press', () => {
    const onPress = jest.fn();
    render(
      wrap(
        <Button label="送信" onPress={onPress} loading testID="btn-submit" />,
      ),
    );
    expect(screen.getByTestId('btn-submit-spinner')).toBeTruthy();
    fireEvent.press(screen.getByTestId('btn-submit'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('exposes accessibilityRole=button', () => {
    render(wrap(<Button label="戻る" testID="btn-back" />));
    const btn = screen.getByTestId('btn-back');
    expect(btn.props.accessibilityRole).toBe('button');
  });
});

describe('Card', () => {
  it('renders children', () => {
    render(
      wrap(
        <Card>
          <Text>カード内容</Text>
        </Card>,
      ),
    );
    expect(screen.getByText('カード内容')).toBeTruthy();
  });

  it('fires onPress when interactive', () => {
    const onPress = jest.fn();
    render(
      wrap(
        <Card interactive onPress={onPress} testID="card-1">
          <Text>tap me</Text>
        </Card>,
      ),
    );
    fireEvent.press(screen.getByTestId('card-1'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('IconButton', () => {
  it('requires accessibilityLabel and fires onPress', () => {
    const onPress = jest.fn();
    render(
      wrap(
        <IconButton
          accessibilityLabel="閉じる"
          onPress={onPress}
          testID="icon-close"
        >
          <Text>×</Text>
        </IconButton>,
      ),
    );
    const btn = screen.getByTestId('icon-close');
    expect(btn.props.accessibilityLabel).toBe('閉じる');
    fireEvent.press(btn);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('AppHeader', () => {
  it('renders the title with header role', () => {
    render(wrap(<AppHeader title="設定" testID="hdr" />));
    const titleNode = screen.getByText('設定');
    expect(titleNode.props.accessibilityRole).toBe('header');
  });

  it('renders back button when onBack is given', () => {
    const onBack = jest.fn();
    render(wrap(<AppHeader title="戻る画面" onBack={onBack} testID="hdr" />));
    const back = screen.getByTestId('hdr-back');
    expect(back).toBeTruthy();
    fireEvent.press(back);
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('ListItem', () => {
  it('renders title and subtitle', () => {
    render(
      wrap(<ListItem title="テーマ" subtitle="ダーク" testID="row-theme" />),
    );
    expect(screen.getByText('テーマ')).toBeTruthy();
    expect(screen.getByText('ダーク')).toBeTruthy();
  });

  it('fires onPress when interactive', () => {
    const onPress = jest.fn();
    render(
      wrap(<ListItem title="TOEIC" onPress={onPress} testID="row-toeic" />),
    );
    fireEvent.press(screen.getByTestId('row-toeic'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('SegmentedControl', () => {
  it('shows all options and fires onChange', () => {
    const onChange = jest.fn();
    render(
      wrap(
        <SegmentedControl
          testID="seg"
          options={[
            { value: 'dark', label: 'ダーク' },
            { value: 'light', label: 'ライト' },
            { value: 'system', label: 'システム' },
          ]}
          value="dark"
          onChange={onChange}
        />,
      ),
    );
    expect(screen.getByText('ダーク')).toBeTruthy();
    expect(screen.getByText('ライト')).toBeTruthy();
    expect(screen.getByText('システム')).toBeTruthy();

    fireEvent.press(screen.getByTestId('seg-light'));
    expect(onChange).toHaveBeenCalledWith('light');
  });

  it('marks the selected segment with accessibilityState', () => {
    render(
      wrap(
        <SegmentedControl
          testID="seg"
          options={[
            { value: 'dark', label: 'ダーク' },
            { value: 'light', label: 'ライト' },
          ]}
          value="light"
          onChange={() => {}}
        />,
      ),
    );
    const lightSeg = screen.getByTestId('seg-light');
    const darkSeg = screen.getByTestId('seg-dark');
    expect(lightSeg.props.accessibilityState).toEqual(
      expect.objectContaining({ selected: true }),
    );
    expect(darkSeg.props.accessibilityState).toEqual(
      expect.objectContaining({ selected: false }),
    );
  });
});
