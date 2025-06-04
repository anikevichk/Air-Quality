import {Menu, Wind, X} from "lucide-react";
import {useState} from "react";

function TopBar(){

    const [isMenuOpen, setIsMenuOpen] = useState(false)


    return (
        <header className="container mx-auto px-4 py-6">
            <nav className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Wind className="h-8 w-8 text-green-600" />
                    <span className="text-xl font-bold text-green-700">Air Quality Monitor</span>
                </div>

                {/* Mobile menu button */}
                <button className="md:hidden" onClick={() => setIsMenuOpen(!isMenuOpen)}>
                    {isMenuOpen ? <X /> : <Menu />}
                </button>

                {/* Desktop navigation */}
                <div className="hidden md:flex items-center gap-6">
                    <a href="home" className="text-gray-600 hover:text-green-700 transition-colors">
                        Glówna
                    </a>
                    <a href="about" className="text-gray-600 hover:text-green-700 transition-colors">
                        O nas
                    </a>
                    <a href="#" className="text-gray-600 hover:text-green-700 transition-colors">
                        Dane
                    </a>
                    <a href="contacts" className="text-gray-600 hover:text-green-700 transition-colors">
                        Kontakty
                    </a>
                </div>
            </nav>

            {/* Mobile menu */}
            {isMenuOpen && (
                <div className="md:hidden mt-4 py-4 border-t border-gray-200">
                    <div className="flex flex-col gap-4">
                        <a href="#" className="text-gray-600 hover:text-green-700 transition-colors">
                            główna
                        </a>
                        <a href="#" className="text-gray-600 hover:text-green-700 transition-colors">
                            o nas
                        </a>
                        <a href="#" className="text-gray-600 hover:text-green-700 transition-colors">
                            Dane
                        </a>
                        <a href="#" className="text-gray-600 hover:text-green-700 transition-colors">
                            Kontakty
                        </a>
                    </div>
                </div>
            )}
        </header>

    )
}
export default TopBar