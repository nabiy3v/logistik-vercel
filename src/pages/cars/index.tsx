import React, { useEffect, useState, useRef } from "react";
import { pb } from "../../pocketbase";
import { useNavigate } from "react-router-dom";



interface Car {
  id: string;
  name: string;
  user: string;
  volume: string | number;
  type: string;
  model: string;
  number: string;
  fromLoc: string;
  to: string;
  location: Location | null;
  created: string;
  updated: string;
  expand: any;
  carNumber: string;
}

interface City {
  id: string;
  name: string;
  created: string;
  updated: string;
}

interface Location {
  lon: number;
  lat: number;
}

const Cars: React.FC = () => {
  const navigate = useNavigate();
  const [cars, setCars] = useState<Car[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);
  const [citiesLoading, setCitiesLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingCar, setEditingCar] = useState<Car | null>(null);

  const [newCar, setNewCar] = useState({
    name: "",
    carNumber: "",
    type: "",
    volume: "",
    model: "",
    fromLoc: "",
    to: "",
  });

  const [citySuggestions, setCitySuggestions] = useState<{
    from: City[];
    to: City[];
  }>({ from: [], to: [] });

  const typeOptions = [
    { value: "", label: "Select Type" },
    { value: "tent", label: "tent" },
    { value: "ref", label: "ref" }
  ];

  const abortControllerRef = useRef<AbortController | null>(null);


  const handleLogout = () => {
  
      try {
        pb.authStore.clear();
        navigate("/login");
      } catch (error) {
        console.error("Logout error:", error);
        alert("Failed to log out");
      }
    }
  

  const fetchCars = async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      setLoading(true);
      const records = await pb.collection("cars").getFullList<Car>({
        sort: "created",
        expand: "model,to,user,from",
        signal: abortControllerRef.current.signal,
      });
      if (!abortControllerRef.current.signal.aborted) {
        setCars(records);
        setError(null);
      }
    } catch (err: any) {
      if (err.name === "AbortError") return;
      console.error("Failed to fetch cars:", err);
      setError("Failed to fetch cars");
    } finally {
      if (!abortControllerRef.current.signal.aborted) setLoading(false);
    }
  };

  const fetchCities = async () => {
    try {
      setCitiesLoading(true);
      const records = await pb.collection("cities").getFullList<City>({
        sort: "name",
      });
      setCities(records);
    } catch (err) {
      console.error("Failed to fetch cities:", err);
    } finally {
      setCitiesLoading(false);
    }
  };

  useEffect(() => {
    fetchCars();
    fetchCities();
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const getCityIdByName = (cityName: string): string | null => {
    const city = cities.find(c => c.name.toLowerCase() === cityName.toLowerCase());
    return city ? city.id : null;
  };

  const getCityNameById = (cityId: string): string => {
    const city = cities.find(c => c.id === cityId);
    return city ? city.name : cityId; 
  };

  const searchCities = (query: string, field: 'from' | 'to') => {
    if (!query.trim()) {
      setCitySuggestions(prev => ({ ...prev, [field]: [] }));
      return;
    }

    const filtered = cities.filter(city =>
      city.name.toLowerCase().includes(query.toLowerCase())
    );
    setCitySuggestions(prev => ({ ...prev, [field]: filtered }));
  };

  const selectCity = (city: City, field: 'from' | 'to') => {
    if (field === 'from') {
      setNewCar(prev => ({ ...prev, fromLoc: city.name }));
    } else {
      setNewCar(prev => ({ ...prev, to: city.name }));
    }
    setCitySuggestions(prev => ({ ...prev, [field]: [] }));
  };

  const selectCityForEdit = (city: City, field: 'from' | 'to') => {
    if (!editingCar) return;
    
    if (field === 'from') {
      setEditingCar(prev => prev ? { ...prev, fromLoc: city.name } : null);
    } else {
      setEditingCar(prev => prev ? { ...prev, to: city.name } : null);
    }
    setCitySuggestions(prev => ({ ...prev, [field]: [] }));
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this car?")) {
      try {
        await pb.collection("cars").delete(id);
        setCars(cars.filter((car) => car.id !== id));
      } catch (error) {
        console.error("Failed to delete car:", error);
        alert("Failed to delete car");
      }
    }
  };

  const handleAddCar = async () => {
    if (!newCar.type) {
      alert("Please select a type (TENT or REF)");
      return;
    }

    const fromCityId = getCityIdByName(newCar.fromLoc);
    const toCityId = getCityIdByName(newCar.to);

    if (!fromCityId) {
      alert(`City "${newCar.fromLoc}" not found in database`);
      return;
    }

    if (!toCityId) {
      alert(`City "${newCar.to}" not found in database`);
      return;
    }

    try {
      const carData: any = {
        name: newCar.name || undefined,
        carNumber: newCar.carNumber || undefined,
        type: newCar.type || undefined,
        volume: newCar.volume ? Number(newCar.volume) : undefined,
        model: newCar.model || undefined,
        from: fromCityId,
        to: toCityId,
        user: pb.authStore.model?.id || undefined,
      };

      Object.keys(carData).forEach(key => {
        if (carData[key] === undefined || carData[key] === "") {
          delete carData[key];
        }
      });

      await pb.collection("cars").create(carData);
      setIsAddModalOpen(false);
      setNewCar({
        name: "",
        carNumber: "",
        type: "",
        volume: "",
        model: "",
        fromLoc: "",
        to: "",
      });
      setCitySuggestions({ from: [], to: [] });
      fetchCars();
    } catch (err) {
      console.error("Failed to add car:", err);
      alert("Failed to add car");
    }
  };

  const handleEditCar = async () => {
    if (!editingCar) return;
    
    if (!editingCar.type) {
      alert("Please select a type (TENT or REF)");
      return;
    }
    
    const fromCityId = getCityIdByName(editingCar.fromLoc);
    const toCityId = getCityIdByName(editingCar.to);

    if (!fromCityId) {
      alert(`City "${editingCar.fromLoc}" not found in database`);
      return;
    }

    if (!toCityId) {
      alert(`City "${editingCar.to}" not found in database`);
      return;
    }

    try {
      const carData: any = {
        name: editingCar.name || undefined,
        carNumber: editingCar.carNumber || undefined,
        type: editingCar.type || undefined,
        volume: editingCar.volume ? Number(editingCar.volume) : undefined,
        model: editingCar.model || undefined,
        from: fromCityId,
        to: toCityId,
      };

      Object.keys(carData).forEach(key => {
        if (carData[key] === undefined || carData[key] === "") {
          delete carData[key];
        }
      });

      await pb.collection("cars").update(editingCar.id, carData);
      setIsEditModalOpen(false);
      setEditingCar(null);
      setCitySuggestions({ from: [], to: [] });
      fetchCars();
    } catch (err) {
      console.error("Failed to update car:", err);
      alert("Failed to update car");
    }
  };

  const openEditModal = (car: Car) => {
    const carWithCityNames = {
      ...car,
      fromLoc: car.expand?.from?.name || getCityNameById(car.fromLoc) || car.fromLoc,
      to: car.expand?.to?.name || getCityNameById(car.to) || car.to,
    };
    setEditingCar(carWithCityNames);
    setIsEditModalOpen(true);
  };

  const handleLoads = () => {
    navigate('/loads');
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Cars</h1>
        <div className="flex gap-5">
        <button
            className="bg-black text-white px-4 py-2 rounded"
            onClick={handleLoads}
          >
            Loads
          </button>
          <button
            className="bg-black text-white px-4 py-2 rounded"
            onClick={handleLogout}
          >
            Log out
          </button>
          <button
            className="bg-black text-white px-4 py-2 rounded"
            onClick={() => setIsAddModalOpen(true)}
          >
            + add
          </button>
        </div>
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full border border-gray-200 rounded-lg">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-2 border">ID</th>
                <th className="px-4 py-2 border">Name</th>
                <th className="px-4 py-2 border">User</th>
                <th className="px-4 py-2 border">Volume</th>
                <th className="px-4 py-2 border">Type</th>
                <th className="px-4 py-2 border">Model</th>
                <th className="px-4 py-2 border">Number</th>
                <th className="px-4 py-2 border">From</th>
                <th className="px-4 py-2 border">To</th>
                <th className="px-4 py-2 border">Location</th>
                <th className="px-4 py-2 border">Created</th>
                <th className="px-4 py-2 border">Updated</th>
                <th className="px-4 py-2 border">Actions</th>
              </tr>
            </thead>
            <tbody>
              {cars.map((car) => (
                <tr key={car.id} className="text-center">
                  <td className="px-2 py-1 border">{car.id}</td>
                  <td className="px-2 py-1 border">{car.name}</td>
                  <td className="px-2 py-1 border">
                    {car.expand?.user?.username ||
                      car.expand?.user?.name ||
                      car.expand?.user?.email ||
                      "N/A"}
                  </td>
                  <td className="px-2 py-1 border">{car.volume}</td>
                  <td className="px-2 py-1 border">
                    <span className={`px-2 py-1 rounded text-black`}>
                      {car.type || car.expand?.model?.type || "N/A"}
                    </span>
                  </td>
                  <td className="px-2 py-1 border">
                    {car.expand?.model?.name || car.model || "N/A"}
                  </td>
                  <td className="px-2 py-1 border">
                    {car.number || car.carNumber || "N/A"}
                  </td>
                  <td className="px-2 py-1 border">
                    {car.expand?.from?.name || car.fromLoc || "N/A"}
                  </td>
                  <td className="px-2 py-1 border">
                    {car.expand?.to?.name || car.to || "N/A"}
                  </td>
                  <td className="px-2 py-1 border">
                    {car.location
                      ? `${car.location.lat}:${car.location.lon}`
                      : "N/A"}
                  </td>
                  <td className="px-2 py-1 border">{car.created}</td>
                  <td className="px-2 py-1 border">{car.updated}</td>
                  <td className="px-2 py-1 border flex justify-center gap-2">
                    <button 
                      className="p-1 border rounded"
                      onClick={() => openEditModal(car)}
                    >
                      edit
                    </button>
                    <button
                      className="p-1 border rounded bg-red-500 text-white"
                      onClick={() => handleDelete(car.id)}
                    >
                      delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Add New Car</h2>
            <div className="space-y-4">
              <input
                type="text"
                placeholder="Name"
                value={newCar.name}
                onChange={(e) =>
                  setNewCar({ ...newCar, name: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              />
              <input
                type="text"
                placeholder="Car Number"
                value={newCar.carNumber}
                onChange={(e) =>
                  setNewCar({ ...newCar, carNumber: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              />
              
              <select
                value={newCar.type}
                onChange={(e) =>
                  setNewCar({ ...newCar, type: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              >
                {typeOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              
              <input
                type="number"
                placeholder="Volume"
                value={newCar.volume}
                onChange={(e) =>
                  setNewCar({ ...newCar, volume: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              />
              <input
                type="text"
                placeholder="Model"
                value={newCar.model}
                onChange={(e) =>
                  setNewCar({ ...newCar, model: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              />
              
              <div className="relative">
                <input
                  type="text"
                  placeholder="From Location"
                  value={newCar.fromLoc}
                  onChange={(e) => {
                    setNewCar({ ...newCar, fromLoc: e.target.value });
                    searchCities(e.target.value, 'from');
                  }}
                  className="w-full border px-2 py-1 rounded"
                />
                {citySuggestions.from.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white border rounded shadow-lg max-h-60 overflow-y-auto">
                    {citySuggestions.from.map(city => (
                      <div
                        key={city.id}
                        className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                        onClick={() => selectCity(city, 'from')}
                      >
                        {city.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <input
                  type="text"
                  placeholder="To Location"
                  value={newCar.to}
                  onChange={(e) => {
                    setNewCar({ ...newCar, to: e.target.value });
                    searchCities(e.target.value, 'to');
                  }}
                  className="w-full border px-2 py-1 rounded"
                />
                {citySuggestions.to.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white border rounded shadow-lg max-h-60 overflow-y-auto">
                    {citySuggestions.to.map(city => (
                      <div
                        key={city.id}
                        className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                        onClick={() => selectCity(city, 'to')}
                      >
                        {city.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button
                className="px-4 py-2 border rounded"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setCitySuggestions({ from: [], to: [] });
                }}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 bg-black text-white rounded"
                onClick={handleAddCar}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      {isEditModalOpen && editingCar && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">Edit Car</h2>
            <div className="space-y-4">
              <input
                type="text"
                placeholder="Name"
                value={editingCar.name}
                onChange={(e) =>
                  setEditingCar({ ...editingCar, name: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              />
              <input
                type="text"
                placeholder="Car Number"
                value={editingCar.carNumber}
                onChange={(e) =>
                  setEditingCar({ ...editingCar, carNumber: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              />
              
              <select
                value={editingCar.type}
                onChange={(e) =>
                  setEditingCar({ ...editingCar, type: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              >
                {typeOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              
              <input
                type="number"
                placeholder="Volume"
                value={editingCar.volume}
                onChange={(e) =>
                  setEditingCar({ ...editingCar, volume: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              />
              <input
                type="text"
                placeholder="Model"
                value={editingCar.model}
                onChange={(e) =>
                  setEditingCar({ ...editingCar, model: e.target.value })
                }
                className="w-full border px-2 py-1 rounded"
              />
              
              <div className="relative">
                <input
                  type="text"
                  placeholder="From Location"
                  value={editingCar.fromLoc}
                  onChange={(e) => {
                    setEditingCar({ ...editingCar, fromLoc: e.target.value });
                    searchCities(e.target.value, 'from');
                  }}
                  className="w-full border px-2 py-1 rounded"
                />
                {citySuggestions.from.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white border rounded shadow-lg max-h-60 overflow-y-auto">
                    {citySuggestions.from.map(city => (
                      <div
                        key={city.id}
                        className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                        onClick={() => selectCityForEdit(city, 'from')}
                      >
                        {city.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <input
                  type="text"
                  placeholder="To Location"
                  value={editingCar.to}
                  onChange={(e) => {
                    setEditingCar({ ...editingCar, to: e.target.value });
                    searchCities(e.target.value, 'to');
                  }}
                  className="w-full border px-2 py-1 rounded"
                />
                {citySuggestions.to.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white border rounded shadow-lg max-h-60 overflow-y-auto">
                    {citySuggestions.to.map(city => (
                      <div
                        key={city.id}
                        className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                        onClick={() => selectCityForEdit(city, 'to')}
                      >
                        {city.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button
                className="px-4 py-2 border rounded"
                onClick={() => {
                  setIsEditModalOpen(false);
                  setCitySuggestions({ from: [], to: [] });
                }}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 bg-black text-white rounded"
                onClick={handleEditCar}
              >
                Update
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cars;