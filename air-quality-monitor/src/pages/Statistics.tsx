import React, { useEffect, useState } from 'react';
import TopBar from '../assets/header';
import { fetchPollutants, fetchTopCities } from '../api/statistics';
import type { TopCity, Pollutant } from '../api/statistics';
import ExceedanceHeatmap from '../components/ExceedanceHeatmap';

const TopCities: React.FC = () => {
    const [cities, setCities]       = useState<TopCity[]>([]);
    const [options, setOptions]     = useState<Pollutant[]>([]);
    const [selected, setSelected]   = useState('PM10');
    const [loading, setLoading]     = useState(false);

    useEffect(() => {
        fetchPollutants().then(setOptions);
    }, []);

    useEffect(() => {
        setLoading(true);
        fetchTopCities(selected)
            .then(setCities)
            .finally(() => setLoading(false));
    }, [selected]);

    return (
        <>
            <TopBar />
            <div className="container mx-auto px-4 py-8">
                <h1 className="text-4xl font-extrabold text-green-800 mb-6">
                    Top 5 najbardziej zanieczyszczonych miast
                </h1>

                <div className="mb-6 flex items-center space-x-4">
                    <label htmlFor="pollutant" className="font-medium text-gray-700">
                        Parametr :
                    </label>
                    <select
                        id="pollutant"
                        value={selected}
                        onChange={e => setSelected(e.target.value)}
                        className="border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-green-800"
                    >
                        {options.map(opt => (
                            <option key={opt.code} value={opt.code}>
                                {opt.name} ({opt.code})
                            </option>
                        ))}
                    </select>
                </div>

                {loading ? (
                    <p className="text-gray-600">Ładowanie...</p>
                ) : (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {cities.map(({ city, average }, idx) => (
                            <li
                                key={city}
                                className="relative bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-2xl transition-shadow"
                            >
                                <div className="absolute top-0 left-0 bg-green-800 text-white text-lg font-bold w-8 h-8 flex items-center justify-center rounded-br-lg">
                                    {idx + 1}
                                </div>

                                <div className="p-6">
                                    <h2 className="text-2xl font-semibold text-green-800 mb-2">
                                        {city}
                                    </h2>
                                    <p className="text-gray-600">
                                        Średnia wartość: <span className="font-bold">{average}</span>
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}

                <section className="mt-12">
                    <h1 className="text-4xl font-extrabold text-green-800 mb-6">
                        Mapa zanieczyszczeń z ostatnich 7 dni
                    </h1>
                    <ExceedanceHeatmap pollutant={selected} days={7} />
                </section>
            </div>
        </>
    );
};

export default TopCities;
