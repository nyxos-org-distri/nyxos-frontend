import { Chip } from '../atoms/Chip';

export interface FooterBarProps {
  items: string[];
}

export function FooterBar({ items }: FooterBarProps) {
  return (
    <footer className="footer-chips">
      {items.map((item) => (
        <Chip key={item}>{item}</Chip>
      ))}
    </footer>
  );
}
