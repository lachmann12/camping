import CampIcon, { type CampIconName } from './CampIcon';

interface SectionHeadingProps {
  icon: CampIconName;
  title: string;
  children?: React.ReactNode;
}

export default function SectionHeading({ icon, title, children }: SectionHeadingProps) {
  return (
    <div className="section-heading">
      <CampIcon name={icon} size={36} className="section-heading-icon" />
      <div>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}