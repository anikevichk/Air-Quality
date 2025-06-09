"use client"

import type React from "react"
import { useEffect, useState } from "react"
import TopBar from "../assets/header"
import { fetchSensors, toggleSensorStatus, addPollutant, deletePollutant } from "../api/adminApi"
import axios from "axios"
import {
  Search,
  Settings,
  Activity,
  AlertCircle,
  Plus,
  Trash2,
  Power,
  PowerOff,
  CheckCircle,
  XCircle,
} from "lucide-react"

interface Sensor {
  sensor_id: number
  info: string
  status: string
}

interface Pollutant {
  code: string
  full_name: string
  description: string
}

const AdminPage: React.FC = () => {
  const [sensors, setSensors] = useState<Sensor[]>([])
  const [pollutant, setPollutant] = useState<Pollutant>({
    code: "",
    full_name: "",
    description: "",
  })
  const [deleteCode, setDeleteCode] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [activeTab, setActiveTab] = useState("sensors")

  useEffect(() => {
    setIsLoading(true)
    fetchSensors()
        .then(setSensors)
        .finally(() => setIsLoading(false))
  }, [])

  const handleToggleStatus = async (sensorId: number, currentStatus: string) => {
    const newStatus = currentStatus === "active" ? "inactive" : "active"
    try {
      await toggleSensorStatus(sensorId, newStatus)
      setSensors((prev) => prev.map((s) => (s.sensor_id === sensorId ? { ...s, status: newStatus } : s)))
    } catch (error) {
      console.error("Błąd podczas zmiany statusu:", error)
    }
  }

  const handleAddPollutant = async () => {
    if (!pollutant.code || !pollutant.full_name) {
      alert("Wypełnij wszystkie wymagane pola.")
      return
    }
    try {
      await addPollutant(pollutant)
      setPollutant({ code: "", full_name: "", description: "" })
      alert("Dodano nowy typ zanieczyszczenia!")
    } catch (error) {
      console.error("Błąd podczas dodawania:", error)
      alert("Wystąpił błąd podczas dodawania typu.")
    }
  }

  const handleDeletePollutant = async () => {
    if (!deleteCode) {
      alert("Podaj kod typu zanieczyszczenia do usunięcia.")
      return
    }
    try {
      await deletePollutant(deleteCode)
      alert("Typ zanieczyszczenia został usunięty.")
      setDeleteCode("")
    } catch (error) {
      console.error("Błąd podczas usuwania typu:", error)
      alert("Wystąpił błąd podczas usuwania typu.")
    }
  }

  const handleSearch = async () => {
    if (!searchTerm.trim()) return
    setIsLoading(true)
    try {
      const response = await axios.get(`http://localhost:3001/admin/sensors`, {
        params: { info: searchTerm },
      })
      setSensors(response.data)
    } catch (error) {
      console.error("Błąd podczas wyszukiwania czujników:", error)
      alert("Wystąpił błąd podczas wyszukiwania czujników.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleSearchTermChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setSearchTerm(value)
    if (value.trim() === "") {
      fetchSensors().then(setSensors)
    }
  }

  const activeSensors = sensors.filter((s) => s.status === "active").length
  const inactiveSensors = sensors.filter((s) => s.status === "inactive").length

  return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-green-50 to-blue-50">
        <TopBar />

        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-green-100 rounded-lg">
                <Settings className="h-6 w-6 text-green-600" />
              </div>
              <h1 className="text-3xl font-bold text-gray-800">Panel Administracyjny</h1>
            </div>
            <p className="text-gray-600">Zarządzaj czujnikami i typami zanieczyszczeń</p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Aktywne czujniki</p>
                  <p className="text-2xl font-bold text-green-600">{activeSensors}</p>
                </div>
                <div className="p-3 bg-green-100 rounded-full">
                  <CheckCircle className="h-5 w-6 text-green-600" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Nieaktywne czujniki</p>
                  <p className="text-2xl font-bold text-red-500">{inactiveSensors}</p>
                </div>
                <div className="p-3 bg-red-100 rounded-full">
                  <XCircle className="h-5 w-6 text-red-500" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Łącznie czujników</p>
                  <p className="text-2xl font-bold text-blue-600">{sensors.length}</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-full">
                  <Activity className="h-5 w-6 text-blue-600" />
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 mb-8">
            <div className="flex border-b border-gray-100">
              <button
                  onClick={() => setActiveTab("sensors")}
                  className={`px-6 py-4 font-medium transition-colors ${
                      activeTab === "sensors"
                          ? "text-green-600 border-b-2 border-green-600"
                          : "text-gray-500 hover:text-gray-700"
                  }`}
              >
                <div className="flex items-center gap-2">
                  <Activity size={18} />
                  Czujniki
                </div>
              </button>
              <button
                  onClick={() => setActiveTab("pollutants")}
                  className={`px-6 py-4 font-medium transition-colors ${
                      activeTab === "pollutants"
                          ? "text-green-600 border-b-2 border-green-600"
                          : "text-gray-500 hover:text-gray-700"
                  }`}
              >
                <div className="flex items-center gap-2">
                  <AlertCircle size={18} />
                  Zanieczyszczenia
                </div>
              </button>
            </div>

            <div className="p-6">
              {activeTab === "sensors" && (
                  <div className="space-y-6">
                    {/* Search */}
                    <div className="flex gap-20 relative">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            placeholder="Wyszukaj czujniki po mieście, ulicy..."
                            value={searchTerm}
                            onChange={handleSearchTermChange}
                            className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                        />
                      </div>
                      <button
                          onClick={handleSearch}
                          disabled={isLoading}
                          className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
                      >
                        {isLoading ? "Szukam..." : "Szukaj"}
                      </button>
                    </div>

                    {/* Sensors Table */}
                     <div className="overflow-x-auto">
                      <div className="max-h-[500px] overflow-y-auto">
                        <table className="min-w-full">
                          <thead className="bg-gray-100 sticky top-0">
                          <tr>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              ID Czujnika
                            </th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Lokalizacja
                            </th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Status
                            </th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Akcje
                            </th>
                          </tr>
                          </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                              {[...sensors]
                                .sort((a, b) => {
                                  if (a.status === "active" && b.status !== "active") return -1;
                                  if (a.status !== "active" && b.status === "active") return 1;
                                  return a.sensor_id - b.sensor_id;
                                })
                                .map((sensor) => (
                                  <tr
                                    key={sensor.sensor_id}
                                    className={`hover:bg-gray-50 transition-colors ${
                                      sensor.status === "inactive" ? "opacity-60" : ""
                                    }`}
                                  >
                                    <td className="px-6 py-4 whitespace-nowrap">
                                      <div className="flex items-center">
                                        <div className="text-sm font-medium text-gray-900">#{sensor.sensor_id}</div>
                                      </div>
                                    </td>
                                    <td className="px-6 py-4">
                                      <div className="text-sm text-gray-900">{sensor.info}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                <span
                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                        sensor.status === "active"
                                            ? "bg-green-100 text-green-800"
                                            : "bg-red-100 text-red-800"
                                    }`}
                                >
                                  {sensor.status === "active" ? (
                                      <CheckCircle size={12} className="mr-1" />
                                  ) : (
                                      <XCircle size={12} className="mr-1" />
                                  )}
                                  {sensor.status === "active" ? "Aktywny" : "Nieaktywny"}
                                </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                      <button
                                          onClick={() => handleToggleStatus(sensor.sensor_id, sensor.status)}
                                          className={`inline-flex items-center px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                                              sensor.status === "active"
                                                  ? "bg-red-100 text-red-700 hover:bg-red-200"
                                                  : "bg-green-100 text-green-700 hover:bg-green-200"
                                          }`}
                                      >
                                        {sensor.status === "active" ? (
                                            <>
                                              <PowerOff size={14} className="mr-1" />
                                              Dezaktywuj
                                            </>
                                        ) : (
                                            <>
                                              <Power size={14} className="mr-1" />
                                              Aktywuj
                                            </>
                                        )}
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
              )}

              {activeTab === "pollutants" && (
                  <div className="space-y-8">
                    {/* Add Pollutant */}
                    <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-lg p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-green-100 rounded-lg">
                          <Plus className="h-5 w-5 text-green-600" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-800">Dodaj nowy typ zanieczyszczenia</h3>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Kod *</label>
                          <input
                              type="text"
                              placeholder="np. PM2.5"
                              value={pollutant.code}
                              onChange={(e) => setPollutant({ ...pollutant, code: e.target.value })}
                              className="w-full max-w-md px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Pełna nazwa *</label>
                          <input
                              type="text"
                              placeholder="np. Pył zawieszony PM2.5"
                              value={pollutant.full_name}
                              onChange={(e) => setPollutant({ ...pollutant, full_name: e.target.value })}
                              className="w-full max-w-md px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-sm font-medium text-gray-700 mb-2">Opis</label>
                          <textarea
                              placeholder="Opcjonalny opis typu zanieczyszczenia..."
                              value={pollutant.description}
                              onChange={(e) => setPollutant({ ...pollutant, description: e.target.value })}
                              rows={3}
                              className="w-full max-w-5xl px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <button
                              onClick={handleAddPollutant}
                              className="w-full md:w-auto px-6 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                          >
                            <Plus size={18} />
                            Dodaj typ zanieczyszczenia
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Delete Pollutant */}
                    <div className="bg-gradient-to-r from-red-50 to-orange-50 rounded-lg p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-red-100 rounded-lg">
                          <Trash2 className="h-5 w-5 text-red-600" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-800">Usuń typ zanieczyszczenia</h3>
                      </div>
                      <div className="flex gap-12 relative">
                        <div className="flex-1 max-w-sm">
                          <label className="block text-sm font-medium text-gray-700 mb-2">Kod do usunięcia</label>
                          <input
                              type="text"
                              placeholder="Wpisz kod typu do usunięcia"
                              value={deleteCode}
                              onChange={(e) => setDeleteCode(e.target.value)}
                              className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                          />
                        </div>
                        <div className="flex items-end">
                          <button
                              onClick={handleDeletePollutant}
                              className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
                          >
                            <Trash2 size={18} />
                            Usuń
                          </button>
                        </div>
                      </div>
                      <div className="mt-3 p-3 bg-red-100 rounded-lg">
                        <div className="flex items-center gap-2">
                          <AlertCircle size={16} className="text-red-600" />
                          <p className="text-sm text-red-700">Uwaga: Usunięcie typu zanieczyszczenia jest nieodwracalne.</p>
                        </div>
                      </div>
                    </div>
                  </div>
              )}
            </div>
          </div>
        </div>
      </div>
  )
}

export default AdminPage
