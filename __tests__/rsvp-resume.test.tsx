/**
 * v1.1 Sprint 9：RSVP Setup の ResumeFromCard 統合テスト。
 *
 * - currentPosition=0 → ResumeFromCard 非表示、「開始する」ボタン
 * - currentPosition>0 → ResumeFromCard 表示、「開始する」ボタン非表示
 * - 続きから / 最初から ボタンで適切なコールバックが呼ばれる
 */

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RsvpSetupView } from '@/modules/reading/rsvp/RsvpSetupView';
import { DEFAULT_READING_SETTINGS } from '@/modules/reading/settings';
import { ThemeProvider } from '@/theme';

const insets = { top: 0, left: 0, right: 0, bottom: 0 };
const metrics = { frame: { x: 0, y: 0, width: 375, height: 800 }, insets };

function renderWith(node: React.ReactElement): void {
  render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialPreference="dark" systemColorScheme="dark">
        {node}
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('RsvpSetupView v1.1 ResumeFromCard 統合', () => {
  test('currentPosition=0 では ResumeFromCard を表示せず、開始するボタンを表示', () => {
    renderWith(
      <RsvpSetupView
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        currentPosition={0}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.queryByTestId('rsvp-resume-card')).toBeNull();
    expect(screen.getByTestId('rsvp-start-button')).toBeTruthy();
  });

  test('currentPosition>0 では ResumeFromCard を表示し、開始するボタンを隠す', () => {
    renderWith(
      <RsvpSetupView
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        currentPosition={100}
        onStart={() => {}}
        onResume={() => {}}
        onRestart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.getByTestId('rsvp-resume-card')).toBeTruthy();
    expect(screen.queryByTestId('rsvp-start-button')).toBeNull();
  });

  test('続きから ボタンで onResume が呼ばれる', () => {
    const onResume = jest.fn();
    renderWith(
      <RsvpSetupView
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        currentPosition={100}
        onStart={() => {}}
        onResume={onResume}
        onRestart={() => {}}
        onBack={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('rsvp-resume-card-resume'));
    expect(onResume).toHaveBeenCalledTimes(1);
  });

  test('最初から ボタンで onRestart が呼ばれる', () => {
    const onRestart = jest.fn();
    renderWith(
      <RsvpSetupView
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        currentPosition={100}
        onStart={() => {}}
        onResume={() => {}}
        onRestart={onRestart}
        onBack={() => {}}
      />,
    );
    fireEvent.press(screen.getByTestId('rsvp-resume-card-restart'));
    expect(onRestart).toHaveBeenCalledTimes(1);
  });

  test('サンプルカードに「全文 X 文字」「scope」が表示される（v1.1）', () => {
    renderWith(
      <RsvpSetupView
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        selectedSampleId="rashomon"
        onChangeSample={() => {}}
        currentPosition={0}
        onStart={() => {}}
        onBack={() => {}}
      />,
    );
    const scope = screen.getByTestId('rsvp-sample-scope');
    expect(scope.props.children).toBeTruthy();
  });

  test('currentPosition がサンプル全文長以上のときは ResumeFromCard を出さない', () => {
    renderWith(
      <RsvpSetupView
        settings={DEFAULT_READING_SETTINGS}
        onChangeSettings={() => {}}
        selectedSampleId="botchan"
        onChangeSample={() => {}}
        currentPosition={9_999_999}
        onStart={() => {}}
        onResume={() => {}}
        onRestart={() => {}}
        onBack={() => {}}
      />,
    );
    expect(screen.queryByTestId('rsvp-resume-card')).toBeNull();
    // 完読扱いになるため通常の「開始する」ボタンが復活
    expect(screen.getByTestId('rsvp-start-button')).toBeTruthy();
  });
});
