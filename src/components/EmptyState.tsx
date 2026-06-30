import Image from 'next/image';

interface EmptyStateProps {
  children: React.ReactNode;
}

export default function EmptyState({ children }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <Image
        src="/images/bear-picnic.png"
        alt=""
        width={140}
        height={140}
        className="empty-state-bear"
        aria-hidden="true"
      />
      <p className="empty">{children}</p>
    </div>
  );
}