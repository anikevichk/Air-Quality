"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { Search, MapPin, Wind, Sun, Map, X } from "lucide-react"
import GMap from "../assets/map"
import { useJsApiLoader } from "@react-google-maps/api"
import TopBar from "../assets/header.tsx";
// eslint-disable-next-line @typescript-eslint/no-unused-expressions
import.meta.env.VITE_GOOGLE_MAPS_API_KEY
import { fetchSensorsByCity, fetchCitiesList } from "../api/search";
import {fetchAlertsByCity} from "../api/alerts";
import { ChevronDown } from 'lucide-react';
import {fetchAllThresholds} from "../api/PollutantScale.ts";


interface SensorData {
    info: string | null;
    status: string;
    pollutant_type: string;
    city: string;
    street: string;
    coordinates: string;

    no2: number;
    o3: number;
    pm10: number;
    pm25: number;
    c6h6: number;
    co: number;
    so2: number;

    latest_timestamp?: string | null;
}

interface Alert {
    alert_id: number;
    sensor_id: number;
    pollutant_id: number;
    timestamp: string;
    value: number;
    threshold: number;
    message: string;
    pollutant_name: string;
    pollutant_code: string;
}

interface PollutantThreshold {
    code: string;
    good_limit: number;
    moderate_limit: number;
    unhealthy_sensitive_limit: number;
    unhealthy_limit: number;
    hazardous_limit: number;
}


const Home = () => {
    const [searchCity, setSearchCity] = useState("Warszawa");
    const [isLoading, setIsLoading] = useState(false)
    const [showMap, setShowMap] = useState(false)
    const [selectedSensor, setSelectedSensor] = useState<SensorData | null>(null);
    const [staticWarsawData, setStaticWarsawData] = useState<SensorData | null>(null);
    const [cities, setCities] = useState<string[]>([]);
    const [suggestions, setSuggestions] = useState<string[]>([]);
    const [latestAlerts, setLatestAlerts] = useState<Record<string, Alert>>({});
    const [isAlertsExpanded, setIsAlertsExpanded] = useState(false);
    const [thresholds, setThresholds] = useState<Record<string, PollutantThreshold> | null>(null);


    useEffect(() => {
        setIsLoading(true);

        const loadDefaultData = async () => {
            try {

                const warsawSensors = await fetchSensorsByCity("Warszawa");
                console.log('Warsaw sensors data:', warsawSensors);

                if (warsawSensors) {
                    if (Array.isArray(warsawSensors) && warsawSensors.length > 0) {
                        const firstSensor = warsawSensors[0];
                        setSelectedSensor(firstSensor);
                        setStaticWarsawData(firstSensor);
                    } else if (typeof warsawSensors === 'object') {
                        setSelectedSensor(warsawSensors);
                        setStaticWarsawData(warsawSensors);

                    }
                }
            } catch (error) {
                console.error('Error loading default data:', error);
            } finally {
                setIsLoading(false);
            }
        };

        loadDefaultData();
    }, []);


    useEffect(() => {
        const fetchAlerts = async () => {
            if (!selectedSensor?.city) return;

            try {
                const alerts = await fetchAlertsByCity(selectedSensor.city);

                // Групуємо попередження за типом забруднення
                const alertsByPollutant = alerts.reduce((acc: Record<string, Alert>, alert: Alert) => {
                    // Беремо останнє попередження для кожного типу
                    if (!acc[alert.pollutant_code] ||
                        new Date(alert.timestamp) > new Date(acc[alert.pollutant_code].timestamp)) {
                        acc[alert.pollutant_code] = alert;
                    }
                    return acc;
                }, {});

                setLatestAlerts(alertsByPollutant);
            } catch (error) {
                console.error("Failed to fetch alerts:", error);
                setLatestAlerts({});
            }
        };

        fetchAlerts();
    }, [selectedSensor?.city]);

    useEffect(() => {
        const loadThresholds = async () => {
            try {
                const data = await fetchAllThresholds();
                console.log("Fetched thresholds:", data);
                // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                // @ts-expect-error
                setThresholds(data);
            } catch (error) {
                console.error("Error loading thresholds:", error);
                setThresholds(null);
            }
        };
        loadThresholds();
    }, []);

    useEffect(() => {
        fetchCitiesList().then(data => {
            const cityData = data as string[];
            const uniqueCities = [...new Set(cityData)];
            setCities(uniqueCities);
        });
    }, []);


    const getPollutantColor = (value: number, pollutantCode: string): string => {
        if (!thresholds || !thresholds[pollutantCode]) {
            console.warn(`Thresholds not loaded for ${pollutantCode}`);
            return "text-gray-500";
        }

        const {
            good_limit,
            moderate_limit,
            unhealthy_sensitive_limit,
            unhealthy_limit
        } = thresholds[pollutantCode];

        if (value <= good_limit) return "text-green-500";
        if (value <= moderate_limit) return "text-yellow-500";
        if (value <= unhealthy_sensitive_limit) return "text-orange-500";
        if (value <= unhealthy_limit) return "text-red-500";
        return "text-purple-500";
    };

    const getAqiDescription = (value: number, pollutantCode: string): string => {
        if (!thresholds || !thresholds[pollutantCode]) return "Brak danych";

        const {
            good_limit,
            moderate_limit,
            unhealthy_sensitive_limit,
            unhealthy_limit,
            hazardous_limit
        } = thresholds[pollutantCode];

        if (value <= good_limit) return "Dobra";
        if (value <= moderate_limit) return "Umiarkowana";
        if (value <= unhealthy_sensitive_limit) return "Niezdrowa dla wrażliwych osób";
        if (value <= unhealthy_limit) return "Niezdrowa";
        if (value <= hazardous_limit) return "Bardzo niezdrowa";
        return "Niebezpieczna";
    };


    const toggleMap = () => {
        setShowMap(!showMap)
    }

    const { isLoaded } = useJsApiLoader({
        googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "",
    });



    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchCity.trim()) return;

        setIsLoading(true);
        try {
            const sensorsData = await fetchSensorsByCity(searchCity);
            setSelectedSensor(sensorsData);
            console.log('Received sensor data:', selectedSensor);

            if (sensorsData) {
                // Якщо sensorsData - це масив
                if (Array.isArray(sensorsData) && sensorsData.length > 0) {

                    const firstValidSensor = sensorsData.find(s =>
                        s.NO2 !== undefined || s.O3 !== undefined || s.PM10 !== undefined
                    ) || sensorsData[0];

                    setSelectedSensor(firstValidSensor);
                    console.log('Selected sensor:', firstValidSensor);

                }
            }
        } catch (error) {
            console.error('Search error:', error);
        } finally {
            setIsLoading(false);
        }
    };


    const handleCityInputChange = (value: string) => {
        setSearchCity(value);
        if (value.length > 2) {
            setSuggestions(
                cities.filter(city =>
                    city.toLowerCase().includes(value.toLowerCase())
                ).slice(0, 5)
            );
        } else {
            setSuggestions([]);
        }
    };


    return (
        <div className="container mx-auto px-4 py-8">
            <TopBar />
            {/* Заголовок і пошук */}
            <div className="mb-8">
                <h1 className="text-4xl font-bold text-green-800 mb-6">Jakość powietrza w Polsce</h1>

                <form onSubmit={handleSearch} className="flex gap-20 relative">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            placeholder="Wyszukaj miasto..."
                            value={searchCity}
                            onChange={(e) => handleCityInputChange(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                        />
                        {suggestions.length > 0 && (
                            <ul className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg">
                                {suggestions.map((suggestion, index) => (
                                    <li
                                        key={index}
                                        className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                                        onClick={() => {
                                            setSearchCity(suggestion);
                                            setSuggestions([]);
                                        }}
                                    >
                                        {suggestion}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                    <button
                        type="submit"
                        className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
                        disabled={isLoading}
                    >
                        {isLoading ? "Szukam..." : "Szukaj"}
                    </button>
                </form>
            </div>

            {/* Інформація про якість повітря */}
            {isLoading ? (
                <div className="flex justify-center items-center py-12">
                    <div className="h-8 w-8 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div>
                    <span className="ml-3 text-lg">Ładowanie danych...</span>
                </div>
            ) : selectedSensor ? (
                <div className="grid md:grid-cols-2 gap-8">
                    <div className="bg-white p-6 rounded-xl shadow-sm">
                        <div className="flex items-center justify-between mb-6">
                            <div>
                                <div className="flex items-center">
                                    <MapPin className="text-green-600 mr-2" size={24} />
                                    <h2 className="text-2xl font-semibold">
                                        {selectedSensor ? `${selectedSensor.city}, ${selectedSensor.street}` : "Warszawa"}
                                    </h2>
                                </div>
                                <p className="text-gray-500 mt-1">
                                    {selectedSensor ? `Dane z czujnika: ${selectedSensor.pollutant_type}` : "Aktualne dane o jakości powietrza"}
                                </p>
                            </div>
                            <div className="text-right">
                                <div className={`text-4xl font-bold ${
                                    thresholds ? getPollutantColor(selectedSensor?.co || 0, 'CO') : 'text-gray-500'
                                }`}>
                                    {selectedSensor?.co || '--'} μg/m³
                                </div>
                                <div className="text-sm text-gray-500">CO</div>
                            </div>
                        </div>

                        <div className="mb-6">
                            <p className="text-gray-600 mt-2">
                                {thresholds && selectedSensor?.co !== undefined ? (
                                    getAqiDescription(selectedSensor.co, 'CO')
                                ) : "Ładowanie danych..."}
                            </p>
                            <p className="text-gray-600 mt-2">
                                {selectedSensor?.no2 ? (
                                    selectedSensor.no2 <= 100
                                        ? "Jakość powietrza jest zadowalająca i nie stanowi zagrożenia dla zdrowia."
                                        : "Jakość powietrza może być niezdrowa dla wrażliwych grup. Ogranicz aktywność na zewnątrz."
                                ) : "Wybierz czujnik, aby zobaczyć dane."}
                            </p>
                        </div>

                        {/* Додаємо відображення інших показників */}
                        <div className="grid grid-cols-3 gap-4">
                            <div className="bg-gray-50 p-4 rounded-lg">
                                <div className="flex items-center text-gray-500 mb-2">
                                    <span>O₃</span>
                                </div>
                                <div className="text-xl font-semibold">{selectedSensor?.o3?.toFixed(2) || '--'} μg/m³</div>
                            </div>
                            <div className="bg-gray-50 p-4 rounded-lg">
                                <div className="flex items-center text-gray-500 mb-2">
                                    <span>PM10</span>
                                </div>
                                <div className="text-xl font-semibold">{selectedSensor?.pm10?.toFixed(2) || '--'} μg/m³</div>
                            </div>
                            <div className="bg-gray-50 p-4 rounded-lg">
                                <div className="flex items-center text-gray-500 mb-2">
                                    <span>PM2.5</span>
                                </div>
                                <div className="text-xl font-semibold">{selectedSensor?.pm25?.toFixed(2) || '--'} μg/m³</div>
                            </div>
                            <div className="bg-gray-50 p-4 rounded-lg">
                                <div className="flex items-center text-gray-500 mb-2">
                                    <span>C₆H₆</span>
                                </div>
                                <div className="text-xl font-semibold">{selectedSensor?.c6h6?.toFixed(2) || '--'} μg/m³</div>
                            </div>
                            <div className="bg-gray-50 p-4 rounded-lg">
                                <div className="flex items-center text-gray-500 mb-2">
                                    <span>NO₂</span>
                                </div>
                                <div className="text-xl font-semibold">{selectedSensor?.no2?.toFixed(2) || '--'} μg/m³</div>
                            </div>
                            <div className="bg-gray-50 p-4 rounded-lg">
                                <div className="flex items-center text-gray-500 mb-2">
                                    <span>SO₂</span>
                                </div>
                                <div className="text-xl font-semibold">{selectedSensor?.so2?.toFixed(2) || '--'} μg/m³</div>
                            </div>
                        </div>
                        <div className="mt-6 border-t pt-4">
                            <div
                                className="flex items-center justify-between cursor-pointer"
                                onClick={() => setIsAlertsExpanded(!isAlertsExpanded)}
                            >
                                <h4 className="text-lg font-semibold flex items-center">
                                  <span className={`inline-block w-3 h-3 rounded-full mr-2 ${
                                      Object.keys(latestAlerts).length > 0 ? 'bg-red-500' : 'bg-green-500'
                                  }`}></span>
                                    Ostrzeżenia jakości powietrza
                                </h4>
                                <ChevronDown
                                    className={`h-5 w-5 text-gray-500 transition-transform duration-200 ${
                                        isAlertsExpanded ? 'transform rotate-180' : ''
                                    }`}
                                />
                            </div>

                            {isAlertsExpanded && (
                                <div className="mt-3">
                                    {Object.keys(latestAlerts).length > 0 ? (
                                        <div className="space-y-3">
                                            {Object.values(latestAlerts).map(alert => (
                                                <div key={alert.alert_id} className="bg-red-50 p-4 rounded-lg">
                                                    <div className="flex justify-between items-start">
                                                        <div>
                                                            <p className="font-medium text-red-700">
                                                                {alert.pollutant_name} ({alert.pollutant_code})
                                                            </p>
                                                            <p className="text-sm text-gray-600">
                                                                {new Date(alert.timestamp).toLocaleString('pl-PL')}
                                                            </p>
                                                        </div>
                                                        <span className="bg-red-100 text-red-800 px-2 py-1 rounded text-sm">
                                                          {alert.value.toFixed(2)} μg/m³
                                                        </span>
                                                    </div>
                                                    <p className="mt-2 text-red-800">{alert.message}</p>
                                                    <p className="text-sm mt-1">
                                                        Próg: {alert.threshold.toFixed(2)} μg/m³
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="bg-green-50 p-4 rounded-lg text-center">
                                            <p className="text-green-700">Nie wykryto żadnych ostrzeżeń</p>
                                            <p className="text-sm text-gray-600 mt-1">Poziom zanieczyszczeń w normie</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="bg-white p-6 rounded-xl shadow-sm">
                        {showMap ? (
                            <div className="relative h-full min-h-[300px]">
                                {isLoaded && <GMap />}
                                <button
                                    onClick={toggleMap}
                                    className="absolute top-4 right-4 bg-white p-2 w-10 h-10 rounded-full shadow-md hover:bg-gray-50 flex items-center justify-center"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                        ) : (
                            <div className="h-full flex flex-col">
                                <h3 className="text-xl font-semibold mb-4">Jakość powietrza w Warszawie</h3>

                                <div className="bg-gradient-to-br from-green-50 to-blue-50 rounded-lg p-6 mb-6 flex-1">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="flex items-center">
                                            <Sun className="text-yellow-500 mr-2" size={24} />
                                            <span className="font-medium">Dzisiaj</span>
                                        </div>
                                        <span className={`text-xl font-bold ${staticWarsawData?.co}`}>{staticWarsawData?.co} CO</span>
                                    </div>

                                    <p className="text-gray-700 mb-4">
                                        {staticWarsawData?.no2 ? (
                                            staticWarsawData.no2 <= 100
                                                ? "Jakość powietrza jest zadowalająca i nie stanowi zagrożenia dla zdrowia."
                                                : "Jakość powietrza może być niezdrowa dla wrażliwych grup. Ogranicz aktywność na zewnątrz."
                                        ) : "Wybierz czujnik, aby zobaczyć dane."}
                                    </p>

                                    <div className="space-y-2">
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">PM2.5</span>
                                            <span className="font-medium">{Math.round(staticWarsawData?.pm25 as number)} μg/m³</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">PM10</span>
                                            <span className="font-medium">{Math.round(staticWarsawData?.pm10 as number)} μg/m³</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-600">O₃ (Ozon)</span>
                                            <span className="font-medium">{Math.round(staticWarsawData?.o3 as number)} μg/m³</span>
                                        </div>
                                    </div>
                                </div>

                                <button
                                    onClick={toggleMap}
                                    className="w-full py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center"
                                >
                                    <Map className="mr-2" size={20} />
                                    Otwórz mapę Polski
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <div className="bg-white p-8 rounded-xl shadow-sm text-center">
                    <Wind className="h-16 w-16 text-green-600 mx-auto mb-4 opacity-50" />
                    <p className="text-xl text-gray-600">Nie udało się załadować danych o jakości powietrza</p>
                    <button
                        onClick={() => window.location.reload()}
                        className="mt-4 px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
                    >
                        Odśwież stronę
                    </button>
                </div>
            )}

            {/* Рекомендації */}
            <div className="mt-12">
                <h2 className="text-2xl font-bold text-green-800 mb-6">Zalecenia zdrowotne</h2>

                <div className="grid md:grid-cols-3 gap-6">
                    <div className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow">
                        <div className="bg-green-100 p-3 rounded-full w-fit mb-4">
                            <Wind className="h-6 w-6 text-green-600" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">Monitoruj jakość</h3>
                        <p className="text-gray-600">
                            Regularnie sprawdzaj indeks jakości powietrza w swojej okolicy, szczególnie przed aktywnościami na
                            zewnątrz.
                        </p>
                    </div>

                    <div className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow">
                        <div className="bg-green-100 p-3 rounded-full w-fit mb-4">
                            <MapPin className="h-6 w-6 text-green-600" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">Unikaj zanieczyszczeń</h3>
                        <p className="text-gray-600">
                            W dni z wysokim poziomem zanieczyszczeń ogranicz aktywność fizyczną na zewnątrz, szczególnie w godzinach
                            szczytu.
                        </p>
                    </div>

                    <div className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow">
                        <div className="bg-green-100 p-3 rounded-full w-fit mb-4">
                            <Sun className="h-6 w-6 text-green-600" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">Dbaj o zdrowie</h3>
                        <p className="text-gray-600">
                            Osoby z problemami oddechowymi powinny szczególnie uważać podczas dni z podwyższonym poziomem
                            zanieczyszczeń.
                        </p>
                    </div>
                </div>
            </div>

        </div>
    )
}

export default Home
