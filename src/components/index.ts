/**
 * 共通コンポーネントのバレル。
 * 仕様：docs/design/components.md を参照。
 *
 * Sprint 1 で実装：
 * - AppHeader / Button / Card / IconButton / SafeAreaContainer / ListItem
 *   / SegmentedControl / EmptyState
 *
 * 残り（components.md 全 24 種）は後続スプリントで必要な順に実装。
 */

export { AppHeader } from './AppHeader';
export type { AppHeaderProps } from './AppHeader';

export { Button } from './Button';
export type { ButtonProps, ButtonVariant, ButtonSize } from './Button';

export { Card } from './Card';
export type { CardProps } from './Card';

export { ConfirmDialog } from './ConfirmDialog';
export type { ConfirmDialogProps } from './ConfirmDialog';

export { EmptyState } from './EmptyState';
export type { EmptyStateProps } from './EmptyState';

export { IconButton } from './IconButton';
export type { IconButtonProps } from './IconButton';

export { ListItem } from './ListItem';
export type { ListItemProps } from './ListItem';

export { SafeAreaContainer } from './SafeAreaContainer';
export type { SafeAreaContainerProps } from './SafeAreaContainer';

export { SegmentedControl } from './SegmentedControl';
export type { SegmentedControlProps, SegmentedOption } from './SegmentedControl';

export { Slider } from './Slider';
export type { SliderProps } from './Slider';

export { SortableList } from './SortableList';
export type { SortableListProps } from './SortableList';

export { Stepper } from './Stepper';
export type { StepperProps } from './Stepper';

export { ToggleSwitch } from './ToggleSwitch';
export type { ToggleSwitchProps } from './ToggleSwitch';

export { TrainingFooter } from './TrainingFooter';
export type { TrainingFooterProps } from './TrainingFooter';

// v1.1 (Sprint 9) 新規コンポーネント
export { TargetModeSelector } from './TargetModeSelector';
export type { TargetModeSelectorProps, TargetMode } from './TargetModeSelector';

export { VocabKindSelector } from './VocabKindSelector';
export type { VocabKindSelectorProps, VocabKindValue } from './VocabKindSelector';

export { ResumeFromCard } from './ResumeFromCard';
export type { ResumeFromCardProps } from './ResumeFromCard';

export { MiniProgressBar } from './MiniProgressBar';
export type { MiniProgressBarProps } from './MiniProgressBar';
