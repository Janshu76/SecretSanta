import React from "react";
import { Link } from "react-router-dom";
import { Gift } from "lucide-react";

interface AppHeaderProps {
  variant?: "warm" | "night" | "twilight";
  right?: React.ReactNode;
}

export const AppHeader: React.FC<AppHeaderProps> = ({ variant = "warm", right }) => {
  return (
    <header className="app-header">
      <Link to="/" className={`brand-mark brand-mark--${variant}`}>
        <Gift size={16} />
        <span>Secret Santa</span>
      </Link>
      {right ? <div className="flex-row">{right}</div> : null}
    </header>
  );
};
