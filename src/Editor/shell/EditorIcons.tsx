import type { SVGProps } from 'react';
import {
  ArrowLeftIcon,
  CheckIcon,
  ClipboardIcon,
  ColorWheelIcon,
  ComponentInstanceIcon,
  CopyIcon,
  DesktopIcon,
  ExternalLinkIcon,
  EyeOpenIcon,
  LaptopIcon,
  LayersIcon,
  LightningBoltIcon,
  MagicWandIcon,
  MixerHorizontalIcon,
  MobileIcon,
  Pencil1Icon,
  ReloadIcon,
  ResetIcon,
  Share1Icon,
  TextAlignLeftIcon,
  ViewGridIcon,
} from '@radix-ui/react-icons';

type IconProps = Omit<SVGProps<SVGSVGElement>, 'children'> & { size?: number };

export const IconArrowLeft = ({ size = 14, ...p }: IconProps) => <ArrowLeftIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconPalette = ({ size = 14, ...p }: IconProps) => <ColorWheelIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconDesktop = ({ size = 14, ...p }: IconProps) => <DesktopIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconTablet = ({ size = 14, ...p }: IconProps) => <LaptopIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconMobile = ({ size = 14, ...p }: IconProps) => <MobileIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconEye = ({ size = 14, ...p }: IconProps) => <EyeOpenIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconPanelLeft = ({ size = 14, ...p }: IconProps) => <LayersIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconPanelRight = ({ size = 14, ...p }: IconProps) => <MixerHorizontalIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconPencil = ({ size = 14, ...p }: IconProps) => <Pencil1Icon width={size} height={size} aria-hidden="true" {...p} />;
export const IconUndo = ({ size = 14, ...p }: IconProps) => <ResetIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconRedo = ({ size = 14, ...p }: IconProps) => <Share1Icon width={size} height={size} aria-hidden="true" {...p} />;
export const IconExternal = ({ size = 14, ...p }: IconProps) => <ExternalLinkIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconSync = ({ size = 14, ...p }: IconProps) => <ReloadIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconSave = ({ size = 14, ...p }: IconProps) => <CheckIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconCopy = ({ size = 14, ...p }: IconProps) => <CopyIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconPaste = ({ size = 14, ...p }: IconProps) => <ClipboardIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconLayers = ({ size = 14, ...p }: IconProps) => <LayersIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconPlusGrid = ({ size = 14, ...p }: IconProps) => <ViewGridIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconContent = ({ size = 14, ...p }: IconProps) => <TextAlignLeftIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconSliders = ({ size = 14, ...p }: IconProps) => <MixerHorizontalIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconMotion = ({ size = 14, ...p }: IconProps) => <LightningBoltIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconSparkle = ({ size = 14, ...p }: IconProps) => <MagicWandIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconCheck = ({ size = 14, ...p }: IconProps) => <CheckIcon width={size} height={size} aria-hidden="true" {...p} />;
export const IconComponent = ({ size = 14, ...p }: IconProps) => <ComponentInstanceIcon width={size} height={size} aria-hidden="true" {...p} />;

export function DeviceIcon({ bpKey, size = 14 }: { bpKey: string; size?: number }) {
  const k = bpKey.toLowerCase();
  if (k.includes('mobile') || k.includes('phone')) return <IconMobile size={size} />;
  if (k.includes('tablet')) return <IconTablet size={size} />;
  return <IconDesktop size={size} />;
}
