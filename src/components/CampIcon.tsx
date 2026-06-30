import Image from 'next/image';

export type CampIconName =
  | 'tent'
  | 'campfire'
  | 'tree'
  | 'canoe'
  | 'backpack'
  | 'compass'
  | 'sleeping-bag'
  | 'picnic-table';

const ICONS: Record<CampIconName, string> = {
  tent: '/images/icons/tent.png',
  campfire: '/images/icons/campfire.png',
  tree: '/images/icons/tree.png',
  canoe: '/images/icons/canoe.png',
  backpack: '/images/icons/backpack.png',
  compass: '/images/icons/compass.png',
  'sleeping-bag': '/images/icons/sleeping-bag.png',
  'picnic-table': '/images/icons/picnic-table.png',
};

interface CampIconProps {
  name: CampIconName;
  size?: number;
  className?: string;
}

export default function CampIcon({ name, size = 20, className }: CampIconProps) {
  return (
    <Image
      src={ICONS[name]}
      alt=""
      width={size}
      height={size}
      className={['camp-icon', className].filter(Boolean).join(' ')}
      aria-hidden="true"
    />
  );
}