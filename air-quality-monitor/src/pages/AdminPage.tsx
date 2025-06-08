import React, { useEffect, useState } from "react";
import TopBar from "../assets/header";
import { fetchSensors, toggleSensorStatus, addPollutant, deletePollutant } from "../api/adminApi";
import axios from "axios";

const AdminPage: React.FC = () => {
  const [sensors, setSensors] = useState<any[]>([]);
  const [pollutant, setPollutant] = useState({
    code: "",
    full_name: "",
    description: "",
  });
  const [deleteCode, setDeleteCode] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchSensors().then(setSensors);
  }, []);

  const handleToggleStatus = async (sensorId: number, currentStatus: string) => {
    const newStatus = currentStatus === "active" ? "inactive" : "active";
    await toggleSensorStatus(sensorId, newStatus);
    setSensors((prev) =>
      prev.map((s) =>
        s.sensor_id === sensorId ? { ...s, status: newStatus } : s
      )
    );
  };

  const handleAddPollutant = async () => {
    await addPollutant(pollutant);
    setPollutant({ code: "", full_name: "", description: "" });
    alert("Dodano nowy typ zanieczyszczenia!");
  };

  const handleDeletePollutant = async () => {
    if (!deleteCode) {
      alert("Podaj kod typu zanieczyszczenia do usunięcia.");
      return;
    }
    try {
      await deletePollutant(deleteCode);
      alert("Typ zanieczyszczenia został usunięty.");
      setDeleteCode("");
    } catch (error) {
      console.error("Błąd podczas usuwania typu:", error);
      alert("Wystąpił błąd podczas usuwania typu.");
    }
  };

  const handleSearch = async () => {
    try {
      const response = await axios.get(`http://localhost:3001/admin/sensors`, {
        params: { info: searchTerm }
      });
      setSensors(response.data);
    } catch (error) {
      console.error("Błąd podczas wyszukiwania czujników:", error);
      alert("Wystąpił błąd podczas wyszukiwania czujników.");
    }
  };

  const handleSearchTermChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    if (value.trim() === "") {
      // Jeśli pole jest puste, przywróć wszystkie czujniki
      fetchSensors().then(setSensors);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-blue-50">
      <TopBar />
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-green-800">
            Panel Zarządzania Danymi
          </h1>
        </div>

        {/* Wyszukiwarka */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-8">
          <h2 className="text-2xl font-semibold text-green-700 mb-4">Wyszukaj czujniki</h2>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Wpisz np. miasto, ulicę"
              value={searchTerm}
              onChange={handleSearchTermChange}
              className="border rounded px-4 py-2 w-full"
            />
            <button
              onClick={handleSearch}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition"
            >
              Szukaj
            </button>
          </div>
        </div>

        {/* Czujniki */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-8">
          <h2 className="text-2xl font-semibold text-green-700 mb-4">Czujniki</h2>
          <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
            <table className="min-w-full table-auto border">
              <thead className="bg-green-100">
                <tr>
                  <th className="px-4 py-2 text-left">ID</th>
                  <th className="px-4 py-2 text-left">Info</th>
                  <th className="px-4 py-2 text-left">Status</th>
                  <th className="px-4 py-2 text-left">Akcja</th>
                </tr>
              </thead>
              <tbody>
                {[...sensors]
                 .sort((a, b) => {
                    if (a.status === "active" && b.status !== "active") return -1;
                    if (a.status !== "active" && b.status === "active") return 1;
                    return a.sensor_id - b.sensor_id;
                  })
                  .map((sensor) => (
                    <tr
                      key={sensor.sensor_id}
                      className={`border-b ${sensor.status === "inactive" ? "opacity-50" : ""}`}
                    >
                      <td className="px-4 py-2">{sensor.sensor_id}</td>
                      <td className="px-4 py-2">{sensor.info}</td>
                      <td className="px-4 py-2">{sensor.status}</td>
                      <td className="px-4 py-2">
                        <button
                          className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700 transition"
                          onClick={() =>
                            handleToggleStatus(sensor.sensor_id, sensor.status)
                          }
                        >
                          Zmień status
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>



        {/* Dodaj nowy typ zanieczyszczenia */}
        <div className="bg-white rounded-xl shadow-md p-6 mb-8">
          <h2 className="text-2xl font-semibold text-green-700 mb-4">
            Dodaj nowy typ zanieczyszczenia
          </h2>
          <div className="grid gap-4">
            <input
              type="text"
              placeholder="Kod"
              value={pollutant.code}
              onChange={(e) =>
                setPollutant({ ...pollutant, code: e.target.value })
              }
              className="border rounded px-4 py-2"
            />
            <input
              type="text"
              placeholder="Pełna nazwa"
              value={pollutant.full_name}
              onChange={(e) =>
                setPollutant({ ...pollutant, full_name: e.target.value })
              }
              className="border rounded px-4 py-2"
            />
            <button
              onClick={handleAddPollutant}
              className="bg-green-600 text-white py-2 rounded hover:bg-green-700 transition"
            >
              Dodaj
            </button>
          </div>
        </div>

        {/* Usuń typ zanieczyszczenia */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-2xl font-semibold text-green-700 mb-4">
            Usuń typ zanieczyszczenia
          </h2>
          <div className="grid gap-4">
            <input
              type="text"
              placeholder="Kod"
              value={deleteCode}
              onChange={(e) => setDeleteCode(e.target.value)}
              className="border rounded px-4 py-2"
            />
            <button
              onClick={handleDeletePollutant}
              className="bg-red-600 text-white py-2 rounded hover:bg-red-700 transition"
            >
              Usuń
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPage;
