import Image from 'next/image';
import CampIcon from './CampIcon';

interface EmptyStateProps {
  children: React.ReactNode;
}

export default function EmptyState({ children }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <div className="empty-state-art" aria-hidden="true">
        <CampIcon name="tree" size={48} className="empty-state-tree" />
        <Image
          src="/images/bear-picnic.png"
          alt=""
          width={130}
          height={130}
          className="empty-state-bear"
        />
        <CampIcon name="campfire" size={40} className="empty-state-fire" />
      </div>
      <p className="empty">{children}</p>
    </div>
  );
}