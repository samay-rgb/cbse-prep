import type { LucideIcon } from "lucide-react";
import {
  Atom,
  Beaker,
  Book,
  Brain,
  Briefcase,
  Calculator,
  Code,
  Dna,
  Globe,
  Landmark,
  Lightbulb,
  Monitor,
  Palette,
  Scale,
  TrendingUp,
  Users,
} from "lucide-react";

const subjectIcons: Record<string, LucideIcon> = {
  atom: Atom,
  beaker: Beaker,
  book: Book,
  brain: Brain,
  briefcase: Briefcase,
  calculator: Calculator,
  code: Code,
  computer: Monitor,
  dna: Dna,
  globe: Globe,
  landmark: Landmark,
  palette: Palette,
  scale: Scale,
  think: Lightbulb,
  trending: TrendingUp,
  users: Users,
};

export function getSubjectIcon(icon: string | undefined): LucideIcon {
  return (icon && subjectIcons[icon]) || Book;
}
