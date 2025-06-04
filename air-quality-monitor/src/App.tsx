
import { useState } from "react"
import { Wind, MapPin, Activity, Menu, X } from "lucide-react"
import "./index.css"

function App() {
    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const [isLoading, setIsLoading] = useState(false)

    const handleGetData = () => {
        setIsLoading(true)
        // Simulate API call
        setTimeout(() => {
            setIsLoading(false)
        }, 1500)
    }

    return (
        <div className="min-h-screen bg-gradient-to-b from-green-50 to-blue-50">
            {/* Navigation */}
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
                        <a href="#" className="text-gray-600 hover:text-green-700 transition-colors">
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

            {/* Hero Section */}
            <section className="container mx-auto px-4 py-16 md:py-24">
                <div className="grid md:grid-cols-2 gap-12 items-center">
                    <div className="space-y-6">
                        <h1 className="text-4xl md:text-5xl font-bold text-green-800">
                            Monitorowanie jakości powietrza w czasie rzeczywistym
                        </h1>
                        <p className="text-lg text-gray-600">
                            Uzyskaj aktualne dane na temat jakości powietrza w Twojej okolicy. Zadbaj o swoje zdrowie i środowisko.
                        </p>
                        <div className="flex gap-4">
                            <button
                                onClick={handleGetData}
                                disabled={isLoading}
                                className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors flex items-center gap-2 disabled:opacity-70"
                            >
                                {isLoading ? (
                                    <>
                                        <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                        Ladowanie...
                                    </>
                                ) : (
                                    <>Pobrać dane</>
                                )}
                            </button>
                            <button className="px-6 py-3 border border-green-600 text-green-600 hover:bg-green-50 rounded-lg font-medium transition-colors">
                                Dowiedz się więcej
                            </button>
                        </div>
                    </div>
                    <div className="hidden md:flex justify-center">
                        <div className="relative w-full max-w-md aspect-square">
                            <div className="absolute inset-0 bg-green-200 rounded-full opacity-20 animate-pulse"></div>
                            <div className="absolute inset-4 bg-blue-200 rounded-full opacity-30"></div>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <Activity className="h-24 w-24 text-green-600" />
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section className="container mx-auto px-4 py-16">
                <h2 className="text-2xl md:text-3xl font-bold text-center text-green-800 mb-12">
                    Dlaczego warto korzystać z naszych usług?
                </h2>
                <div className="grid md:grid-cols-3 gap-8">
                    <div className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow">
                        <div className="bg-green-100 p-3 rounded-full w-fit mb-4">
                            <Wind className="h-6 w-6 text-green-600" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">Dokładne dane</h3>
                        <p className="text-gray-600">Uzyskaj najdokładniejsze dane dotyczące jakości powietrza z zaufanych źródeł.</p>
                    </div>
                    <div className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow">
                        <div className="bg-green-100 p-3 rounded-full w-fit mb-4">
                            <MapPin className="h-6 w-6 text-green-600" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">Monitorowanie lokalne</h3>
                        <p className="text-gray-600">
                            Dane dotyczące jakości powietrza w Twojej okolicy lub mieście.</p>
                    </div>
                    <div className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow">
                        <div className="bg-green-100 p-3 rounded-full w-fit mb-4">
                            <Activity className="h-6 w-6 text-green-600" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">Analiza trendów</h3>
                        <p className="text-gray-600">
                            Śledzenie zmian jakości powietrza w czasie i analizowanie trendów.</p>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="bg-white py-8 mt-12">
                <div className="container mx-auto px-4">
                    <div className="flex flex-col md:flex-row justify-between items-center">
                        <div className="flex items-center gap-2 mb-4 md:mb-0">
                            <Wind className="h-6 w-6 text-green-600" />
                            <span className="text-lg font-bold text-green-700">Air Quality Monitor</span>
                        </div>
                        <div className="text-gray-500 text-sm">
                            © {new Date().getFullYear()} Air Quality Monitor. Всі права захищені.
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    )
}

export default App