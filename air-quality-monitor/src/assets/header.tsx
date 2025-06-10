import { Menu, Wind, X } from "lucide-react";
import { useState } from "react";

const navLinks = [
  { href: "/home", label: "Główna" },
  { href: "/statistics", label: "Statystyka" },
  { href: "/admin", label: "Zarządzaj danymi" },
  { href: "/about", label: "O nas" },
];

function TopBar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className="container mx-auto px-4 py-6">
      <nav className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Wind className="h-8 w-8 text-green-600" />
          <span className="text-xl font-bold text-green-700">
            Air Quality Monitor
          </span>
        </div>

        {/* Mobile menu button */}
        <button
          className="md:hidden"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          {isMenuOpen ? <X /> : <Menu />}
        </button>

        {/* Desktop navigation */}
        <div className="hidden md:flex items-center gap-6">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-gray-600 hover:text-green-700 transition-colors"
            >
              {link.label}
            </a>
          ))}
        </div>
      </nav>

      {/* Mobile menu */}
      {isMenuOpen && (
        <div className="md:hidden mt-4 py-4 border-t border-gray-200">
          <div className="flex flex-col gap-4">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-gray-600 hover:text-green-700 transition-colors"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}

export default TopBar;
