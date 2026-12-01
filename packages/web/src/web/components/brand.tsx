import { Bot } from "lucide-react";
import { Link } from "wouter";

export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Kabbot нүүр хуудас">
      <span className="brand-mark">
        <Bot size={23} strokeWidth={2.4} />
      </span>
      <span>
        Kabbot<span className="brand-period">.</span>
      </span>
    </Link>
  );
}
